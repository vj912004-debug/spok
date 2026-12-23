import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { type Ctx } from '../../core/company-context.js';
import { BusinessError } from '../../core/business-error.js';
import { AutomationConfigService } from './automation-config.service.js';
import { isSafeBridgeHost } from './automation-crypto.util.js';

function parseTallyTags(xml: string, tagName: string): Record<string, string>[] {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'gi');
  const results: Record<string, string>[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) {
    const inner = match[1] ?? '';
    const item: Record<string, string> = {};
    const nameAttr = /NAME="([^"]+)"/i.exec(match[0]);
    if (nameAttr?.[1]) item.NAME = nameAttr[1];
    const leafRe = /<([A-Z0-9_.-]+)>([^<]+)<\/\1>/gi;
    let lf: RegExpExecArray | null;
    while ((lf = leafRe.exec(inner)) !== null) {
      item[lf[1]!.toUpperCase()] = lf[2]!.trim();
    }
    if (Object.keys(item).length) results.push(item);
  }
  return results;
}

@Injectable()
export class TallyShantiService {
  private readonly log = new Logger('ErpBridges');

  constructor(
    private readonly prisma: PrismaService,
    private readonly cfg: AutomationConfigService,
    private readonly audit: AuditService,
  ) {}

  // ── TALLY ERP 9 READ-ONLY BRIDGE ────────────────────────────────────────

  private async postTallyXml(reportOrCollection: string, type: 'Collection' | 'Report', companyName?: string) {
    const raw = await this.cfg.getRaw('tally');
    const host = raw.host || '';
    const port = raw.port || '9000';
    if (!host) throw new BusinessError('Tally ERP 9 host is not configured. Save local bridge/VPN settings first.');
    const target = host.startsWith('http') ? host : `http://${host}:${port}`;
    if (!isSafeBridgeHost(target)) {
      throw new BusinessError('Security error: Tally bridge refuses unencrypted public-internet hosts. Use localhost, private VPN IP, or HTTPS tunnel.');
    }

    const cmpTag = companyName ? `<SVCURRENTCOMPANY>${companyName}</SVCURRENTCOMPANY>` : '';
    const xml = `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>${type}</TYPE><ID>${reportOrCollection}</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>${cmpTag}</STATICVARIABLES></DESC></BODY></ENVELOPE>`;
    const res = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml' },
      body: xml,
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new BusinessError(`Tally ERP 9 HTTP ${res.status}`);
    return res.text();
  }

  /** Performs read-only synchronization from Tally ERP 9 into ExternalSyncRecord (duplicate-safe). */
  async syncTallyReadOnly(ctx: Ctx, body?: { companyName?: string; scopes?: string[] }) {
    const raw = await this.cfg.getRaw('tally');
    const companyName = body?.companyName?.trim() || raw.companyName || ctx.company.legalName;
    const scopes = body?.scopes?.length ? body.scopes : ['Ledger', 'Group', 'Stock Item', 'Day Book'];
    let total = 0;
    const details: Record<string, number> = {};

    try {
      for (const scope of scopes) {
        const xml = await this.postTallyXml(
          scope === 'Ledger'
            ? 'List of Ledgers'
            : scope === 'Group'
              ? 'List of Groups'
              : scope === 'Stock Item'
                ? 'List of Stock Items'
                : 'Day Book',
          scope === 'Day Book' ? 'Report' : 'Collection',
          companyName,
        );

        const tag = scope === 'Ledger' ? 'LEDGER' : scope === 'Group' ? 'GROUP' : scope === 'Stock Item' ? 'STOCKITEM' : 'VOUCHER';
        const entityKind = scope === 'Ledger' ? 'LEDGER' : scope === 'Group' ? 'GROUP' : scope === 'Stock Item' ? 'STOCK' : 'VOUCHER';
        const rows = parseTallyTags(xml, tag);

        for (const [idx, r] of rows.entries()) {
          const externalKey = r.GUID || r.MASTERID || `${entityKind}:${r.NAME || r.VOUCHERNUMBER || idx}`;
          const displayName = r.NAME || r.VOUCHERNUMBER || r.PARTYLEDGERNAME || externalKey;
          await this.prisma.externalSyncRecord.upsert({
            where: {
              system_companyName_entityKind_externalKey: {
                system: 'TALLY_ERP9',
                companyName,
                entityKind,
                externalKey,
              },
            },
            update: { displayName, payload: r as never, syncedAt: new Date() },
            create: { system: 'TALLY_ERP9', companyName, entityKind, externalKey, displayName, payload: r as never },
          });
        }
        details[entityKind] = rows.length;
        total += rows.length;
      }

      await this.cfg.recordSyncRun({ system: 'TALLY', companyName, mode: 'READ_ONLY', status: 'SUCCESS', recordCount: total, summary: details, triggeredBy: ctx.user.id });
      await this.audit.log({ actorId: ctx.user.id, module: 'automation', action: 'TALLY_SYNC_READONLY', entityType: 'ExternalSyncRun', entityId: companyName, after: details });
      return { ok: true, mode: 'READ_ONLY', companyName, total, details };
    } catch (e) {
      const msg = (e as Error).message;
      await this.cfg.recordSyncRun({ system: 'TALLY', companyName, mode: 'READ_ONLY', status: 'FAILED', error: msg, triggeredBy: ctx.user.id });
      throw new BusinessError(`Tally read-only sync failed: ${msg}`);
    }
  }

