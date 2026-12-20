import { Injectable, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  buildIrnPayload, canCancelIrn, creditNoteCheck, dec, ewbRequired, ewbValidUpto, irnRequired, noteEffect, type IrnLine,
} from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService, type DocWithLines } from '../../core/doc-engine.service.js';
import { SettingsService } from '../../core/settings.service.js';
import { MachineTimelineService } from '../../core/machine-timeline.service.js';
import { BusinessError } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';
import { EinvoiceGateway } from './einvoice.gateway.js';

type Tx = Prisma.TransactionClient;
type Db = Tx | PrismaService;
const LIVE = ['APPROVED', 'CLOSED'];
const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
const dataOf = (d: { data: Prisma.JsonValue | null }) => ((d.data as Record<string, unknown> | null) ?? {});
const IRP_TYPE: Record<string, 'INV' | 'CRN' | 'DBN'> = { TI: 'INV', CN: 'CRN', DN: 'DBN' };
export const IRN_CANCEL_REASONS: Record<string, string> = { '1': 'Duplicate', '2': 'Data entry mistake', '3': 'Order cancelled', '4': 'Others' };

/**
 * Phase 4 sales billing: machine sale on the tax invoice, credit notes (reduce the invoice balance,
 * Section 34 time limit, never more than the invoice), debit notes (a separate receivable linked to
 * the invoice), e-invoice IRN / cancel and e-way bill through the gateway, and the guard that an
 * invoice with a live IRN or live notes cannot simply be cancelled.
 */
