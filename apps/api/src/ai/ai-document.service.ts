import { Inject, Injectable } from '@nestjs/common';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import { LLM_PROVIDER, type LlmProvider } from './providers/llm.types.js';

@Injectable()
export class AiDocumentService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
  ) {}

  async ingest(
    user: AuthUser,
    file: { originalname: string; mimetype: string; buffer: Buffer; size: number },
  ) {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    mkdirSync(uploadDir, { recursive: true });
    const safeName = `${Date.now()}-${file.originalname.replace(/[^\w.\-]+/g, '_')}`;
    const storagePath = join(uploadDir, safeName);
    writeFileSync(storagePath, file.buffer);

    const extractedText = this.extractText(file);
    let summary: string | null = null;
    let extractedJson: Record<string, unknown> | null = null;
    let status = 'EXTRACTED';
    let error: string | null = null;

    const heuristic = this.heuristicExtract(extractedText, file.originalname);
    const matched = await this.matchMasterRecords(heuristic);
    extractedJson = { ...heuristic, ...matched };

    if (this.llm.available && extractedText.trim()) {
      try {
        const gen = await Promise.race([
          this.llm.generate({
            messages: [
              {
                role: 'system',
                content:
                  'You extract ERP document fields for Sumesh Petroleum. Return ONLY JSON with keys: docType (one of PO,INVOICE,QUOTATION,CHALLAN,TENDER,RECEIPT,MTC,BANK_STATEMENT,OTHER), summary, vendorName, customerName, amount, currency, date, gstin, lineItems (array of {description, qty, rate}), confidence (0-1), notes, suggestedAction (one of REVIEW_ONLY, DRAFT_PO, DRAFT_INVOICE, DRAFT_GRN, CREATE_LEAD). Do not invent missing amounts/GST — use null.',
              },
              { role: 'user', content: extractedText.slice(0, 12000) },
            ],
            temperature: 0,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('LLM document extraction timed out after 5s — using heuristic fallback')), 5000),
          ),
        ]);
        summary = gen.content;
        try {
          const parsed = JSON.parse(gen.content);
          const llmAction =
            typeof parsed.suggestedAction === 'string'
              ? parsed.suggestedAction
              : null;
          extractedJson = {
            ...heuristic,
            ...parsed,
            source: file.originalname,
            classification:
              parsed.docType && parsed.docType !== 'OTHER'
                ? parsed.docType
                : heuristic.classification,
            confidence:
              typeof parsed.confidence === 'number'
                ? parsed.confidence
                : heuristic.confidence,
            confidenceLabel: this.llm.available ? 'llm+heuristic' : heuristic.confidenceLabel,
            // Prefer a concrete draft action when the model only says review
            suggestedAction:
              llmAction && llmAction !== 'REVIEW_ONLY'
                ? llmAction
                : heuristic.suggestedAction || llmAction || 'REVIEW_ONLY',
          };
        } catch {
          summary = gen.content;
        }
        status = 'SUMMARIZED';
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
        status = 'EXTRACTED_WITH_ERRORS';
      }
    } else {
      summary = heuristic.summary as string;
      if (!this.llm.available) {
        error = 'LLM not configured — showing heuristic extraction only (labeled simulation).';
      }
    }

    const row = await this.prisma.aiDocumentAssist.create({
      data: {
        userId: user.id,
        originalName: file.originalname,
        mimeType: file.mimetype,
        storagePath,
        extractedText: extractedText.slice(0, 100000),
        extractedJson: extractedJson
          ? (JSON.parse(JSON.stringify(extractedJson)) as object)
          : undefined,
        summary: summary || undefined,
        status,
        error: error || undefined,
      },
    });

    await this.prisma.document.create({
      data: {
        fileName: safeName,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath,
        category: 'AI_ASSIST',
        module: 'ai',
        entityType: 'AiDocumentAssist',
        entityId: row.id,
        uploadedById: user.id,
      },
    });

    await this.prisma.aiUsageLog.create({
      data: {
        userId: user.id,
        action: 'document_assist',
        success: !error || status.startsWith('EXTRACTED'),
        error: error || undefined,
        metadata: { documentAssistId: row.id, originalName: file.originalname },
      },
    });

    const fields = (extractedJson || {}) as Record<string, unknown>;
    return {
      id: row.id,
      originalName: row.originalName,
      status: row.status,
      summary: row.summary,
      extractedJson: row.extractedJson,
      classification: fields.classification || fields.docType || 'OTHER',
      confidence: typeof fields.confidence === 'number' ? fields.confidence : null,
      confidenceLabel: fields.confidenceLabel || null,
      suggestedAction: fields.suggestedAction || 'REVIEW_ONLY',
      extractedTextPreview: extractedText.slice(0, 1500),
      error: row.error,
      note: 'Extracted fields are suggestions — verify before creating ERP records. AI never posts stock or money.',
    };
  }

  async list(user: AuthUser) {
    return this.prisma.aiDocumentAssist.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  private extractText(file: { mimetype: string; buffer: Buffer; originalname: string }) {
    const mime = file.mimetype || '';
    if (mime.startsWith('text/') || /\.(txt|csv|md|json)$/i.test(file.originalname)) {
      return file.buffer.toString('utf8');
    }
    // Binary PDFs/Office: store placeholder; LLM path can still note limitations
    const asString = file.buffer.toString('utf8');
    const readable = asString.replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\uFFFF]/g, ' ');
    if (readable.replace(/\s+/g, ' ').trim().length > 80) return readable;
    return `Document uploaded: ${file.originalname} (${mime || 'unknown type'}, ${file.buffer.length} bytes). Text extraction is limited for this format without a dedicated parser.`;
  }

  private heuristicExtract(text: string, name: string) {
    const amount = text.match(/(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.\d{1,2})?)/i);
    const date = text.match(/\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\b/);
    const gstin = text.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]\b/);
    const blob = `${name}\n${text}`.toLowerCase();
    let classification = 'OTHER';
    let suggestedAction = 'REVIEW_ONLY';
    if (/material\s*test\s*certificate|\bmtc\b|heat\s*no|chemical\s*composition/.test(blob)) {
      classification = 'MTC';
      suggestedAction = 'DRAFT_GRN';
    } else if (/bank\s*statement|opening\s*balance|closing\s*balance|utr|neft|rtgs/.test(blob)) {
      classification = 'BANK_STATEMENT';
      suggestedAction = 'REVIEW_ONLY';
    } else if (/purchase\s*order|\bpo\b|indent/.test(blob)) {
      classification = 'PO';
      suggestedAction = 'DRAFT_PO';
    } else if (/tax\s*invoice|invoice|bill\s*of\s*supply/.test(blob)) {
      classification = 'INVOICE';
      suggestedAction = 'DRAFT_INVOICE';
    } else if (/quotat|proforma|offer/.test(blob)) {
      classification = 'QUOTATION';
      suggestedAction = 'CREATE_LEAD';
    } else if (/challan|delivery\s*note|dc\b/.test(blob)) {
      classification = 'CHALLAN';
      suggestedAction = 'DRAFT_GRN';
    } else if (/tender|rfq|bid/.test(blob)) {
      classification = 'TENDER';
      suggestedAction = 'CREATE_LEAD';
    } else if (/receipt|expense|voucher/.test(blob)) {
      classification = 'RECEIPT';
      suggestedAction = 'REVIEW_ONLY';
    }
    const heatNo = text.match(/heat\s*(?:no|number|#)?[:\s-]*([A-Z0-9\-\/]{3,20})/i);
    const batchNo = text.match(/batch\s*(?:no|number|#)?[:\s-]*([A-Z0-9\-\/]{3,20})/i);
    const hits = [amount, date, gstin].filter(Boolean).length;
    const confidence = Math.min(0.85, 0.35 + hits * 0.12 + (classification !== 'OTHER' ? 0.15 : 0));
    return {
      source: name,
      classification,
      confidence,
      confidenceLabel: 'heuristic',
      suggestedAction,
      summary: `Uploaded “${name}” classified as ${classification}. Review fields before any ERP create.`,
      amount: amount ? amount[1].replace(/,/g, '') : null,
      date: date ? date[1] : null,
      gstin: gstin ? gstin[0] : null,
      heatNo: heatNo ? heatNo[1] : null,
      batchNo: batchNo ? batchNo[1] : null,
      vendorName: null,
      customerName: null,
      lineItems: [],
      notes:
        'Heuristic / simulated extraction until durable OCR is connected. Never posts stock or money automatically.',
      simulated: !this.llm.available,
    };
  }

  /** Match extracted GSTIN or party names against live Customer & Vendor masters (Feature 030). */
  private async matchMasterRecords(extracted: Record<string, unknown>) {
    const gstin = typeof extracted.gstin === 'string' ? extracted.gstin : null;
    if (!gstin) return {};
    const [cust, vend] = await Promise.all([
      this.prisma.customer.findFirst({
        where: { gstin: { equals: gstin, mode: 'insensitive' } },
        select: { id: true, customerCode: true, companyName: true },
      }),
      this.prisma.vendor.findFirst({
        where: { gstin: { equals: gstin, mode: 'insensitive' } },
        select: { id: true, vendorCode: true, companyName: true },
      }),
    ]);
    return {
      matchedCustomerId: cust?.id ?? null,
      matchedCustomerName: cust ? `${cust.customerCode} — ${cust.companyName}` : null,
      matchedVendorId: vend?.id ?? null,
      matchedVendorName: vend ? `${vend.vendorCode} — ${vend.companyName}` : null,
    };
  }
}