  async listSynced(system: 'TALLY_ERP9' | 'SHANTI_ERP', entityKind?: string) {
    return this.prisma.externalSyncRecord.findMany({
      where: { system, ...(entityKind ? { entityKind } : {}) },
      orderBy: { syncedAt: 'desc' },
      take: 250,
    });
  }

  /** Reconciles read-only Tally Ledger/Voucher counts & customer/vendor matches against Sumesh ERP without altering data. */
  async tallyReconciliation(ctx: Ctx) {
    const [tallyLedgers, tallyVouchers, tallyStock, erpCustomers, erpVendors, erpInvoices] = await Promise.all([
      this.prisma.externalSyncRecord.findMany({ where: { system: 'TALLY_ERP9', entityKind: 'LEDGER' }, take: 500 }),
      this.prisma.externalSyncRecord.findMany({ where: { system: 'TALLY_ERP9', entityKind: 'VOUCHER' }, take: 500 }),
      this.prisma.externalSyncRecord.findMany({ where: { system: 'TALLY_ERP9', entityKind: 'STOCK' }, take: 500 }),
      this.prisma.customer.findMany({ where: { isActive: true }, select: { id: true, companyName: true, gstin: true } }),
      this.prisma.vendor.findMany({ where: { isActive: true }, select: { id: true, companyName: true, gstin: true } }),
      this.prisma.doc.count({ where: { companyId: ctx.companyId, docType: 'TI', status: 'APPROVED' } }),
    ]);

    const erpNames = new Set([
      ...erpCustomers.map((c) => c.companyName.trim().toLowerCase()),
      ...erpVendors.map((v) => v.companyName.trim().toLowerCase()),
    ]);
    const matchedLedgers = tallyLedgers.filter((l) => erpNames.has((l.displayName ?? '').trim().toLowerCase())).length;

    return {
      mode: 'READ_ONLY',
      writeBackEnabled: (await this.cfg.getRaw('tally')).writeBackEnabled === 'true',
      tally: { ledgers: tallyLedgers.length, vouchers: tallyVouchers.length, stockItems: tallyStock.length },
      erp: { customers: erpCustomers.length, vendors: erpVendors.length, approvedInvoices: erpInvoices },
      matchedPartyLedgers: matchedLedgers,
      unmatchedTallyLedgers: Math.max(0, tallyLedgers.length - matchedLedgers),
      authoritativeSourcePolicy: {
        masters: 'Sumesh ERP (Customers, Vendors, Machines)',
        operationsAndBilling: 'Sumesh ERP (Orders, Rental, Service, Invoices)',
        historicalAudit: 'Tally ERP 9 (Read-Only Reference & Reconciliation)',
      },
    };
  }

