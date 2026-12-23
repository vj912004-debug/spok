import { Injectable, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  LOST_REASONS, adjustAdvances, allocateReceipt, assertProformaAllowed, canMoveLead, comparePoWithQuotation, creditCheck, dec, isDue,
  quoteFollowUpDate, validateLost, type CreditResult,
} from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService, type DocWithLines } from '../../core/doc-engine.service.js';
import { SettingsService } from '../../core/settings.service.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { assertPerm, type Ctx } from '../../core/company-context.js';

type Tx = Prisma.TransactionClient;
type Db = Tx | PrismaService;
const LIVE = ['APPROVED', 'CLOSED'];
/** documents the customer owes on: tax invoices and debit notes */
const RECEIVABLE = ['TI', 'DN'];
const LOST_CODES = LOST_REASONS.map((o) => o.value);
const today = () => new Date().toISOString().slice(0, 10);
const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);

/**
 * Sales & CRM rules on top of the document engine:
 * credit limit on SO submit, no proforma on a fully invoiced SO, advances (receipt against
 * PI/SO) adjusted automatically on the tax invoice, receipts settling invoices, lost reasons,
 * lead stages and follow-ups.
 */
@Injectable()
export class SalesService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: DocEngineService,
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
  ) {}

  onModuleInit() {
    this.engine.register('SO', {
      onSubmit: async (tx, _ctx, doc) => {
        const r = await this.credit(tx, doc.customerId, doc.grandTotal.toString(), doc.id);
        if (r.action === 'BLOCK') throw new BusinessError(`${r.message} Credit control is set to block; collect payment or ask accounts to raise the limit.`);
        if (r.action === 'APPROVAL') return [{ reason: r.message!, roles: ['SALES_MANAGER', 'ACCOUNTS_MANAGER', 'DIRECTOR'] }];
      },
      afterConvert: async (tx, ctx, src) => {
        if (src.docType === 'QTN' || src.docType === 'CPO' || src.docType === 'PI') await this.engine.setStage(tx, ctx, src, 'WON');
      },
    });

    this.engine.register('PI', {
      beforeSave: async (tx, _ctx, _type, input) => {
        await this.checkProforma(tx, (input.lines ?? []).map((l) => l.sourceLineId).filter((x): x is string => !!x));
      },
      onSubmit: async (tx, _ctx, doc) => {
        await this.checkProforma(tx, doc.lines.map((l) => l.sourceLineId).filter((x): x is string => !!x));
      },
    });

    this.engine.register('ENQ', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        // a lead without a customer: the convert dialog asks for one
        if (src.docType === 'LEAD' && target === 'ENQ' && !src.customerId) {
          const cid = input.fields?.customerId as string | undefined;
          if (!cid) throw new BusinessError('This lead is not linked to a customer yet. Create the customer from the lead (or pick one) first.');
          input.customerId = cid;
          delete input.fields!.customerId;
        }
      },
      afterConvert: async (tx, ctx, src) => {
        if (src.docType === 'LEAD') await this.engine.setStage(tx, ctx, src, 'ENQUIRY');
      },
    });
    this.engine.register(['QTN', 'RQ', 'ST'], {
      afterConvert: async (tx, ctx, src) => {
        if (src.docType === 'ENQ') await this.engine.setStage(tx, ctx, src, 'QUOTED');
      },
    });
    this.engine.register('CPO', {
      afterConvert: async (tx, ctx, src) => { if (src.docType === 'QTN') await this.engine.setStage(tx, ctx, src, 'WON'); },
      onSubmit: async (tx, _ctx, doc) => {
        const link = await tx.documentLink.findFirst({ where: { childType: 'CPO', childId: doc.id, parentType: 'QTN' } });
        if (!link) {
          await tx.doc.update({ where: { id: doc.id }, data: { data: { ...((doc.data as Record<string, unknown>) ?? {}), poComparison: null } as Prisma.InputJsonValue } });
          return;
        }
        const qtn = await tx.doc.findUnique({ where: { id: link.parentId }, include: { lines: { orderBy: { lineNo: 'asc' } } } });
        if (!qtn) return;
        const toLine = (l: { id: string; sourceLineId: string | null; itemId: string | null; description: string; qty: Prisma.Decimal; rate: Prisma.Decimal; discountPct: Prisma.Decimal; taxRatePct: Prisma.Decimal }) => ({
          id: l.id, sourceLineId: l.sourceLineId, itemId: l.itemId, description: l.description, qty: l.qty.toString(), rate: l.rate.toString(), discountPct: l.discountPct.toString(), taxRatePct: l.taxRatePct.toString(),
        });
        const result = comparePoWithQuotation(qtn.docNo, qtn.lines.map(toLine), doc.lines.map(toLine));
        const differences = [...result.differences];
        if (qtn.customerId && doc.customerId && qtn.customerId !== doc.customerId) {
          differences.unshift({ line: 'Customer', field: 'Description', quotation: qtn.partyName ?? qtn.customerId, po: doc.partyName ?? doc.customerId });
        }
        const comparison = { ...result, differences, matched: differences.length === 0 };
        await tx.doc.update({ where: { id: doc.id }, data: { data: { ...((doc.data as Record<string, unknown>) ?? {}), poComparison: comparison } as unknown as Prisma.InputJsonValue } });
        if (!comparison.matched) {
          return [{ reason: `Customer PO differs from quotation ${qtn.docNo} in ${differences.length} place(s): ${[...new Set(differences.map((d) => d.field.toLowerCase()))].join(', ')}`, roles: ['SALES_MANAGER', 'DIRECTOR'] }];
        }
      },
    });

    this.engine.register('RCPT', {
      onApproved: (tx, ctx, doc) => this.onReceiptApproved(tx, ctx, doc),
      onCancelled: (tx, ctx, doc, wasApproved) => (wasApproved ? this.reverseAllocations(tx, ctx, { fromDocId: doc.id }) : undefined),
    });
    this.engine.register('TI', {
      onApproved: (tx, ctx, doc) => this.adjustAdvancesOn(tx, ctx, doc),
      onCancelled: (tx, ctx, doc, wasApproved) => (wasApproved ? this.reverseAllocations(tx, ctx, { toDocId: doc.id }) : undefined),
    });
  }

  // ── credit ───────────────────────────────────────────────────────────────
  /** Customer exposure across both companies (the customer master is shared). */
  async credit(db: Db, customerId: string | null, orderValue: string, excludeOrderId?: string): Promise<CreditResult> {
    const mode = await this.settings.get('credit.mode');
    if (!customerId) return creditCheck({ creditLimit: 0, outstanding: 0, orderValue, mode });
    const cust = await db.customer.findUnique({ where: { id: customerId }, select: { creditLimit: true } });
    const [inv, adv, orders] = await Promise.all([
      db.doc.aggregate({ where: { customerId, docType: { in: RECEIVABLE }, status: { in: LIVE } }, _sum: { balanceDue: true } }),
      db.doc.aggregate({ where: { customerId, docType: { in: ['RCPT', 'CN'] }, status: { in: LIVE }, NOT: { data: { path: ['isDeposit'], equals: true } } }, _sum: { balanceDue: true } }),
      db.doc.findMany({
        where: { customerId, docType: 'SO', status: 'APPROVED', convertState: { not: 'FULL' }, ...(excludeOrderId ? { id: { not: excludeOrderId } } : {}) },
        include: { lines: true },
      }),
    ]);
    let openOrders = dec(0);
    for (const so of orders) {
      const invoiced = await this.invoicedBySoLine(db, so.lines.map((l) => l.id));
      for (const l of so.lines) {
        if (dec(l.qty).lte(0)) continue;
        const left = dec(l.qty).sub(dec(invoiced[l.id] ?? 0));
        if (left.gt(0)) openOrders = openOrders.add(dec(l.total).mul(left).div(dec(l.qty)));
      }
    }
    return creditCheck({
      creditLimit: cust?.creditLimit?.toString() ?? 0,
      outstanding: inv._sum.balanceDue?.toString() ?? 0,
      unadjustedAdvances: adv._sum.balanceDue?.toString() ?? 0,
      openOrders: openOrders.toFixed(2),
      orderValue,
      mode,
    });
  }

  // ── tracing order lines to invoices ───────────────────────────────────────
  /**
   * Quantity invoiced per sales-order line, following the delivery lane
   * (SO → TI, or SO → packing list → challan → TI). Cancelled documents are ignored.
   */
  async invoicedBySoLine(db: Db, soLineIds: string[]): Promise<Record<string, string>> {
    const out: Record<string, Prisma.Decimal> = {};
    let frontier = new Map(soLineIds.map((id) => [id, id])); // lineId → root SO line
    for (let depth = 0; depth < 5 && frontier.size; depth++) {
      const kids = await db.docLine.findMany({
        where: { sourceLineId: { in: [...frontier.keys()] }, doc: { status: { not: 'CANCELLED' }, docType: { in: ['TI', 'PL', 'DC', 'TC'] } } },
        select: { id: true, qty: true, sourceLineId: true, doc: { select: { docType: true } } },
      });
      const next = new Map<string, string>();
      for (const k of kids) {
        const root = frontier.get(k.sourceLineId!)!;
        if (k.doc.docType === 'TI') out[root] = (out[root] ?? new Prisma.Decimal(0)).add(k.qty);
        else next.set(k.id, root);
      }
      frontier = next;
    }
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.toString()]));
  }

  /** Sales orders an invoice (or any document) was made from, following its line sources upwards. */
  async rootOrders(db: Db, doc: DocWithLines): Promise<string[]> {
    const found = new Set<string>();
    let ids = doc.lines.map((l) => l.sourceLineId).filter((x): x is string => !!x);
    for (let depth = 0; depth < 5 && ids.length; depth++) {
      const src = await db.docLine.findMany({ where: { id: { in: ids } }, select: { sourceLineId: true, docId: true, doc: { select: { docType: true } } } });
      ids = [];
      for (const s of src) {
        if (s.doc.docType === 'SO') found.add(s.docId);
        else if (s.sourceLineId) ids.push(s.sourceLineId);
      }
    }
    // documents without lines (or headers linked by hand): use the link table
    if (!found.size) {
      const links = await db.documentLink.findMany({ where: { childId: doc.id } });
      for (const l of links) if (l.parentType === 'SO') found.add(l.parentId);
    }
    return [...found];
  }

  private async checkProforma(tx: Tx, sourceLineIds: string[]) {
    if (!sourceLineIds.length) return;
    const src = await tx.docLine.findMany({ where: { id: { in: sourceLineIds } }, select: { docId: true, doc: { select: { docType: true } } } });
    const soIds = [...new Set(src.filter((s) => s.doc.docType === 'SO').map((s) => s.docId))];
    for (const soId of soIds) {
      const so = await tx.doc.findUnique({ where: { id: soId }, include: { lines: true } });
      if (!so) continue;
      const invoiced = await this.invoicedBySoLine(tx, so.lines.map((l) => l.id));
      assertProformaAllowed(so.docNo, so.lines.map((l) => ({ id: l.id, qty: l.qty.toString() })), invoiced);
    }
  }

  // ── receipts and advances ─────────────────────────────────────────────────
  private receiptCapacity(doc: DocWithLines) {
    return dec(doc.grandTotal).add(dec(doc.tdsAmount ?? 0));
  }

  private async onReceiptApproved(tx: Tx, ctx: Ctx, doc: DocWithLines) {
    const data = (doc.data as Record<string, unknown> | null) ?? {};
    const capacity = this.receiptCapacity(doc);
    await tx.doc.update({ where: { id: doc.id }, data: { adjustedTotal: 0, balanceDue: capacity.toFixed(2) } });
    if (data.isDeposit) return; // security deposit: a liability, settled by the rental module
    const parents = await tx.documentLink.findMany({ where: { childId: doc.id } });
    const ti = parents.find((p) => p.parentType === 'TI');
    if (ti) {
      await this.settle(tx, ctx, doc.id, [ti.parentId]);
      return;
    }
    const advTarget = parents.find((p) => ['PI', 'SO', 'QTN'].includes(p.parentType));
    if (advTarget || data.isAdvance) {
      if (advTarget) {
        await tx.docAllocation.create({
          data: { companyId: ctx.companyId, kind: 'ADVANCE', fromDocId: doc.id, fromType: 'RCPT', toDocId: advTarget.parentId, toType: advTarget.parentType, amount: capacity.toFixed(2), createdById: ctx.user.id },
        });
        // an advance received after the order was already invoiced is used at once
        const soIds = advTarget.parentType === 'SO' ? [advTarget.parentId] : await this.ordersOfProforma(tx, advTarget.parentId);
        await this.adjustOpenInvoicesOfOrders(tx, ctx, soIds);
      }
      return;
    }
    // plain receipt: settle the customer's open invoices in this company, oldest first
    const open = await tx.doc.findMany({
      where: { companyId: ctx.companyId, customerId: doc.customerId, docType: { in: RECEIVABLE }, status: { in: LIVE }, balanceDue: { gt: 0 } },
      orderBy: [{ docDate: 'asc' }, { docNo: 'asc' }], select: { id: true },
    });
    if (open.length) await this.settle(tx, ctx, doc.id, open.map((o) => o.id));
  }

  /** Receipt money against the given invoices (oldest first), or exactly as `explicit` says. */
  private async settle(tx: Tx, ctx: Ctx, receiptId: string, invoiceIds: string[], explicit?: { id: string; amount: string }[]) {
    await tx.$executeRaw`SELECT 1 FROM "Doc" WHERE id IN (${Prisma.join([receiptId, ...invoiceIds])}) FOR UPDATE`;
    const rcpt = await tx.doc.findUniqueOrThrow({ where: { id: receiptId } });
    const invoices = await tx.doc.findMany({ where: { id: { in: invoiceIds }, status: { in: LIVE }, customerId: rcpt.customerId, companyId: rcpt.companyId } });
    const plan = allocateReceipt(
      rcpt.balanceDue.toString(),
      invoices.map((i) => ({ id: i.id, balanceDue: i.balanceDue.toString(), date: iso(i.docDate) ?? undefined })),
      explicit,
    );
    for (const a of plan.allocations) await this.applyAllocation(tx, ctx, 'SETTLE', rcpt.id, a.id, a.amount);
    return plan;
  }

  private async applyAllocation(tx: Tx, ctx: Ctx, kind: 'SETTLE' | 'ADJUST', receiptId: string, invoiceId: string, amount: string) {
    const amt = dec(amount);
    const target = await tx.doc.findUniqueOrThrow({ where: { id: invoiceId }, select: { docType: true } });
    await tx.docAllocation.create({ data: { companyId: ctx.companyId, kind, fromDocId: receiptId, fromType: 'RCPT', toDocId: invoiceId, toType: target.docType, amount: amt.toFixed(2), createdById: ctx.user.id } });
    await tx.doc.update({ where: { id: receiptId }, data: { adjustedTotal: { increment: amt.toFixed(2) }, balanceDue: { decrement: amt.toFixed(2) } } });
    const inv = await tx.doc.update({ where: { id: invoiceId }, data: { adjustedTotal: { increment: amt.toFixed(2) }, balanceDue: { decrement: amt.toFixed(2) } } });
    if (dec(inv.balanceDue).lte(0) && inv.stage !== 'PAID') await tx.doc.update({ where: { id: invoiceId }, data: { stage: 'PAID' } });
  }

  private async ordersOfProforma(db: Db, piId: string): Promise<string[]> {
    const links = await db.documentLink.findMany({
      where: { OR: [{ childId: piId, parentType: 'SO' }, { parentId: piId, childType: 'SO' }] },
    });
    return [...new Set(links.map((l) => (l.parentId === piId ? l.childId : l.parentId)))];
  }

  /** Advance receipts (unadjusted, live) received against these orders or their proformas. */
  private async advancesFor(db: Db, soIds: string[]) {
    if (!soIds.length) return [];
    const pis = await db.documentLink.findMany({
      where: { OR: [{ parentId: { in: soIds }, childType: 'PI' }, { childId: { in: soIds }, parentType: 'PI' }, { childId: { in: soIds }, parentType: 'QTN' }] },
    });
    const targets = [...soIds, ...pis.map((l) => (soIds.includes(l.parentId) ? l.childId : l.parentId))];
    const allocs = await db.docAllocation.findMany({ where: { kind: 'ADVANCE', reversedAt: null, toDocId: { in: targets } }, select: { fromDocId: true } });
    if (!allocs.length) return [];
    return db.doc.findMany({ where: { id: { in: [...new Set(allocs.map((a) => a.fromDocId))] }, status: { in: LIVE }, balanceDue: { gt: 0 } }, orderBy: { docDate: 'asc' } });
  }

  /** On TI approval: use the order's advances, oldest first, up to the invoice total. */
  private async adjustAdvancesOn(tx: Tx, ctx: Ctx, ti: DocWithLines) {
    const soIds = await this.rootOrders(tx, ti);
    const advances = await this.advancesFor(tx, soIds);
    if (!advances.length) return;
    await tx.$executeRaw`SELECT 1 FROM "Doc" WHERE id IN (${Prisma.join([ti.id, ...advances.map((a) => a.id)])}) FOR UPDATE`;
    const fresh = await tx.doc.findUniqueOrThrow({ where: { id: ti.id } });
    const plan = adjustAdvances(fresh.balanceDue.toString(), advances.map((a) => ({ id: a.id, unadjusted: a.balanceDue.toString(), date: iso(a.docDate) ?? undefined })));
    for (const a of plan.allocations) await this.applyAllocation(tx, ctx, 'ADJUST', a.id, ti.id, a.amount);
  }

  private async adjustOpenInvoicesOfOrders(tx: Tx, ctx: Ctx, soIds: string[]) {
    if (!soIds.length) return;
    const soLines = await tx.docLine.findMany({ where: { docId: { in: soIds } }, select: { id: true } });
    let frontier = soLines.map((l) => l.id);
    const tiIds = new Set<string>();
    for (let depth = 0; depth < 5 && frontier.length; depth++) {
      const kids = await tx.docLine.findMany({ where: { sourceLineId: { in: frontier }, doc: { status: { not: 'CANCELLED' } } }, select: { id: true, docId: true, doc: { select: { docType: true, status: true } } } });
      frontier = [];
      for (const k of kids) {
        if (k.doc.docType === 'TI') { if (LIVE.includes(k.doc.status)) tiIds.add(k.docId); }
        else if (['PL', 'DC', 'TC'].includes(k.doc.docType)) frontier.push(k.id);
      }
    }
    for (const id of tiIds) {
      const ti = await tx.doc.findUniqueOrThrow({ where: { id }, include: { lines: true } });
      if (dec(ti.balanceDue).gt(0)) await this.adjustAdvancesOn(tx, ctx, ti);
    }
  }

  /** Undo allocations when a receipt or an invoice is cancelled. Rows are stamped, never deleted. */
  private async reverseAllocations(tx: Tx, ctx: Ctx, where: { fromDocId?: string; toDocId?: string }) {
    const rows = await tx.docAllocation.findMany({ where: { ...where, reversedAt: null } });
    for (const r of rows) {
      await tx.docAllocation.update({ where: { id: r.id }, data: { reversedAt: new Date() } });
      if (r.kind === 'ADVANCE') continue;
      await tx.doc.update({ where: { id: r.fromDocId }, data: { adjustedTotal: { decrement: r.amount }, balanceDue: { increment: r.amount } } });
      const inv = await tx.doc.update({ where: { id: r.toDocId }, data: { adjustedTotal: { decrement: r.amount }, balanceDue: { increment: r.amount } } });
      if (inv.stage === 'PAID' && dec(inv.balanceDue).gt(0)) await tx.doc.update({ where: { id: inv.id }, data: { stage: null } });
    }
    if (rows.length) {
      await this.audit.log({ actorId: ctx.user.id, module: 'finance', action: 'UNALLOCATE', entityType: 'DocAllocation', entityId: where.fromDocId ?? where.toDocId!, after: { reversed: rows.map((r) => ({ id: r.id, kind: r.kind, amount: r.amount.toString() })) } as Prisma.InputJsonValue });
    }
  }

  /** Allocate money left on a receipt ("on account") to invoices chosen by the user. */
  async allocate(ctx: Ctx, receiptId: string, allocations: { invoiceId: string; amount: string }[]) {
    return this.prisma.$transaction(async (tx) => {
      const rcpt = await this.engine.load(tx, ctx, receiptId, 'RCPT');
      this.engine.assertCan(ctx, 'RCPT', 'edit');
      if (!LIVE.includes(rcpt.status)) throw new BusinessError('Only an approved receipt can be allocated.');
      if (((rcpt.data as Record<string, unknown> | null) ?? {}).isDeposit) throw new BusinessError('A security deposit is not set against invoices here.');
      const plan = await this.settle(tx, ctx, rcpt.id, allocations.map((a) => a.invoiceId), allocations.map((a) => ({ id: a.invoiceId, amount: a.amount })));
      // an advance fully used up no longer counts as an advance
      await this.audit.log({ actorId: ctx.user.id, module: 'finance', action: 'ALLOCATE', entityType: 'Doc:RCPT', entityId: rcpt.id, after: plan as unknown as Prisma.InputJsonValue });
      return plan;
    });
  }

  async allocations(ctx: Ctx, docId: string) {
    const doc = await this.engine.load(this.prisma, ctx, docId);
    this.engine.assertCan(ctx, doc.docType, 'view');
    const rows = await this.prisma.docAllocation.findMany({
      where: { OR: [{ fromDocId: docId }, { toDocId: docId }] },
      include: { fromDoc: { select: { docNo: true, docType: true, docDate: true } }, toDoc: { select: { docNo: true, docType: true, docDate: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => ({ id: r.id, kind: r.kind, amount: r.amount.toString(), reversed: !!r.reversedAt, from: { id: r.fromDocId, ...r.fromDoc }, to: { id: r.toDocId, ...r.toDoc }, createdAt: r.createdAt }));
  }

  async openInvoices(ctx: Ctx, customerId: string) {
    this.engine.assertCan(ctx, 'TI', 'view');
    return this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, customerId, docType: { in: RECEIVABLE }, status: { in: LIVE }, balanceDue: { gt: 0 } },
      select: { id: true, docNo: true, docDate: true, grandTotal: true, adjustedTotal: true, balanceDue: true, dueDate: true },
      orderBy: { docDate: 'asc' },
    });
  }

  /** Credit position of a customer, for the order screen and the customer record. */
  async creditStatus(ctx: Ctx, customerId: string, orderValue = '0') {
    assertPerm(ctx, 'sales:view');
    const c = await this.prisma.customer.findUnique({ where: { id: customerId }, select: { id: true, companyName: true, creditLimit: true, creditDays: true } });
    if (!c) throw notFound('Customer');
    const overdue = await this.prisma.doc.aggregate({
      where: { customerId, docType: { in: RECEIVABLE }, status: { in: LIVE }, balanceDue: { gt: 0 }, dueDate: { lt: new Date(`${today()}T00:00:00Z`) } },
      _sum: { balanceDue: true }, _count: true,
    });
    return { customer: c, ...(await this.credit(this.prisma, customerId, orderValue)), overdue: overdue._sum.balanceDue?.toString() ?? '0', overdueCount: overdue._count };
  }

  // ── lost / stages / follow-ups ────────────────────────────────────────────
  async markLost(ctx: Ctx, type: string, id: string, body: { reason?: string; remarks?: string; competitor?: string; competitorPrice?: string }) {
    if (!['LEAD', 'ENQ', 'QTN', 'RQ', 'SQ'].includes(type)) throw new BusinessError('Only leads, enquiries and quotations can be marked lost.');
    const err = validateLost(body, LOST_CODES);
    if (err) throw new BusinessError(err);
    this.engine.assertCan(ctx, type, 'edit');
    await this.prisma.$transaction(async (tx) => {
      const doc = await this.engine.load(tx, ctx, id, type);
      if (doc.stage === 'LOST') throw new BusinessError('It is already marked lost.');
      if (doc.stage === 'WON' || doc.convertState !== 'NONE') throw new BusinessError('It has already been taken forward; cancel the next document first.');
      if (!['APPROVED', 'DRAFT'].includes(doc.status)) throw new BusinessError('Only a draft or an approved document can be marked lost.');
      await this.engine.setStage(tx, ctx, doc, 'LOST', {
        lostReason: body.reason, lostRemarks: body.remarks ?? null, competitor: body.competitor ?? null, competitorPrice: body.competitorPrice ?? null, lostOn: today(), lostById: ctx.user.id,
      });
      if (doc.status === 'APPROVED') await tx.doc.update({ where: { id }, data: { status: 'CLOSED' } });
    });
    return { id, stage: 'LOST' };
  }

  async moveLead(ctx: Ctx, id: string, stage: string) {
    this.engine.assertCan(ctx, 'LEAD', 'edit');
    return this.prisma.$transaction(async (tx) => {
      const doc = await this.engine.load(tx, ctx, id, 'LEAD');
      if (stage === 'LOST') throw new BusinessError('Use "Mark lost" so the reason is recorded.');
      const err = canMoveLead(doc.stage, stage);
      if (err) throw new BusinessError(err);
      await this.engine.setStage(tx, ctx, doc, stage);
      return { id, stage };
    });
  }

  async logFollowUp(ctx: Ctx, type: string, id: string, body: { note: string; nextFollowUp?: string; outcome?: string }) {
    if (!['LEAD', 'ENQ', 'QTN', 'RQ', 'SQ'].includes(type)) throw new BusinessError('Follow-ups are for leads, enquiries and quotations.');
    this.engine.assertCan(ctx, type, 'view');
    if (!body.note || body.note.trim().length < 3) throw new BusinessError('Write what was discussed.');
    if (body.nextFollowUp && !/^\d{4}-\d{2}-\d{2}$/.test(body.nextFollowUp)) throw new BusinessError('Next follow-up date is not valid.');
    if (body.nextFollowUp && body.nextFollowUp < today()) throw new BusinessError('Next follow-up cannot be in the past.');
    return this.prisma.$transaction(async (tx) => {
      const doc = await this.engine.load(tx, ctx, id, type);
      const data = (doc.data as Record<string, unknown> | null) ?? {};
      const log = Array.isArray(data.followUps) ? (data.followUps as unknown[]) : [];
      const entry = { on: new Date().toISOString(), byId: ctx.user.id, by: ctx.user.email, note: body.note.trim(), outcome: body.outcome ?? null, next: body.nextFollowUp ?? null };
      const next = { ...data, followUps: [...log, entry], nextFollowUp: body.nextFollowUp ?? null, lastFollowUp: today() };
      await tx.doc.update({ where: { id }, data: { data: next as Prisma.InputJsonValue } });
      if (type === 'LEAD' && (!doc.stage || doc.stage === 'NEW')) await this.engine.setStage(tx, ctx, { ...doc, data: next as Prisma.JsonValue }, 'CONTACTED');
      await this.audit.log({ actorId: ctx.user.id, module: 'crm', action: 'FOLLOW_UP', entityType: `Doc:${type}`, entityId: id, after: entry as Prisma.InputJsonValue });
      return entry;
    });
  }

  /** Everything to chase today: leads / enquiries with a due follow-up and quotations awaiting a reply. */
  async followUps(ctx: Ctx, opts: { mine?: boolean }) {
    assertPerm(ctx, 'crm:view');
    const t = today();
    const days = Number(await this.settings.get('crm.quoteFollowUpDays')) || 3;
    const open = await this.prisma.doc.findMany({
      where: {
        companyId: ctx.companyId, docType: { in: ['LEAD', 'ENQ', 'QTN', 'RQ', 'SQ'] }, status: { in: ['DRAFT', 'SUBMITTED', 'APPROVED'] },
        convertState: 'NONE', OR: [{ stage: null }, { stage: { notIn: ['LOST', 'WON', 'ENQUIRY', 'QUOTED'] } }],
      },
      select: { id: true, docType: true, docNo: true, docDate: true, partyName: true, subject: true, grandTotal: true, stage: true, status: true, data: true, createdById: true },
      orderBy: { docDate: 'asc' },
      take: 500,
    });
    const rows = open.map((d) => {
      const data = (d.data as Record<string, unknown> | null) ?? {};
      const isQuote = ['QTN', 'RQ', 'SQ'].includes(d.docType);
      const due = (data.nextFollowUp as string | undefined) ?? (isQuote && d.status === 'APPROVED' ? quoteFollowUpDate(iso(d.docDate)!, days, data.lastFollowUp as string | undefined) : null);
      return {
        id: d.id, docType: d.docType, docNo: d.docNo, docDate: iso(d.docDate), party: d.partyName ?? (data.companyName as string) ?? (data.contactName as string) ?? '',
        subject: d.subject ?? (data.requirement as string) ?? '', value: d.grandTotal.toString() !== '0' ? d.grandTotal.toString() : ((data.expectedValue as string) ?? null),
        stage: d.stage, due, overdue: !!due && due < t, phone: (data.phone as string) ?? null,
        assignedToId: (data.assignedToId as string) ?? d.createdById, lastNote: Array.isArray(data.followUps) ? ((data.followUps as { note: string }[]).at(-1)?.note ?? null) : null,
      };
    });
    return rows
      .filter((r) => isDue(r.due, t))
      .filter((r) => !opts.mine || r.assignedToId === ctx.user.id)
      .sort((a, b) => (a.due ?? '').localeCompare(b.due ?? ''));
  }

  async leadBoard(ctx: Ctx, opts: { mine?: boolean }) {
    this.engine.assertCan(ctx, 'LEAD', 'view');
    const leads = await this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, docType: 'LEAD', status: { not: 'CANCELLED' }, ...(opts.mine ? { OR: [{ createdById: ctx.user.id }, { data: { path: ['assignedToId'], equals: ctx.user.id } }] } : {}) },
      select: { id: true, docNo: true, docDate: true, partyName: true, stage: true, data: true, customerId: true },
      orderBy: { docDate: 'desc' },
      take: 1000,
    });
    return leads.map((l) => {
      const d = (l.data as Record<string, unknown> | null) ?? {};
      return {
        id: l.id, docNo: l.docNo, docDate: iso(l.docDate), stage: l.stage ?? 'NEW', name: l.partyName ?? (d.companyName as string) ?? (d.contactName as string),
        contact: d.contactName ?? null, phone: d.phone ?? null, city: d.city ?? null, source: d.source ?? null, requirement: d.requirement ?? null,
        expectedValue: d.expectedValue ?? null, nextFollowUp: d.nextFollowUp ?? null, customerId: l.customerId,
      };
    });
  }
}
