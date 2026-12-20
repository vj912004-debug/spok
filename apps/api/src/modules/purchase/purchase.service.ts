import { Injectable, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  allocateReceipt, dec, explodeBom, grnSplit, itc04Period, jobWorkStatus, mrpShortages, normaliseBillNo, rankQuotes,
  reorderSuggestions, threeWayMatch, type Supply,
} from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService, type DocInput, type DocWithLines } from '../../core/doc-engine.service.js';
import { SettingsService } from '../../core/settings.service.js';
import { StockService } from '../../core/stock.service.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { assertPerm, type Ctx } from '../../core/company-context.js';

type Tx = Prisma.TransactionClient;
type Db = Tx | PrismaService;
const LIVE = ['APPROVED', 'CLOSED'];
const OPEN_DOC = ['DRAFT', 'SUBMITTED', 'APPROVED'];
const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
const today = () => new Date().toISOString().slice(0, 10);
const lineData = (l: { data: Prisma.JsonValue | null }) => ((l.data as Record<string, unknown> | null) ?? {});

export type RfqQuote = { vendorId: string; lineId: string; rate: string; leadDays?: number | null; freight?: string | null };

/**
 * Phase 3 rules on the document engine: order BOM from the BOM master, MRP shortages → indent,
 * RFQ comparison → PO, GRN accept / reject (rejections to the rejection store), incoming QC,
 * duplicate-bill check and 3-way match on purchase bills, debit notes and payments against bills,
 * job work (ITC-04), stock balance and reorder.
 */