  /** Tally write-back is hard-disabled by default; when enabled by admin it STILL queues into AI Approval Center. */
  async requestTallyWriteBack(ctx: Ctx, body: { voucherType: string; partyName: string; amount: string; date: string; narration?: string }) {
    const raw = await this.cfg.getRaw('tally');
    if (raw.writeBackEnabled !== 'true') {
      throw new BusinessError('Tally write-back is disabled by safety policy. Complete read-only reconciliation and explicitly enable write-back in Integration Settings first.');
    }
    return this.prisma.aiApprovalItem.create({
      data: {
        actionType: 'TALLY_WRITEBACK',
        title: `Tally ${body.voucherType} write-back: ${body.partyName}`,
        summary: `Amount ${body.amount} dated ${body.date} — requires administrator approval before writing to Tally ERP 9.`,
        payload: body as never,
        status: 'PENDING',
        companyId: ctx.companyId,
        requestedById: ctx.user.id,
      },
    });
  }

  // ── SHANTI ERP CONFIGURABLE ADAPTER ─────────────────────────────────────

  async importShantiPendingPos(ctx: Ctx, rows: { poNo: string; date?: string; vendor?: string; item?: string; qty?: string; pendingQty?: string; value?: string }[]) {
    const shantiCfg = await this.cfg.getRaw('shanti');
    if (shantiCfg.enabled !== 'true') {
      throw new BusinessError('Shanti ERP integration is currently inactive until vendor credentials / supported export method are enabled in Integration Settings.');
    }
    let imported = 0;
    for (const r of rows) {
      if (!r.poNo?.trim()) continue;
      const key = `${r.poNo.trim()}:${r.item?.trim() || 'line'}`;
      await this.prisma.externalSyncRecord.upsert({
        where: {
          system_companyName_entityKind_externalKey: {
            system: 'SHANTI_ERP',
            companyName: ctx.company.code,
            entityKind: 'PENDING_PO',
            externalKey: key,
          },
        },
        update: { displayName: `${r.poNo} · ${r.vendor || ''}`.trim(), payload: r as never, syncedAt: new Date() },
        create: { system: 'SHANTI_ERP', companyName: ctx.company.code, entityKind: 'PENDING_PO', externalKey: key, displayName: `${r.poNo} · ${r.vendor || ''}`.trim(), payload: r as never },
      });
      imported++;
    }
    await this.cfg.recordSyncRun({ system: 'SHANTI', companyName: ctx.company.code, mode: 'IMPORT', status: 'SUCCESS', recordCount: imported, triggeredBy: ctx.user.id });
    return { imported };
  }

  async shantiPendingPoSummary(ctx: Ctx) {
    const [cfg, shantiPos, erpPendingPos] = await Promise.all([
      this.cfg.getPublicOne('shanti'),
      this.prisma.externalSyncRecord.findMany({ where: { system: 'SHANTI_ERP', entityKind: 'PENDING_PO' }, orderBy: { syncedAt: 'desc' }, take: 200 }),
      this.prisma.doc.findMany({
        where: { companyId: ctx.companyId, docType: 'PO', status: 'APPROVED', convertState: { not: 'FULL' } },
        select: { id: true, docNo: true, docDate: true, partyName: true, grandTotal: true, dueDate: true },
        orderBy: { docDate: 'desc' },
        take: 50,
      }),
    ]);

    return {
      integrationStatus: cfg.enabled ? 'active' : 'pending_vendor_docs',
      externalPendingPos: shantiPos,
      erpOpenPurchaseOrders: erpPendingPos.map((p) => ({
        id: p.id,
        docNo: p.docNo,
        docDate: p.docDate.toISOString().slice(0, 10),
        vendor: p.partyName,
        total: p.grandTotal.toString(),
        dueDate: p.dueDate ? p.dueDate.toISOString().slice(0, 10) : null,
      })),
      dailySummaryText: `${erpPendingPos.length} open ERP purchase order(s) + ${shantiPos.length} synced Shanti ERP pending PO line(s).`,
    };
  }
}