@Injectable()
export class BillingService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: DocEngineService,
    private readonly settings: SettingsService,
    private readonly timeline: MachineTimelineService,
    private readonly audit: AuditService,
    private readonly gateway: EinvoiceGateway,
  ) {}

  onModuleInit() {
    this.engine.register('TI', {
      onApproved: async (tx, ctx, doc) => {
        for (const l of doc.lines) {
          if (!l.machineId || doc.kind === 'RENT' || doc.kind === 'SERVICE' || doc.kind === 'AMC') continue;
          await tx.machine.update({ where: { id: l.machineId }, data: { ownershipType: 'SOLD', currentCustomerId: doc.customerId } });
          await this.timeline.record(tx, l.machineId, { eventType: 'SOLD', title: `Sold to ${doc.partyName ?? 'customer'} (${doc.docNo})`, docType: 'TI', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id, amountKind: 'REVENUE', amount: l.taxable.toString() });
        }
      },
      onCancelled: (tx, _ctx, doc, wasApproved) => (wasApproved ? this.guardCancel(tx, doc) : undefined),
    });

    this.engine.register(['CN', 'DN'], {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if ((target !== 'CN' && target !== 'DN') || src.docType !== 'TI') return;
        input.fields = { ...(input.fields ?? {}), refNo: src.docNo, refDate: iso(src.docDate), invoiceId: src.id };
      },
      onSubmit: async (tx, _ctx, doc) => {
        const inv = await this.invoiceOf(tx, doc);
        if (!inv) throw new BusinessError(`Raise the ${doc.docType === 'CN' ? 'credit' : 'debit'} note from its tax invoice (Convert → ${doc.docType === 'CN' ? 'Raise credit note' : 'Raise debit note'}).`);
        if (inv.customerId !== doc.customerId) throw new BusinessError('The note must be for the same customer as the invoice.');
        if (doc.docType === 'CN') {
          const earlier = await this.notesTotal(tx, inv.id, 'CN', doc.id);
          const err = creditNoteCheck({ invoiceTotal: inv.grandTotal.toString(), earlierCredits: earlier.toString(), noteTotal: doc.grandTotal.toString(), invoiceDate: iso(inv.docDate)!, noteDate: iso(doc.docDate)! });
          if (err) throw new BusinessError(err);
        } else if (dec(doc.grandTotal).lte(0)) throw new BusinessError('The debit note total must be more than zero.');
      },
      onApproved: async (tx, ctx, doc) => {
        if (doc.docType !== 'CN') return;
        const inv = (await this.invoiceOf(tx, doc))!;
        await tx.$executeRaw`SELECT 1 FROM "Doc" WHERE id IN (${Prisma.join([doc.id, inv.id])}) FOR UPDATE`;
        const fresh = await tx.doc.findUniqueOrThrow({ where: { id: inv.id } });
        const eff = noteEffect('CN', fresh.balanceDue.toString(), doc.grandTotal.toString());
        if (dec(eff.applied).gt(0)) {
          await tx.docAllocation.create({ data: { companyId: ctx.companyId, kind: 'CREDIT_NOTE', fromDocId: doc.id, fromType: 'CN', toDocId: inv.id, toType: 'TI', amount: eff.applied, createdById: ctx.user.id } });
          await tx.doc.update({ where: { id: doc.id }, data: { adjustedTotal: { increment: eff.applied }, balanceDue: { decrement: eff.applied } } });
          const after = await tx.doc.update({ where: { id: inv.id }, data: { adjustedTotal: { increment: eff.applied }, balanceDue: { decrement: eff.applied } } });
          if (dec(after.balanceDue).lte(0) && after.stage !== 'PAID') await tx.doc.update({ where: { id: inv.id }, data: { stage: 'PAID' } });
        }
      },
      onCancelled: async (tx, ctx, doc, wasApproved) => {
        if (!wasApproved) return;
        await this.guardCancel(tx, doc);
        if (doc.docType === 'DN') {
          const settled = await tx.docAllocation.findFirst({ where: { toDocId: doc.id, reversedAt: null } });
          if (settled) throw new BusinessError('A receipt is allocated to this debit note. Cancel or re-allocate the receipt first.');
        }
        const rows = await tx.docAllocation.findMany({ where: { fromDocId: doc.id, reversedAt: null } });
        for (const r of rows) {
          await tx.docAllocation.update({ where: { id: r.id }, data: { reversedAt: new Date() } });
          await tx.doc.update({ where: { id: r.fromDocId }, data: { adjustedTotal: { decrement: r.amount }, balanceDue: { increment: r.amount } } });
          const inv = await tx.doc.update({ where: { id: r.toDocId }, data: { adjustedTotal: { decrement: r.amount }, balanceDue: { increment: r.amount } } });
          if (inv.stage === 'PAID' && dec(inv.balanceDue).gt(0)) await tx.doc.update({ where: { id: inv.id }, data: { stage: null } });
        }
        if (rows.length) await this.audit.log({ actorId: ctx.user.id, module: 'billing', action: 'UNALLOCATE', entityType: 'DocAllocation', entityId: doc.id, after: { reversed: rows.map((r) => ({ id: r.id, amount: r.amount.toString() })) } as Prisma.InputJsonValue });
      },
    });
  }

  // ── guards ──────────────────────────────────────────────────────────────
  /** An invoice with a live IRN, or with live notes / receipts against it, cannot just be cancelled. */
  private async guardCancel(tx: Tx, doc: DocWithLines) {
    if (doc.irn) {
      throw new BusinessError(
        doc.irnAckDate && canCancelIrn(doc.irnAckDate)
          ? 'This document has a live IRN. Cancel the IRN first (allowed within 24 hours of generation), then cancel the document.'
          : `The IRN of this document is older than 24 hours and can no longer be cancelled on the IRP. Issue a ${doc.docType === 'TI' ? 'credit note' : 'reverse note'} instead.`,
      );
    }
    if (doc.docType === 'TI') {
      const notes = await tx.documentLink.findMany({ where: { parentId: doc.id, childType: { in: ['CN', 'DN'] } } });
      const live = notes.length ? await tx.doc.findFirst({ where: { id: { in: notes.map((n) => n.childId) }, status: { not: 'CANCELLED' } } }) : null;
      if (live) throw new BusinessError(`${live.docType === 'CN' ? 'Credit' : 'Debit'} note ${live.docNo} is raised against this invoice. Cancel it first.`);
    }
  }

  private async invoiceOf(db: Db, note: DocWithLines) {
    const id = dataOf(note).invoiceId as string | undefined;
    if (id) return db.doc.findFirst({ where: { id, docType: 'TI', status: { in: LIVE }, companyId: note.companyId } });
    const link = await db.documentLink.findFirst({ where: { childId: note.id, parentType: 'TI' } });
    return link ? db.doc.findFirst({ where: { id: link.parentId, status: { in: LIVE } } }) : null;
  }

  private async notesTotal(db: Db, invoiceId: string, type: 'CN' | 'DN', exclude?: string) {
    const r = await db.doc.aggregate({
      where: { docType: type, status: { in: [...LIVE, 'SUBMITTED'] }, id: exclude ? { not: exclude } : undefined, data: { path: ['invoiceId'], equals: invoiceId } },
      _sum: { grandTotal: true },
    });
    return dec(r._sum.grandTotal ?? 0);
  }

  // ── invoice summary (notes + receivable) ────────────────────────────────
  async notes(ctx: Ctx, id: string) {
    this.engine.assertCan(ctx, 'TI', 'view');
    const inv = await this.engine.load(this.prisma, ctx, id, 'TI');
    const notes = await this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, docType: { in: ['CN', 'DN'] }, status: { not: 'CANCELLED' }, data: { path: ['invoiceId'], equals: id } },
      select: { id: true, docType: true, docNo: true, docDate: true, status: true, grandTotal: true, balanceDue: true }, orderBy: { docDate: 'asc' },
    });
    const live = notes.filter((n) => LIVE.includes(n.status));
    const credit = live.filter((n) => n.docType === 'CN').reduce((s, n) => s.add(dec(n.grandTotal)), dec(0));
    const debitDue = live.filter((n) => n.docType === 'DN').reduce((s, n) => s.add(dec(n.balanceDue)), dec(0));
    return {
      notes: notes.map((n) => ({ ...n, docDate: iso(n.docDate), grandTotal: n.grandTotal.toString(), balanceDue: n.balanceDue.toString() })),
      invoiceTotal: inv.grandTotal.toString(), credited: credit.toFixed(2), invoiceBalance: inv.balanceDue.toString(),
      debitNotesDue: debitDue.toFixed(2), netReceivable: dec(inv.balanceDue).add(debitDue).toFixed(2),
    };
  }

  // ── e-invoice / e-way bill ──────────────────────────────────────────────
  private async einvoiceInput(db: Db, ctx: Ctx, type: string) {
    if (!IRP_TYPE[type]) throw new BusinessError('E-invoice applies to tax invoices, credit notes and debit notes.');
    this.engine.assertCan(ctx, type, 'view');
    return this.prisma.company.findUniqueOrThrow({ where: { id: ctx.companyId } });
  }

  private async payloadFor(db: Db, doc: DocWithLines, company: { gstin: string; legalName: string; addressLine1: string; city: string; pincode: string; stateCode: string; phone: string | null; email: string | null }) {
    const cust = doc.customerId ? await db.customer.findUnique({ where: { id: doc.customerId } }) : null;
    const items = await db.product.findMany({ where: { id: { in: doc.lines.map((l) => l.itemId).filter((x): x is string => !!x) } }, select: { id: true, hsnCode: true } });
    const gstin = doc.partyGstin ?? cust?.gstin ?? '';
    const lines: IrnLine[] = doc.lines.map((l, i) => {
      const hsn = (l.hsn ?? items.find((it) => it.id === l.itemId)?.hsnCode ?? '').replace(/\s/g, '');
      const gross = dec(l.qty).mul(dec(l.rate));
      return {
        slNo: i + 1, description: l.description, hsn, isService: hsn.startsWith('99'), qty: l.qty.toString(), uom: l.uom ?? 'NOS', rate: l.rate.toString(),
        discount: gross.sub(dec(l.taxable)).toFixed(2), taxable: l.taxable.toString(), gstRate: l.taxRatePct.toString(),
        igst: l.igst.toString(), cgst: l.cgst.toString(), sgst: l.sgst.toString(), total: l.total.toString(),
      };
    });
    return buildIrnPayload({
      docType: IRP_TYPE[doc.docType]!, docNo: doc.docNo, docDate: iso(doc.docDate)!,
      seller: { gstin: company.gstin, legalName: company.legalName, address1: company.addressLine1, city: company.city, pincode: company.pincode, stateCode: company.stateCode, phone: company.phone, email: company.email },
      buyer: { gstin, legalName: doc.partyName ?? cust?.companyName ?? '', address1: cust?.billingAddress ?? doc.billingAddress ?? '', city: cust?.billingCity ?? '', pincode: cust?.billingPincode ?? '', stateCode: gstin.slice(0, 2), phone: cust?.phone ?? null, email: cust?.email ?? null },
      posStateCode: doc.placeOfSupply ?? gstin.slice(0, 2), lines, reverseCharge: doc.reverseCharge, roundOff: doc.roundOff.toString(), total: doc.grandTotal.toString(),
    });
  }

  async einvoiceStatus(ctx: Ctx, type: string, id: string) {
    const company = await this.einvoiceInput(this.prisma, ctx, type);
    const doc = await this.engine.load(this.prisma, ctx, id, type);
    const required = irnRequired({ einvoiceApplicable: company.einvoiceApplicable, buyerGstin: doc.partyGstin, docType: type });
    const { payload, errors } = await this.payloadFor(this.prisma, doc, company);
    const threshold = await this.settings.get('ewb.threshold');
    const d = dataOf(doc);
    return {
      mode: this.gateway.mode, applicable: company.einvoiceApplicable, required, irn: doc.irn, ackNo: doc.irnAckNo, ackDate: doc.irnAckDate?.toISOString() ?? null,
      signedQr: doc.signedQr, canCancel: !!doc.irn && !!doc.irnAckDate && canCancelIrn(doc.irnAckDate), cancelled: d.irnCancelled ?? null,
      ewbNo: doc.ewbNo, ewbValidUpto: doc.ewbValidUpto?.toISOString() ?? null,
      ewbRequired: type === 'TI' && ewbRequired(doc.lines.map((l) => ({ hsn: (payload.ItemList as { HsnCd: string }[])[l.lineNo - 1]?.HsnCd ?? l.hsn, taxable: l.taxable.toString(), tax: dec(l.cgst).add(l.sgst).add(l.igst).toString() })), threshold),
      ewbThreshold: threshold, vehicleNo: d.vehicleNo ?? null, preflight: errors, finalPrint: !required || !!doc.irn, status: doc.status, payload,
    };
  }

  async generateIrn(ctx: Ctx, type: string, id: string) {
    const company = await this.einvoiceInput(this.prisma, ctx, type);
    this.engine.assertCan(ctx, type, 'approve');
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT 1 FROM "Doc" WHERE id = ${id} FOR UPDATE`;
      const doc = await this.engine.load(tx, ctx, id, type);
      if (!LIVE.includes(doc.status)) throw new BusinessError('Approve the document before generating its IRN.');
      if (doc.irn) throw new BusinessError(`The IRN is already generated (ack ${doc.irnAckNo}).`);
      if (!company.einvoiceApplicable) throw new BusinessError(`E-invoicing is not enabled for ${company.legalName}. Turn it on in the company settings if the turnover limit applies.`);
      if (!doc.partyGstin) throw new BusinessError('The customer has no GSTIN: a B2C invoice does not need an IRN.');
      if (dataOf(doc).irnCancelled) throw new BusinessError('The IRN of this document number was cancelled. The IRP does not allow the same number again: cancel this document and raise a new one.');
      const { payload, errors } = await this.payloadFor(tx, doc, company);
      if (errors.length) throw new BusinessError(`The IRP would reject this document: ${errors.join(' ')}`);
      const items = payload.ItemList as { HsnCd: string; AssAmt: number }[];
      const main = [...items].sort((a, b) => b.AssAmt - a.AssAmt)[0]?.HsnCd ?? '';
      const r = await this.gateway.generateIrn(payload, { sellerGstin: company.gstin, fy: doc.fyCode, typ: IRP_TYPE[type]!, docNo: doc.docNo, buyerGstin: doc.partyGstin, docDate: (payload.DocDtls as { Dt: string }).Dt, total: doc.grandTotal.toString(), itemCount: items.length, mainHsn: main });
      const d = dataOf(doc);
      await tx.doc.update({ where: { id }, data: { irn: r.irn, irnAckNo: r.ackNo, irnAckDate: r.ackDate, signedQr: r.signedQr, data: { ...d, einvoice: { mode: this.gateway.mode, at: new Date().toISOString(), by: ctx.user.id } } as Prisma.InputJsonValue } });
      await this.audit.log({ actorId: ctx.user.id, module: 'billing', action: 'IRN_GENERATE', entityType: `Doc:${type}`, entityId: id, after: { irn: r.irn, ackNo: r.ackNo, mode: this.gateway.mode } });
      return { irn: r.irn, ackNo: r.ackNo, ackDate: r.ackDate.toISOString(), mode: this.gateway.mode };
    }, { timeout: 45000 });
  }

  async cancelIrn(ctx: Ctx, type: string, id: string, reasonCode: string, remark: string) {
    await this.einvoiceInput(this.prisma, ctx, type);
    this.engine.assertCan(ctx, type, 'approve');
    if (!IRN_CANCEL_REASONS[reasonCode]) throw new BusinessError('Choose a cancel reason: 1 Duplicate, 2 Data entry mistake, 3 Order cancelled, 4 Others.');
    if (!remark?.trim()) throw new BusinessError('Enter a remark for the IRN cancellation.');
    return this.prisma.$transaction(async (tx) => {
      const doc = await this.engine.load(tx, ctx, id, type);
      if (!doc.irn) throw new BusinessError('This document has no IRN.');
      if (!doc.irnAckDate || !canCancelIrn(doc.irnAckDate)) throw new BusinessError('An IRN can be cancelled only within 24 hours. Issue a credit note instead.');
      await this.gateway.cancelIrn(doc.irn, reasonCode, remark.trim());
      const d = dataOf(doc);
      const cancelled = { irn: doc.irn, ackNo: doc.irnAckNo, ewbNo: doc.ewbNo, reason: IRN_CANCEL_REASONS[reasonCode], remark: remark.trim(), at: new Date().toISOString(), by: ctx.user.id };
      await tx.doc.update({ where: { id }, data: { irn: null, irnAckNo: null, irnAckDate: null, signedQr: null, ewbNo: null, ewbValidUpto: null, data: { ...d, irnCancelled: cancelled } as Prisma.InputJsonValue } });
      await this.audit.log({ actorId: ctx.user.id, module: 'billing', action: 'IRN_CANCEL', entityType: `Doc:${type}`, entityId: id, after: cancelled });
      return { cancelled: true };
    });
  }

  async generateEwb(ctx: Ctx, id: string, body: { distanceKm: number; vehicleNo?: string; transporterId?: string }) {
    const company = await this.einvoiceInput(this.prisma, ctx, 'TI');
    this.engine.assertCan(ctx, 'TI', 'approve');
    return this.prisma.$transaction(async (tx) => {
      const doc = await this.engine.load(tx, ctx, id, 'TI');
      if (!LIVE.includes(doc.status)) throw new BusinessError('Approve the invoice before generating the e-way bill.');
      if (doc.ewbNo) throw new BusinessError(`E-way bill ${doc.ewbNo} is already generated.`);
      if (irnRequired({ einvoiceApplicable: company.einvoiceApplicable, buyerGstin: doc.partyGstin, docType: 'TI' }) && !doc.irn) throw new BusinessError('Generate the IRN first: the e-way bill is created from the IRN.');
      const d = dataOf(doc);
      const vehicleNo = String(body.vehicleNo ?? d.vehicleNo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!/^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$/.test(vehicleNo)) throw new BusinessError('Enter the vehicle number (e.g. GJ06AB1234).');
      let valid: string;
      try { valid = ewbValidUpto(new Date().toISOString().slice(0, 10), Number(body.distanceKm)); } catch (e) { throw new BusinessError((e as Error).message); }
      const r = await this.gateway.generateEwb({ irn: doc.irn, distanceKm: Number(body.distanceKm), vehicleNo, transporterId: body.transporterId ?? null, validUpto: new Date(`${valid}T18:29:59Z`) });
      await tx.doc.update({ where: { id }, data: { ewbNo: r.ewbNo, ewbValidUpto: r.validUpto, data: { ...d, vehicleNo, ewb: { distanceKm: Number(body.distanceKm), at: new Date().toISOString(), by: ctx.user.id, mode: this.gateway.mode } } as Prisma.InputJsonValue } });
      await this.audit.log({ actorId: ctx.user.id, module: 'billing', action: 'EWB_GENERATE', entityType: 'Doc:TI', entityId: id, after: { ewbNo: r.ewbNo, vehicleNo, distanceKm: body.distanceKm } });
      return { ewbNo: r.ewbNo, validUpto: r.validUpto.toISOString() };
    });
  }
}