@Injectable()
export class PurchaseService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: DocEngineService,
    private readonly settings: SettingsService,
    private readonly stock: StockService,
    private readonly audit: AuditService,
  ) {}

  onModuleInit() {
    this.engine.register('OBOM', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'OBOM' || src.docType !== 'SO') return;
        const lines: NonNullable<DocInput['lines']> = [];
        let model = '';
        for (const l of input.lines ?? []) {
          const soLine = src.lines.find((x) => x.id === l.sourceLineId);
          if (!soLine?.itemId) continue;
          const exploded = await this.explode(tx, soLine.itemId, l.qty ?? soLine.qty.toString());
          if (!exploded) continue;
          model ||= exploded.productName;
          for (const c of exploded.lines) lines.push({ itemId: c.itemId, description: c.description, uom: c.uom, qty: c.qty, rate: c.unitCost, taxRatePct: 0 });
        }
        input.fields = { ...(input.fields ?? {}), modelName: input.fields?.modelName ?? (model || src.lines[0]?.description || 'Machine') };
        // with no BOM master the components are entered by engineering
        input.lines = lines;
      },
    });

    this.engine.register('IND', {
      mapConvert: async (tx, ctx, src, target, input) => {
        if (target !== 'IND' || src.docType !== 'OBOM') return;
        const plan = await this.shortagesFor(tx, ctx, src);
        if (!plan.length) throw new BusinessError('Every component of this order BOM is covered by free stock, open POs or open indents. Nothing to indent.');
        input.fields = { ...(input.fields ?? {}), kind: 'MRP' };
        input.lines = plan.map((p) => ({ itemId: p.itemId, description: p.description, uom: p.uom, qty: p.shortage, rate: p.rate, taxRatePct: 0, sourceLineId: p.sourceLineId, data: { requiredBy: input.fields?.requiredBy ?? null } }));
      },
      onSubmit: (_tx, _ctx, doc) => {
        if (!doc.lines.length) throw new BusinessError('Add at least one item to the indent.');
        if (doc.lines.some((l) => dec(l.qty).lte(0))) throw new BusinessError('Every indent line needs a quantity.');
      },
    });

    this.engine.register('PO', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'PO') return;
        const vendorId = (input.fields?.vendorId as string | undefined) ?? input.vendorId ?? undefined;
        if (input.fields) delete input.fields.vendorId;
        if (!vendorId) throw new BusinessError('Choose the vendor for this purchase order.');
        input.vendorId = vendorId;
        input.fields = { kind: 'NORMAL', ...(input.fields ?? {}) };
        const quotes = src.docType === 'RFQ' ? (((src.data as Record<string, unknown> | null)?.quotes as RfqQuote[] | undefined) ?? []) : [];
        for (const l of input.lines ?? []) {
          const q = quotes.find((x) => x.vendorId === vendorId && x.lineId === l.sourceLineId);
          if (q) { l.rate = q.rate; continue; }
          if (l.itemId && dec(l.rate ?? 0).lte(0)) l.rate = (await this.lastRate(tx, l.itemId, vendorId)) ?? undefined;
          if (l.itemId) {
            const item = await tx.product.findUnique({ where: { id: l.itemId }, select: { gstRate: true } });
            if (item) l.taxRatePct = item.gstRate.toString();
          }
        }
        if (quotes.length) {
          const quoted = new Set(quotes.filter((x) => x.vendorId === vendorId).map((x) => x.lineId));
          input.lines = (input.lines ?? []).filter((l) => quoted.has(l.sourceLineId ?? ''));
          if (!input.lines.length) throw new BusinessError('That vendor has not quoted for any line of this RFQ.');
        }
      },
      onSubmit: (_tx, _ctx, doc) => {
        if (!doc.vendorId) throw new BusinessError('Choose the vendor.');
        if (doc.lines.some((l) => dec(l.rate).lte(0))) throw new BusinessError('Every PO line needs a rate.');
      },
    });

    this.engine.register('GRN', {
      beforeSave: (_tx, _ctx, _type, input) => {
        for (const [i, l] of (input.lines ?? []).entries()) {
          const d = l.data ?? {};
          if (d.acceptedQty == null && d.rejectedQty == null) continue;
          try { grnSplit(l.qty ?? 0, d.acceptedQty as string | null, d.rejectedQty as string | null); }
          catch (e) { throw new BusinessError(`Line ${i + 1}: ${(e as Error).message}`); }
        }
      },
      onApproved: async (tx, ctx, doc) => {
        const rej = await this.rejectionStore(tx);
        for (const l of doc.lines) {
          const d = lineData(l);
          const rq = dec(String(d.rejectedQty ?? 0));
          if (!l.itemId || rq.lte(0)) continue;
          if (!rej) throw new BusinessError('Set up a store of type "Rejection" to receive rejected material.');
          await this.stock.move(tx, { companyId: ctx.companyId, itemId: l.itemId, warehouseId: rej, date: doc.docDate, qty: rq, rate: l.rate.toString(), docId: doc.id, docType: 'GRN', docNo: doc.docNo, batchNo: l.batchNo, serialNo: l.serialNo });
        }
      },
    });

    this.engine.register('IQC', {
      beforeSave: (_tx, _ctx, _type, input) => {
        for (const [i, l] of (input.lines ?? []).entries()) {
          const d = l.data ?? {};
          try { grnSplit(l.qty ?? 0, d.acceptedQty as string | null, d.rejectedQty as string | null); }
          catch (e) { throw new BusinessError(`Line ${i + 1}: ${(e as Error).message}`); }
          if (dec(String(d.rejectedQty ?? 0)).gt(0) && !String(d.reason ?? '').trim()) throw new BusinessError(`Line ${i + 1}: give the reason for rejection.`);
        }
      },
      /** Material that fails incoming QC moves from the receiving store to the rejection store. */
      onApproved: async (tx, ctx, doc) => {
        const rej = await this.rejectionStore(tx);
        for (const l of doc.lines) {
          const rq = dec(String(lineData(l).rejectedQty ?? 0));
          if (!l.itemId || rq.lte(0)) continue;
          const grnLine = l.sourceLineId ? await tx.docLine.findUnique({ where: { id: l.sourceLineId }, include: { doc: true } }) : null;
          const from = grnLine?.warehouseId ?? grnLine?.doc.warehouseId;
          if (!from || !rej) throw new BusinessError('Make the QC from a GRN, and set up a "Rejection" store, to move rejected material.');
          const base = { companyId: ctx.companyId, itemId: l.itemId, date: doc.docDate, docId: doc.id, docType: 'IQC', docNo: doc.docNo, batchNo: l.batchNo, serialNo: l.serialNo };
          const out = await this.stock.move(tx, { ...base, warehouseId: from, qty: rq.neg() });
          await this.stock.move(tx, { ...base, warehouseId: rej, qty: rq, rate: out?.rate.toString() });
        }
      },
    });

    this.engine.register('PB', {
      beforeSave: async (tx, _ctx, _type, input, existing) => {
        const refNo = (input.fields?.refNo as string | undefined) ?? existing?.refNo;
        const vendorId = input.vendorId ?? existing?.vendorId;
        if (!refNo || !vendorId) return;
        const others = await tx.doc.findMany({ where: { docType: 'PB', vendorId, status: { not: 'CANCELLED' }, ...(existing ? { id: { not: existing.id } } : {}) }, select: { docNo: true, refNo: true, companyId: true } });
        const dup = others.find((o) => normaliseBillNo(o.refNo) === normaliseBillNo(refNo));
        if (dup) throw new BusinessError(`Vendor bill ${refNo} is already passed as ${dup.docNo}. A bill cannot be booked twice.`);
      },
      onSubmit: async (tx, ctx, doc) => {
        const m = await this.match(tx, doc);
        await tx.doc.update({ where: { id: doc.id }, data: { data: { ...lineData(doc), match: m } as unknown as Prisma.InputJsonValue } });
        if (!m.ok) return [{ reason: `3-way match: ${m.summary}`, roles: ['ACCOUNTS_MANAGER', 'DIRECTOR'] }];
      },
      onCancelled: (tx, ctx, doc, was) => (was ? this.reverse(tx, ctx, { toDocId: doc.id }) : undefined),
    });

    this.engine.register('PDN', {
      onApproved: async (tx, ctx, doc) => {
        const parent = await tx.documentLink.findFirst({ where: { childId: doc.id, parentType: 'PB' } });
        if (!parent) return;
        const pb = await tx.doc.findUniqueOrThrow({ where: { id: parent.parentId } });
        const amt = Prisma.Decimal.min(pb.balanceDue, doc.grandTotal);
        if (amt.gt(0)) await this.apply(tx, ctx, 'DEBIT_NOTE', doc, pb.id, 'PB', amt.toFixed(2), false);
      },
      onCancelled: (tx, ctx, doc, was) => (was ? this.reverse(tx, ctx, { fromDocId: doc.id }) : undefined),
    });

    this.engine.register('PAY', {
      onApproved: async (tx, ctx, doc) => {
        const capacity = dec(doc.grandTotal).add(dec(doc.tdsAmount ?? 0));
        await tx.doc.update({ where: { id: doc.id }, data: { adjustedTotal: 0, balanceDue: capacity.toFixed(2) } });
        const parent = await tx.documentLink.findFirst({ where: { childId: doc.id, parentType: 'PB' } });
        const bills = parent
          ? [parent.parentId]
          : (await tx.doc.findMany({ where: { companyId: ctx.companyId, vendorId: doc.vendorId, docType: 'PB', status: { in: LIVE }, balanceDue: { gt: 0 } }, orderBy: [{ docDate: 'asc' }, { docNo: 'asc' }], select: { id: true } })).map((b) => b.id);
        await this.settlePayment(tx, ctx, doc.id, bills);
      },
      onCancelled: (tx, ctx, doc, was) => (was ? this.reverse(tx, ctx, { fromDocId: doc.id }) : undefined),
    });

    this.engine.register('JWC', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (target === 'JWC' && src.docType === 'JWC') {
          if (src.kind !== 'OUT') throw new BusinessError('Material is received back against a challan that sent it out.');
          input.fields = { ...(input.fields ?? {}), kind: 'IN' };
        } else if (target === 'JWC' && src.docType === 'PO') {
          input.fields = { ...(input.fields ?? {}), kind: 'OUT' };
        }
      },
      beforeSave: (_tx, _ctx, _type, input) => {
        if (input.fields?.kind === 'IN' && !(input.lines ?? []).every((l) => l.sourceLineId)) {
          throw new BusinessError('Receive job work back from its out-going challan (F9 → Receive back), so ITC-04 can match it.');
        }
      },
    });
  }

  // ── BOM / MRP ────────────────────────────────────────────────────────────
  /** The latest approved BOM of a product (else the latest draft), exploded for `qty` machines. */
  async explode(db: Db, productId: string, qty: string | number) {
    const boms = await db.bom.findMany({ where: { productId, status: { in: ['APPROVED', 'DRAFT'] } }, include: { components: true, product: { select: { name: true } } }, orderBy: [{ status: 'asc' }, { revision: 'desc' }] });
    const bom = boms.find((b) => b.status === 'APPROVED') ?? boms[0];
    if (!bom) return null;
    const items = await db.product.findMany({ where: { id: { in: bom.components.map((c) => c.componentProductId).filter((x): x is string => !!x) } }, select: { id: true, purchaseCost: true, uom: true } });
    const lines = explodeBom(bom.components.map((c) => {
      const it = items.find((i) => i.id === c.componentProductId);
      return { itemId: c.componentProductId, description: c.description, qty: c.quantity.toString(), uom: c.unit || it?.uom, wastagePct: c.wastagePct.toString(), unitCost: (dec(c.unitCost).gt(0) ? c.unitCost : it?.purchaseCost ?? 0).toString() };
    }), qty, bom.wastagePct.toString());
    return { bomNo: bom.bomNo, revision: bom.revision, status: bom.status, productName: bom.product.name, lines };
  }

  async explodeFor(ctx: Ctx, productId: string, qty: string) {
    assertPerm(ctx, 'engineering:view');
    const r = await this.explode(this.prisma, productId, qty);
    if (!r) throw notFound('BOM for this item');
    return r;
  }

  /** Free stock, open POs and open indents for a set of items in this company. */
  async supply(db: Db, ctx: Ctx, itemIds: string[]): Promise<Record<string, Supply>> {
    if (!itemIds.length) return {};
    const [bal, poLines, indLines] = await Promise.all([
      db.stockBalance.groupBy({ by: ['itemId'], where: { companyId: ctx.companyId, itemId: { in: itemIds }, warehouse: { kind: { notIn: ['REJECTION', 'SCRAP', 'JOBWORK'] } } }, _sum: { qty: true, reservedQty: true } }),
      db.docLine.findMany({ where: { itemId: { in: itemIds }, doc: { companyId: ctx.companyId, docType: 'PO', status: { in: ['SUBMITTED', 'APPROVED'] } } }, select: { id: true, itemId: true, qty: true } }),
      db.docLine.findMany({ where: { itemId: { in: itemIds }, doc: { companyId: ctx.companyId, docType: 'IND', status: { in: OPEN_DOC } } }, select: { id: true, itemId: true, qty: true } }),
    ]);
    // received against those PO lines / ordered against those indent lines
    const done = await db.docLine.groupBy({ by: ['sourceLineId'], where: { sourceLineId: { in: [...poLines, ...indLines].map((l) => l.id) }, doc: { status: { not: 'CANCELLED' } } }, _sum: { qty: true } });
    const doneBy = new Map(done.map((d) => [d.sourceLineId, d._sum.qty ?? new Prisma.Decimal(0)]));
    const out: Record<string, Supply> = {};
    for (const id of itemIds) out[id] = { onHand: '0', reserved: '0', onOrder: '0', indented: '0' };
    for (const b of bal) out[b.itemId] = { ...out[b.itemId]!, onHand: (b._sum.qty ?? 0).toString(), reserved: (b._sum.reservedQty ?? 0).toString() };
    const addOpen = (rows: typeof poLines, key: 'onOrder' | 'indented') => {
      for (const l of rows) {
        const open = Prisma.Decimal.max(0, l.qty.sub(doneBy.get(l.id) ?? 0));
        const s = out[l.itemId!]!;
        s[key] = dec(s[key] ?? 0).add(open.toString()).toFixed(3);
      }
    };
    addOpen(poLines, 'onOrder');
    addOpen(indLines, 'indented');
    return out;
  }

  async shortagesFor(db: Db, ctx: Ctx, obom: DocWithLines) {
    const req: Record<string, string> = {};
    const first: Record<string, (typeof obom.lines)[number]> = {};
    for (const l of obom.lines) {
      if (!l.itemId) continue;
      req[l.itemId] = dec(req[l.itemId] ?? 0).add(l.qty.toString()).toFixed(3);
      first[l.itemId] ??= l;
    }
    const supply = await this.supply(db, ctx, Object.keys(req));
    const items = await db.product.findMany({ where: { id: { in: Object.keys(req) } }, select: { id: true, name: true, productCode: true, purchaseCost: true, uom: true, leadTimeDays: true } });
    return mrpShortages(req, supply).map((s) => {
      const it = items.find((i) => i.id === s.itemId);
      const l = first[s.itemId]!;
      return { ...s, description: l.description, code: it?.productCode ?? null, uom: l.uom ?? it?.uom ?? 'NOS', rate: (it?.purchaseCost ?? 0).toString(), leadTimeDays: it?.leadTimeDays ?? null, sourceLineId: l.id };
    });
  }

  async shortages(ctx: Ctx, obomId: string) {
    this.engine.assertCan(ctx, 'OBOM', 'view');
    const doc = await this.engine.load(this.prisma, ctx, obomId, 'OBOM');
    return this.shortagesFor(this.prisma, ctx, doc);
  }

  async reorder(ctx: Ctx) {
    assertPerm(ctx, 'stores:view');
    const items = await this.prisma.product.findMany({ where: { isActive: true, reorderLevel: { gt: 0 } }, select: { id: true, productCode: true, name: true, uom: true, reorderLevel: true, reorderQty: true, maxStock: true, purchaseCost: true } });
    const supply = await this.supply(this.prisma, ctx, items.map((i) => i.id));
    const sug = reorderSuggestions(items.map((i) => ({ itemId: i.id, onHand: dec(supply[i.id]?.onHand ?? 0).sub(dec(supply[i.id]?.reserved ?? 0)).toFixed(3), onOrder: dec(supply[i.id]?.onOrder ?? 0).add(dec(supply[i.id]?.indented ?? 0)).toFixed(3), reorderLevel: i.reorderLevel.toString(), reorderQty: i.reorderQty.toString(), maxStock: i.maxStock.toString() })));
    return sug.map((s) => {
      const i = items.find((x) => x.id === s.itemId)!;
      return { ...s, code: i.productCode, name: i.name, uom: i.uom, reorderLevel: i.reorderLevel.toString(), rate: i.purchaseCost.toString(), ...supply[i.id] };
    });
  }

  async reorderIndent(ctx: Ctx, items: { itemId: string; qty: string }[]) {
    if (!items.length) throw new BusinessError('Choose at least one item.');
    const prods = await this.prisma.product.findMany({ where: { id: { in: items.map((i) => i.itemId) } }, select: { id: true, name: true, uom: true, purchaseCost: true } });
    return this.engine.create(ctx, 'IND', {
      fields: { kind: 'REORDER', department: 'Stores' },
      lines: items.map((i) => {
        const p = prods.find((x) => x.id === i.itemId);
        if (!p) throw new BusinessError('An item was not found.');
        return { itemId: p.id, description: p.name, uom: p.uom, qty: i.qty, rate: p.purchaseCost.toString(), taxRatePct: 0 };
      }),
    });
  }

  // ── vendors / RFQ ─────────────────────────────────────────────────────────
  async lastRate(db: Db, itemId: string, vendorId: string) {
    const l = await db.docLine.findFirst({ where: { itemId, doc: { docType: 'PO', vendorId, status: { in: LIVE } } }, orderBy: { doc: { docDate: 'desc' } }, select: { rate: true } });
    return l?.rate.toString() ?? null;
  }

  /** Vendors who supplied an item before, best first (last rate, then average lead time). */
  async vendorsForItem(ctx: Ctx, itemId: string) {
    assertPerm(ctx, 'purchase:view');
    const lines = await this.prisma.docLine.findMany({
      where: { itemId, doc: { docType: 'PO', status: { in: LIVE }, vendorId: { not: null } } },
      select: { id: true, rate: true, qty: true, doc: { select: { vendorId: true, docDate: true, docNo: true, vendor: { select: { companyName: true, vendorCode: true } } } } },
      orderBy: { doc: { docDate: 'desc' } }, take: 300,
    });
    const grn = await this.prisma.docLine.findMany({ where: { sourceLineId: { in: lines.map((l) => l.id) }, doc: { docType: 'GRN', status: { in: LIVE } } }, select: { sourceLineId: true, doc: { select: { docDate: true } } } });
    const byVendor = new Map<string, { name: string; code: string; last: (typeof lines)[number]; count: number; sum: Prisma.Decimal; leads: number[] }>();
    for (const l of lines) {
      const v = l.doc.vendorId!;
      const g = grn.find((x) => x.sourceLineId === l.id);
      const lead = g ? Math.round((g.doc.docDate.getTime() - l.doc.docDate.getTime()) / 86400000) : null;
      const e = byVendor.get(v) ?? { name: l.doc.vendor?.companyName ?? '', code: l.doc.vendor?.vendorCode ?? '', last: l, count: 0, sum: new Prisma.Decimal(0), leads: [] };
      e.count++; e.sum = e.sum.add(l.rate); if (lead !== null) e.leads.push(lead);
      byVendor.set(v, e);
    }
    const ranked = rankQuotes([...byVendor.entries()].map(([vendorId, e]) => ({ vendorId, rate: e.last.rate.toString(), leadDays: e.leads.length ? Math.round(e.leads.reduce((a, b) => a + b, 0) / e.leads.length) : null })));
    return ranked.map((r) => {
      const e = byVendor.get(r.vendorId)!;
      return { ...r, name: e.name, code: e.code, lastPo: e.last.doc.docNo, lastDate: iso(e.last.doc.docDate), orders: e.count, avgRate: e.sum.div(e.count).toFixed(2) };
    });
  }

  async setQuotes(ctx: Ctx, rfqId: string, quotes: RfqQuote[]) {
    this.engine.assertCan(ctx, 'RFQ', 'edit');
    return this.prisma.$transaction(async (tx) => {
      const rfq = await this.engine.load(tx, ctx, rfqId, 'RFQ');
      if (!['DRAFT', 'APPROVED'].includes(rfq.status)) throw new BusinessError('Quotes can be entered on a draft or approved RFQ.');
      const lineIds = new Set(rfq.lines.map((l) => l.id));
      const vendors = await tx.vendor.findMany({ where: { id: { in: [...new Set(quotes.map((q) => q.vendorId))] }, isActive: true }, select: { id: true } });
      for (const q of quotes) {
        if (!lineIds.has(q.lineId)) throw new BusinessError('A quote names a line that is not on this RFQ.');
        if (!vendors.some((v) => v.id === q.vendorId)) throw new BusinessError('A quote names a vendor that is not active.');
        if (dec(q.rate).lt(0)) throw new BusinessError('Rates cannot be negative.');
      }
      const clean = quotes.filter((q) => dec(q.rate).gt(0)).map((q) => ({ vendorId: q.vendorId, lineId: q.lineId, rate: dec(q.rate).toFixed(2), leadDays: q.leadDays ?? null, freight: q.freight ? dec(q.freight).toFixed(2) : null }));
      await tx.doc.update({ where: { id: rfq.id }, data: { data: { ...lineData(rfq), quotes: clean } as Prisma.InputJsonValue } });
      await this.audit.log({ actorId: ctx.user.id, module: 'purchase', action: 'RFQ_QUOTES', entityType: 'Doc:RFQ', entityId: rfq.id, after: { count: clean.length } });
      return this.comparison(ctx, rfqId, tx);
    });
  }

  async comparison(ctx: Ctx, rfqId: string, db: Db = this.prisma) {
    this.engine.assertCan(ctx, 'RFQ', 'view');
    const rfq = await this.engine.load(db, ctx, rfqId, 'RFQ');
    const quotes = ((lineData(rfq).quotes as RfqQuote[] | undefined) ?? []);
    const vendors = await db.vendor.findMany({ where: { id: { in: [...new Set(quotes.map((q) => q.vendorId))] } }, select: { id: true, companyName: true, vendorCode: true } });
    const lines = rfq.lines.map((l) => ({
      lineId: l.id, description: l.description, qty: l.qty.toString(), uom: l.uom,
      ranked: rankQuotes(quotes.filter((q) => q.lineId === l.id)),
    }));
    const totals = vendors.map((v) => {
      let total = dec(0), covered = 0;
      for (const l of rfq.lines) {
        const q = quotes.find((x) => x.vendorId === v.id && x.lineId === l.id);
        if (q) { covered++; total = total.add(dec(q.rate).add(dec(q.freight ?? 0)).mul(l.qty.toString())); }
      }
      return { vendorId: v.id, name: v.companyName, code: v.vendorCode, total: total.toFixed(2), linesQuoted: covered, firstChoice: lines.filter((l) => l.ranked[0]?.vendorId === v.id).length };
    }).sort((a, b) => b.linesQuoted - a.linesQuoted || dec(a.total).cmp(b.total));
    return { quotes, vendors, lines, totals, recommended: totals[0]?.vendorId ?? null };
  }

  // ── 3-way match ───────────────────────────────────────────────────────────
  async match(db: Db, pb: DocWithLines) {
    const tol = {
      qtyPct: await this.settings.get('match.qtyTolerancePct'),
      ratePct: await this.settings.get('match.rateTolerancePct'),
      amount: await this.settings.get('match.amountTolerance'),
    };
    const grnLines = await db.docLine.findMany({ where: { id: { in: pb.lines.map((l) => l.sourceLineId).filter((x): x is string => !!x) } }, include: { doc: { select: { docType: true, docNo: true, status: true } } } });
    const poLines = await db.docLine.findMany({ where: { id: { in: grnLines.map((g) => g.sourceLineId).filter((x): x is string => !!x) } }, include: { doc: { select: { docType: true, docNo: true } } } });
    const before = await db.docLine.groupBy({ by: ['sourceLineId'], where: { sourceLineId: { in: grnLines.map((g) => g.id) }, docId: { not: pb.id }, doc: { docType: 'PB', status: { not: 'CANCELLED' } } }, _sum: { qty: true } });
    const result = threeWayMatch(pb.lines.map((l) => {
      const g = grnLines.find((x) => x.id === l.sourceLineId && x.doc.docType === 'GRN');
      const p = g ? poLines.find((x) => x.id === g.sourceLineId && x.doc.docType === 'PO') : undefined;
      const acc = g ? (lineData(g).acceptedQty != null && lineData(g).acceptedQty !== '' ? String(lineData(g).acceptedQty) : g.qty.toString()) : null;
      return {
        lineId: l.id, description: l.description, billQty: l.qty.toString(), billRate: l.rate.toString(),
        poQty: p?.qty.toString() ?? null, poRate: p?.rate.toString() ?? null, grnAccepted: g && g.doc.status !== 'CANCELLED' ? acc : null,
        billedBefore: before.find((b) => b.sourceLineId === g?.id)?._sum.qty?.toString() ?? '0',
      };
    }), tol);
    return { ...result, tolerance: tol, checkedAt: new Date().toISOString(), refs: { grn: [...new Set(grnLines.map((g) => g.doc.docNo))], po: [...new Set(poLines.map((p) => p.doc.docNo))] } };
  }

  async matchFor(ctx: Ctx, pbId: string) {
    this.engine.assertCan(ctx, 'PB', 'view');
    return this.match(this.prisma, await this.engine.load(this.prisma, ctx, pbId, 'PB'));
  }

  // ── payables ─────────────────────────────────────────────────────────────
  private async apply(tx: Tx, ctx: Ctx, kind: 'SETTLE' | 'DEBIT_NOTE', from: { id: string; docType: string }, toId: string, toType: string, amount: string, fromHasBalance = true) {
    await tx.docAllocation.create({ data: { companyId: ctx.companyId, kind, fromDocId: from.id, fromType: from.docType, toDocId: toId, toType, amount, createdById: ctx.user.id } });
    if (fromHasBalance) await tx.doc.update({ where: { id: from.id }, data: { adjustedTotal: { increment: amount }, balanceDue: { decrement: amount } } });
    const to = await tx.doc.update({ where: { id: toId }, data: { adjustedTotal: { increment: amount }, balanceDue: { decrement: amount } } });
    if (dec(to.balanceDue).lte(0) && to.stage !== 'PAID') await tx.doc.update({ where: { id: toId }, data: { stage: 'PAID' } });
  }

  private async settlePayment(tx: Tx, ctx: Ctx, payId: string, billIds: string[], explicit?: { id: string; amount: string }[]) {
    if (!billIds.length) return null;
    await tx.$executeRaw`SELECT 1 FROM "Doc" WHERE id IN (${Prisma.join([payId, ...billIds])}) FOR UPDATE`;
    const pay = await tx.doc.findUniqueOrThrow({ where: { id: payId } });
    const bills = await tx.doc.findMany({ where: { id: { in: billIds }, status: { in: LIVE }, vendorId: pay.vendorId, companyId: pay.companyId } });
    const plan = allocateReceipt(pay.balanceDue.toString(), bills.map((b) => ({ id: b.id, balanceDue: b.balanceDue.toString(), date: iso(b.docDate) ?? undefined })), explicit);
    for (const a of plan.allocations) await this.apply(tx, ctx, 'SETTLE', pay, a.id, 'PB', a.amount);
    return plan;
  }

  async allocatePayment(ctx: Ctx, payId: string, allocations: { invoiceId: string; amount: string }[]) {
    return this.prisma.$transaction(async (tx) => {
      const pay = await this.engine.load(tx, ctx, payId, 'PAY');
      this.engine.assertCan(ctx, 'PAY', 'edit');
      if (!LIVE.includes(pay.status)) throw new BusinessError('Only an approved payment can be allocated.');
      return this.settlePayment(tx, ctx, pay.id, allocations.map((a) => a.invoiceId), allocations.map((a) => ({ id: a.invoiceId, amount: a.amount })));
    });
  }

  async openBills(ctx: Ctx, vendorId: string) {
    this.engine.assertCan(ctx, 'PB', 'view');
    return this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, vendorId, docType: 'PB', status: { in: LIVE }, balanceDue: { gt: 0 } },
      select: { id: true, docNo: true, docDate: true, refNo: true, grandTotal: true, adjustedTotal: true, balanceDue: true, dueDate: true }, orderBy: { docDate: 'asc' },
    });
  }

  private async reverse(tx: Tx, ctx: Ctx, where: { fromDocId?: string; toDocId?: string }) {
    const rows = await tx.docAllocation.findMany({ where: { ...where, reversedAt: null } });
    for (const r of rows) {
      await tx.docAllocation.update({ where: { id: r.id }, data: { reversedAt: new Date() } });
      if (r.kind === 'SETTLE') await tx.doc.update({ where: { id: r.fromDocId }, data: { adjustedTotal: { decrement: r.amount }, balanceDue: { increment: r.amount } } });
      const to = await tx.doc.update({ where: { id: r.toDocId }, data: { adjustedTotal: { decrement: r.amount }, balanceDue: { increment: r.amount } } });
      if (to.stage === 'PAID' && dec(to.balanceDue).gt(0)) await tx.doc.update({ where: { id: to.id }, data: { stage: null } });
    }
    if (rows.length) await this.audit.log({ actorId: ctx.user.id, module: 'bills', action: 'UNALLOCATE', entityType: 'DocAllocation', entityId: where.fromDocId ?? where.toDocId!, after: { reversed: rows.length } });
  }

  // ── stores ───────────────────────────────────────────────────────────────
  private async rejectionStore(db: Db) {
    const w = await db.warehouse.findFirst({ where: { kind: 'REJECTION', isActive: true }, orderBy: { createdAt: 'asc' }, select: { id: true } });
    return w?.id ?? null;
  }

  async stockBalance(ctx: Ctx, q: { warehouseId?: string; q?: string; below?: boolean; nonZero?: boolean }) {
    assertPerm(ctx, 'stores:view');
    const rows = await this.prisma.stockBalance.findMany({
      where: {
        companyId: ctx.companyId,
        ...(q.warehouseId ? { warehouseId: q.warehouseId } : {}),
        ...(q.nonZero !== false ? { OR: [{ qty: { not: 0 } }, { reservedQty: { not: 0 } }] } : {}),
        ...(q.q ? { item: { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { productCode: { contains: q.q, mode: 'insensitive' } }] } } : {}),
      },
      include: { item: { select: { id: true, productCode: true, name: true, uom: true, reorderLevel: true, productType: true } }, warehouse: { select: { id: true, code: true, name: true, kind: true } } },
      orderBy: [{ item: { name: 'asc' } }],
      take: 2000,
    });
    const out = rows.map((r) => ({
      itemId: r.itemId, code: r.item.productCode, name: r.item.name, uom: r.item.uom, type: r.item.productType,
      warehouseId: r.warehouseId, warehouse: r.warehouse.name, warehouseCode: r.warehouse.code, warehouseKind: r.warehouse.kind,
      qty: r.qty.toString(), reserved: r.reservedQty.toString(), free: Prisma.Decimal.max(0, r.qty.sub(r.reservedQty)).toString(),
      value: r.value.toString(), avgRate: r.qty.gt(0) ? r.value.div(r.qty).toFixed(2) : '0.00', reorderLevel: r.item.reorderLevel.toString(),
      below: r.item.reorderLevel.gt(0) && r.qty.lte(r.item.reorderLevel) && !['REJECTION', 'SCRAP', 'JOBWORK'].includes(r.warehouse.kind),
    }));
    const filtered = q.below ? out.filter((r) => r.below) : out;
    const totalValue = filtered.reduce((s, r) => s.add(r.value), dec(0)).toFixed(2);
    return { rows: filtered, totalValue };
  }

  async stockLedger(ctx: Ctx, itemId: string, warehouseId?: string) {
    assertPerm(ctx, 'stores:view');
    const moves = await this.prisma.stockMove.findMany({
      where: { companyId: ctx.companyId, itemId, ...(warehouseId ? { warehouseId } : {}) },
      include: { warehouse: { select: { name: true } } }, orderBy: [{ moveDate: 'asc' }, { createdAt: 'asc' }], take: 1000,
    });
    return moves.map((m) => ({ id: m.id, date: iso(m.moveDate), docType: m.docType, docNo: m.docNo, docId: m.docId, warehouse: m.warehouse.name, qtyIn: m.qtyIn.toString(), qtyOut: m.qtyOut.toString(), rate: m.rate.toString(), value: m.value.toString(), balance: m.balanceQty.toString(), batchNo: m.batchNo, serialNo: m.serialNo }));
  }

  /** ITC-04: goods sent to job workers and received back, with the 1-year (inputs) / 3-year (capital goods) status. */
  async itc04(ctx: Ctx, fy: string, period: string) {
    assertPerm(ctx, 'stores:view');
    const { from, to } = itc04Period(fy, period);
    const outs = await this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, docType: 'JWC', kind: 'OUT', status: { in: LIVE }, docDate: { lte: new Date(`${to}T00:00:00Z`) } },
      include: { lines: { include: { item: { select: { productCode: true, name: true, hsnCode: true, productType: true } } } }, vendor: { select: { companyName: true, gstin: true, state: true } } },
      orderBy: { docDate: 'asc' },
    });
    const ins = await this.prisma.docLine.findMany({
      where: { sourceLineId: { in: outs.flatMap((o) => o.lines.map((l) => l.id)) }, doc: { docType: 'JWC', status: { in: LIVE } } },
      include: { doc: { select: { docNo: true, docDate: true } } },
    });
    const rows = outs.flatMap((o) => o.lines.map((l) => {
      const back = ins.filter((i) => i.sourceLineId === l.id);
      const backTill = back.filter((b) => b.doc.docDate <= new Date(`${to}T00:00:00Z`));
      const returned = backTill.reduce((s, b) => s.add(b.qty), new Prisma.Decimal(0));
      const st = jobWorkStatus(iso(o.docDate)!, l.qty.toString(), returned.toString(), to < today() ? to : today(), l.item?.productType === 'CAPITAL');
      const inPeriod = backTill.filter((b) => iso(b.doc.docDate)! >= from);
      return {
        challanNo: o.docNo, challanDate: iso(o.docDate), jobWorker: o.vendor?.companyName ?? '', jobWorkerGstin: o.vendor?.gstin ?? null, jobWorkerState: o.vendor?.state ?? null,
        item: l.item?.name ?? l.description, code: l.item?.productCode ?? null, hsn: l.hsn ?? l.item?.hsnCode ?? null, uom: l.uom, qtySent: l.qty.toString(), value: l.taxable.gt(0) ? l.taxable.toString() : l.qty.mul(l.rate).toFixed(2),
        sentInPeriod: iso(o.docDate)! >= from, receivedInPeriod: inPeriod.map((b) => ({ docNo: b.doc.docNo, date: iso(b.doc.docDate), qty: b.qty.toString() })),
        returnedTotal: returned.toString(), ...st,
      };
    })).filter((r) => r.sentInPeriod || r.receivedInPeriod.length || r.state !== 'RETURNED');
    return { fy, period, from, to, rows, deemedSupply: rows.filter((r) => r.state === 'DEEMED_SUPPLY').length, dueSoon: rows.filter((r) => r.state === 'DUE_SOON').length };
  }
}
