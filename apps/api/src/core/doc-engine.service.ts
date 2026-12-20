import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma, type Doc, type DocLine } from '@prisma/client';
import {
  CONVERTIBLE_STATUSES, DOC_FORMS, DOC_TYPES, canConvert, computeTotals, conversionState, conversionsFor, dec,
  docForm, docHref, fyCode, laneOf, lanesFor, lineBalances, MAIN_LANE, money2, nextStatus, stateCodeOf, validateCancelReason, validateConversion,
  validateDocFields, type DocAction, type DocFormDef,
} from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NumberingService } from './numbering.service.js';
import { DocumentsService } from './documents.service.js';
import { StockService } from './stock.service.js';
import { NotifyService } from './notify.service.js';
import { BusinessError, notFound } from './business-error.js';
import { permModule } from './doc-registry.js';
import type { Ctx } from './company-context.js';

export type Tx = Prisma.TransactionClient;
export type DocWithLines = Doc & { lines: DocLine[] };

export type LineInput = {
  id?: string;
  itemId?: string | null;
  description?: string;
  hsn?: string | null;
  uom?: string | null;
  qty?: string | number;
  rate?: string | number;
  discountPct?: string | number;
  taxRatePct?: string | number;
  sourceLineId?: string | null;
  machineId?: string | null;
  warehouseId?: string | null;
  batchNo?: string | null;
  serialNo?: string | null;
  data?: Record<string, unknown> | null;
};

export type DocInput = {
  docDate?: string;
  customerId?: string | null;
  vendorId?: string | null;
  /** header values keyed by form field key (Doc columns and data fields together) */
  fields?: Record<string, unknown>;
  lines?: LineInput[];
};

export type ApprovalNeed = { reason: string; roles: string[]; amount?: string };

/** Hooks a module registers to add rules and postings to its document types. */
export type DocHooks = {
  /** Adjust the input before it is saved (defaults, look-ups). */
  beforeSave?: (tx: Tx, ctx: Ctx, type: string, input: DocInput, existing: DocWithLines | null) => Promise<void> | void;
  /** Checks on submit. Throw BusinessError to refuse; return needs to send it for approval. */
  onSubmit?: (tx: Tx, ctx: Ctx, doc: DocWithLines) => Promise<ApprovalNeed[] | void> | ApprovalNeed[] | void;
  /** Postings once the document is approved (stock, ledger, machine timeline, follow-on documents). */
  onApproved?: (tx: Tx, ctx: Ctx, doc: DocWithLines) => Promise<void> | void;
  /** Reversal when cancelled. `wasApproved` tells whether postings exist. */
  onCancelled?: (tx: Tx, ctx: Ctx, doc: DocWithLines, wasApproved: boolean) => Promise<void> | void;
  onClosed?: (tx: Tx, ctx: Ctx, doc: DocWithLines) => Promise<void> | void;
  /** Extra values for a document converted from `source` (e.g. lines per machine). */
  mapConvert?: (tx: Tx, ctx: Ctx, source: DocWithLines, target: string, input: DocInput) => Promise<void> | void;
  /** Runs after a converted document is created. */
  afterConvert?: (tx: Tx, ctx: Ctx, source: DocWithLines, target: DocWithLines) => Promise<void> | void;
};

const HEADER_COPY = ['customerId', 'vendorId', 'siteId', 'machineId', 'refNo', 'refDate', 'subject', 'terms'] as const;
const COL_FIELDS = new Set(['refNo', 'refDate', 'dueDate', 'validUntil', 'subject', 'terms', 'notes', 'machineId', 'warehouseId', 'toWarehouseId', 'siteId', 'kind', 'reverseCharge']);
const DATE_COLS = new Set(['refDate', 'dueDate', 'validUntil']);

const isoDay = (s: string) => new Date(`${s}T00:00:00Z`);
const asIso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);

/**
 * One engine for every transaction document: save draft (numbered on first
 * save), GST totals, submit → approval → approved, close, cancel with
 * reversal, revise, and "Convert to…" with line balances and links.
 * Modules plug their rules in through hooks.
 */
@Injectable()
export class DocEngineService {
  private readonly hooks = new Map<string, DocHooks[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly numbering: NumberingService,
    private readonly links: DocumentsService,
    private readonly stock: StockService,
    private readonly notify: NotifyService,
  ) {}

  register(types: string | string[], hooks: DocHooks) {
    for (const t of Array.isArray(types) ? types : [types]) {
      if (!DOC_TYPES[t]) throw new Error(`Cannot register hooks for unknown type ${t}`);
      this.hooks.set(t, [...(this.hooks.get(t) ?? []), hooks]);
    }
  }

  private hooksFor(type: string) {
    return this.hooks.get(type) ?? [];
  }

  // ── permissions ─────────────────────────────────────────────────────────
  can(ctx: Ctx, type: string, action: 'view' | 'create' | 'edit' | 'approve' | 'delete' | 'print' | 'export') {
    return ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes(`${permModule(type)}:${action}`);
  }
  assertCan(ctx: Ctx, type: string, action: Parameters<DocEngineService['can']>[2]) {
    if (!this.can(ctx, type, action)) {
      throw new ForbiddenException(`You do not have ${action} rights on ${DOC_TYPES[type]?.label ?? type}.`);
    }
  }

  // ── reading ─────────────────────────────────────────────────────────────
  async load(tx: Tx | PrismaService, ctx: Ctx, id: string, type?: string): Promise<DocWithLines> {
    const doc = await tx.doc.findFirst({ where: { id, companyId: ctx.companyId }, include: { lines: { orderBy: { lineNo: 'asc' } } } });
    if (!doc || (type && doc.docType !== type)) throw notFound(type ? DOC_TYPES[type]?.label ?? 'Document' : 'Document');
    return doc;
  }

  async get(ctx: Ctx, type: string, id: string) {
    this.assertCan(ctx, type, 'view');
    const doc = await this.prisma.doc.findFirst({
      where: { id, companyId: ctx.companyId, docType: type },
      include: {
        lines: { orderBy: { lineNo: 'asc' }, include: { item: { select: { productCode: true, name: true } }, machine: { select: { serialNumber: true, name: true } } } },
        customer: { select: { id: true, customerCode: true, companyName: true, gstin: true, creditLimit: true, creditDays: true } },
        vendor: { select: { id: true, vendorCode: true, companyName: true, gstin: true } },
        site: true,
        machine: { select: { id: true, serialNumber: true, equipmentCode: true, name: true, status: true, warrantyEnd: true } },
      },
    });
    if (!doc) throw notFound(DOC_TYPES[type]?.label ?? 'Document');
    const [chain, approvals, byLane] = await Promise.all([
      this.links.chain(type, id),
      this.prisma.approvalDecision.findMany({ where: { documentType: type, documentId: id }, orderBy: { createdAt: 'desc' } }),
      this.balancesByLane(this.prisma, doc),
    ]);
    const mainHasLines = conversionsFor(type).some((c) => laneOf(type, c.to) === MAIN_LANE && DOC_FORMS[c.to]?.lines);
    const balances = mainHasLines ? byLane[MAIN_LANE] ?? [] : [];
    const laneOpen = (to: string) => {
      const lane = laneOf(type, to);
      if (lane === MAIN_LANE) return doc.convertState !== 'FULL';
      return !byLane[lane]?.length || byLane[lane]!.some((b) => dec(b.remaining).gt(0));
    };
    return {
      ...doc,
      docNoFull: doc.revision ? `${doc.docNo}-R${doc.revision}` : doc.docNo,
      fields: this.fieldsOf(doc),
      chain,
      approvals,
      balances,
      balancesByLane: byLane,
      lanes: Object.fromEntries(conversionsFor(type).map((c) => [c.to, laneOf(type, c.to)])),
      actions: this.actionsFor(ctx, doc),
      conversions: CONVERTIBLE_STATUSES.includes(doc.status) && doc.stage !== 'LOST' && this.can(ctx, type, 'view')
        ? conversionsFor(type).filter((c) => DOC_FORMS[c.to] && this.can(ctx, c.to, 'create') && laneOpen(c.to))
        : [],
    };
  }

  /** Header values keyed by form field, for the edit form. */
  fieldsOf(doc: Doc): Record<string, unknown> {
    const form = DOC_FORMS[doc.docType];
    const data = (doc.data as Record<string, unknown> | null) ?? {};
    const out: Record<string, unknown> = { ...data };
    for (const f of form?.fields ?? []) {
      if (!f.col) continue;
      const v = (doc as unknown as Record<string, unknown>)[f.col];
      out[f.key] = v instanceof Date ? asIso(v) : v;
    }
    return out;
  }

  actionsFor(ctx: Ctx, doc: Doc): string[] {
    const t = doc.docType;
    const out: string[] = [];
    if (doc.status === 'DRAFT' && this.can(ctx, t, 'edit')) out.push('edit', 'submit');
    if (doc.status === 'SUBMITTED' && this.can(ctx, t, 'approve')) out.push('approve', 'reject');
    if (doc.status === 'APPROVED' && this.can(ctx, t, 'edit')) out.push('close');
    if (doc.status === 'CLOSED' && this.can(ctx, t, 'edit')) out.push('reopen');
    if (['DRAFT', 'SUBMITTED', 'APPROVED'].includes(doc.status) && this.can(ctx, t, 'delete')) out.push('cancel');
    if (t === 'QTN' && ['APPROVED', 'CLOSED'].includes(doc.status) && doc.stage !== 'REVISED' && this.can(ctx, t, 'create')) out.push('revise');
    if (this.can(ctx, t, 'create')) out.push('duplicate');
    return out;
  }

  async list(ctx: Ctx, type: string, q: {
    status?: string; stage?: string; kind?: string; customerId?: string; vendorId?: string; machineId?: string;
    from?: string; to?: string; search?: string; page?: number; pageSize?: number; sort?: string; latestOnly?: boolean;
  }) {
    this.assertCan(ctx, type, 'view');
    const where: Prisma.DocWhereInput = { companyId: ctx.companyId, docType: type };
    if (q.status) where.status = { in: q.status.split(',') };
    if (q.stage) where.stage = { in: q.stage.split(',') };
    if (q.kind) where.kind = q.kind;
    if (q.customerId) where.customerId = q.customerId;
    if (q.vendorId) where.vendorId = q.vendorId;
    if (q.machineId) where.OR = [{ machineId: q.machineId }, { lines: { some: { machineId: q.machineId } } }];
    if (q.from || q.to) where.docDate = { ...(q.from ? { gte: isoDay(q.from) } : {}), ...(q.to ? { lte: isoDay(q.to) } : {}) };
    const and: Prisma.DocWhereInput[] = [];
    if (q.search) {
      const ci = { contains: q.search, mode: 'insensitive' as const };
      and.push({ OR: [{ docNo: ci }, { partyName: ci }, { refNo: ci }, { subject: ci }, { machine: { serialNumber: ci } }] });
    }
    // NULL-safe: a plain NOT { stage: 'REVISED' } would also hide every document without a stage
    if (q.latestOnly !== false) and.push({ OR: [{ stage: null }, { stage: { not: 'REVISED' } }] });
    if (and.length) where.AND = and;
    const page = Math.max(1, Number(q.page) || 1);
    const pageSize = Math.min(200, Math.max(1, Number(q.pageSize) || 50));
    const [field, dir] = (q.sort ?? 'docDate:desc').split(':');
    const sortable = new Set(['docDate', 'docNo', 'grandTotal', 'balanceDue', 'partyName', 'status', 'createdAt', 'dueDate']);
    const orderBy: Prisma.DocOrderByWithRelationInput[] = [
      { [sortable.has(field!) ? field! : 'docDate']: dir === 'asc' ? 'asc' : 'desc' },
      { docNo: 'desc' },
    ];
    const [total, items] = await this.prisma.$transaction([
      this.prisma.doc.count({ where }),
      this.prisma.doc.findMany({
        where, orderBy, skip: (page - 1) * pageSize, take: pageSize,
        select: {
          id: true, docType: true, docNo: true, revision: true, docDate: true, status: true, stage: true, kind: true, convertState: true,
          partyName: true, refNo: true, subject: true, dueDate: true, grandTotal: true, balanceDue: true, isAiDrafted: true, data: true,
          machine: { select: { serialNumber: true } },
        },
      }),
    ]);
    return { items, meta: { total, page, pageSize, pageCount: Math.ceil(total / pageSize) } };
  }

  /** Remaining quantity on each line (for convert). */
  async balances(tx: Tx | PrismaService, doc: DocWithLines, target?: string) {
    return (await this.balancesByLane(tx, doc))[target ? laneOf(doc.docType, target) : MAIN_LANE] ?? [];
  }

  /** Remaining quantity per lane (MAIN plus side lanes such as a proforma or job card). */
  async balancesByLane(tx: Tx | PrismaService, doc: DocWithLines): Promise<Record<string, ReturnType<typeof lineBalances>>> {
    if (!doc.lines.length) return {};
    const children = await tx.docLine.findMany({
      where: { sourceLineId: { in: doc.lines.map((l) => l.id) } },
      select: { sourceLineId: true, qty: true, doc: { select: { status: true, docType: true } } },
    });
    const src = doc.lines.map((l) => ({ id: l.id, qty: l.qty.toString() }));
    const kids = children.map((c) => ({ sourceLineId: c.sourceLineId, qty: c.qty.toString(), docStatus: c.doc.status, docType: c.doc.docType }));
    const out: Record<string, ReturnType<typeof lineBalances>> = {};
    for (const lane of new Set([MAIN_LANE, ...lanesFor(doc.docType)])) out[lane] = lineBalances(src, kids, { from: doc.docType, lane });
    return out;
  }

  // ── saving ──────────────────────────────────────────────────────────────
  async create(ctx: Ctx, type: string, input: DocInput, opts: { tx?: Tx; parent?: DocWithLines; isAiDrafted?: boolean; skipPermission?: boolean } = {}) {
    if (!opts.skipPermission) this.assertCan(ctx, type, 'create');
    const run = async (tx: Tx) => {
      for (const h of this.hooksFor(type)) await h.beforeSave?.(tx, ctx, type, input, null);
      const date = input.docDate ? isoDay(input.docDate) : isoDay(new Date().toISOString().slice(0, 10));
      const docNo = await this.numbering.next(tx, ctx.companyId, type, date);
      const values = await this.buildValues(tx, ctx, type, input, null);
      const doc = await tx.doc.create({
        data: {
          ...values.header,
          companyId: ctx.companyId, docType: type, docNo, docDate: date, fyCode: fyCode(date),
          isAiDrafted: opts.isAiDrafted ?? false, createdById: ctx.user.id, updatedById: ctx.user.id,
          lines: { create: values.lines },
        },
        include: { lines: { orderBy: { lineNo: 'asc' } } },
      });
      if (opts.parent) {
        await this.links.link(tx, { type: opts.parent.docType, id: opts.parent.id, no: opts.parent.docNo }, { type, id: doc.id, no: docNo }, { companyId: ctx.companyId, userId: ctx.user.id });
      }
      await this.audit.log({
        actorId: ctx.user.id, module: permModule(type), action: opts.isAiDrafted ? 'AI_DRAFT' : 'CREATE', entityType: `Doc:${type}`, entityId: doc.id,
        after: { docNo, grandTotal: doc.grandTotal.toString(), lines: doc.lines.length, from: opts.parent ? `${opts.parent.docType} ${opts.parent.docNo}` : undefined } as Prisma.InputJsonValue,
      });
      return doc;
    };
    return opts.tx ? run(opts.tx) : this.prisma.$transaction(run, { timeout: 20000 });
  }

  async update(ctx: Ctx, type: string, id: string, input: DocInput) {
    this.assertCan(ctx, type, 'edit');
    return this.prisma.$transaction(async (tx) => {
      const before = await this.load(tx, ctx, id, type);
      if (before.status !== 'DRAFT') throw new BusinessError('Only a draft can be edited. Cancel it, or revise it, to change it.');
      for (const h of this.hooksFor(type)) await h.beforeSave?.(tx, ctx, type, input, before);
      const date = input.docDate ? isoDay(input.docDate) : before.docDate;
      if (fyCode(date) !== before.fyCode) throw new BusinessError(`The date must stay in financial year ${before.fyCode}, which gave this document its number.`);
      const values = await this.buildValues(tx, ctx, type, input, before);
      await tx.docLine.deleteMany({ where: { docId: id } });
      const doc = await tx.doc.update({
        where: { id },
        data: { ...values.header, docDate: date, updatedById: ctx.user.id, lines: { create: values.lines } },
        include: { lines: { orderBy: { lineNo: 'asc' } } },
      });
      await this.audit.log({
        actorId: ctx.user.id, module: permModule(type), action: 'UPDATE', entityType: `Doc:${type}`, entityId: id,
        before: { grandTotal: before.grandTotal.toString(), lines: before.lines.length, fields: this.fieldsOf(before) } as Prisma.InputJsonValue,
        after: { grandTotal: doc.grandTotal.toString(), lines: doc.lines.length, fields: this.fieldsOf(doc) } as Prisma.InputJsonValue,
      });
      return doc;
    }, { timeout: 20000 });
  }

  /** Header columns, data JSON, party snapshot, lines with GST and totals. */
  private async buildValues(tx: Tx, ctx: Ctx, type: string, input: DocInput, existing: DocWithLines | null) {
    const form = docForm(type);
    const fields = { ...(existing ? this.fieldsOf(existing) : {}), ...(input.fields ?? {}) };
    const errors = validateDocFields(type, fields);
    const header: Record<string, unknown> = {};
    const data: Record<string, unknown> = { ...((existing?.data as Record<string, unknown>) ?? {}) };
    for (const f of form.fields) {
      const v = fields[f.key];
      if (f.col) {
        if (DATE_COLS.has(f.col)) header[f.col] = v ? isoDay(String(v)) : null;
        else if (f.col === 'reverseCharge') header[f.col] = v === true || v === 'true';
        else header[f.col] = v === '' || v === undefined ? null : v;
      } else if (v !== undefined) data[f.key] = v === '' ? null : v;
    }
    // non-form keys a module put in fields (e.g. billedUpTo) stay in data
    for (const [k, v] of Object.entries(input.fields ?? {})) {
      if (!form.fields.some((f) => f.key === k) && !COL_FIELDS.has(k)) data[k] = v;
    }

    // party
    const customerId = input.customerId !== undefined ? input.customerId : existing?.customerId ?? null;
    const vendorId = input.vendorId !== undefined ? input.vendorId : existing?.vendorId ?? null;
    let partyStateCode: string | null = null;
    if (form.party === 'customer') {
      if (!customerId && type !== 'LEAD') errors.customerId = 'Choose a customer.';
      if (customerId) {
        const c = await tx.customer.findUnique({ where: { id: customerId } });
        if (!c || !c.isActive) errors.customerId = 'That customer is not active.';
        else {
          header.customerId = c.id;
          header.partyName = c.companyName;
          header.partyGstin = c.gstin;
          header.billingAddress = [c.billingAddress, c.billingCity, c.billingState, c.billingPincode].filter(Boolean).join(', ');
          header.shippingAddress = [c.shippingAddress ?? c.billingAddress, c.shippingCity ?? c.billingCity, c.shippingState ?? c.billingState].filter(Boolean).join(', ');
          partyStateCode = stateCodeOf(c.shippingState ?? c.billingState) ?? (c.gstin ? c.gstin.slice(0, 2) : null);
        }
      } else {
        header.customerId = null;
        header.partyName = (fields.companyName as string) || (fields.contactName as string) || null;
      }
    } else if (form.party === 'vendor') {
      if (!vendorId) errors.vendorId = 'Choose a vendor.';
      else {
        const v = await tx.vendor.findUnique({ where: { id: vendorId } });
        if (!v || !v.isActive) errors.vendorId = 'That vendor is not active.';
        else {
          header.vendorId = v.id;
          header.partyName = v.companyName;
          header.partyGstin = v.gstin;
          header.billingAddress = [v.address, v.city, v.state, v.pincode].filter(Boolean).join(', ');
          partyStateCode = stateCodeOf(v.state) ?? (v.gstin ? v.gstin.slice(0, 2) : null);
        }
      }
    }
    if (header.siteId) {
      const site = await tx.customerSite.findUnique({ where: { id: String(header.siteId) } });
      if (!site || site.customerId !== header.customerId) errors.siteId = 'That site belongs to another customer.';
      else {
        header.shippingAddress = [site.name, site.address, site.city, site.state, site.pincode].filter(Boolean).join(', ');
        partyStateCode = stateCodeOf(site.state) ?? partyStateCode;
      }
    }
    if (Object.keys(errors).length) throw new BusinessError('Please correct the highlighted fields.', errors);

    // lines + tax
    const rawLines = input.lines ?? (existing ? existing.lines.map((l) => ({ ...l, qty: l.qty.toString(), rate: l.rate.toString(), discountPct: l.discountPct.toString(), taxRatePct: l.taxRatePct.toString(), data: l.data as Record<string, unknown> | null })) : []);
    if (!form.lines && rawLines.length) throw new BusinessError(`${DOC_TYPES[type]!.label} has no item lines.`);
    const itemIds = [...new Set(rawLines.map((l) => l.itemId).filter((x): x is string => !!x))];
    const items = itemIds.length ? await tx.product.findMany({ where: { id: { in: itemIds } } }) : [];
    const lineErrors: Record<string, string> = {};
    const prepared = rawLines.map((l, i) => {
      const item = l.itemId ? items.find((it) => it.id === l.itemId) : undefined;
      if (l.itemId && !item) lineErrors[`lines.${i}.itemId`] = `Line ${i + 1}: item not found.`;
      const description = (l.description ?? '').trim() || item?.name || '';
      if (!description) lineErrors[`lines.${i}.description`] = `Line ${i + 1}: enter an item or a description.`;
      const qty = dec(l.qty ?? 0);
      if (qty.lt(0)) lineErrors[`lines.${i}.qty`] = `Line ${i + 1}: quantity cannot be negative.`;
      const rate = dec(l.rate ?? (item ? (form.party === 'vendor' ? item.purchaseCost : item.sellingPrice).toString() : 0));
      if (rate.lt(0)) lineErrors[`lines.${i}.rate`] = `Line ${i + 1}: rate cannot be negative.`;
      const disc = dec(l.discountPct ?? 0);
      if (disc.lt(0) || disc.gt(100)) lineErrors[`lines.${i}.discountPct`] = `Line ${i + 1}: discount must be 0–100%.`;
      const taxRate = form.tax ? dec(l.taxRatePct ?? item?.gstRate.toString() ?? 18) : dec(0);
      return { l, item, description, qty, rate, disc, taxRate };
    });
    if (Object.keys(lineErrors).length) throw new BusinessError(Object.values(lineErrors)[0]!, lineErrors);

    const company = ctx.company;
    const pos = partyStateCode ?? company.stateCode;
    const totals = computeTotals(
      prepared.map((p) => ({ qty: p.qty, rate: p.rate, discountPct: p.disc, taxRatePct: p.taxRate })),
      { supplierStateCode: company.stateCode, placeOfSupply: pos, reverseCharge: header.reverseCharge === true, roundToRupee: form.tax },
    );
    const lines = prepared.map((p, i) => {
      const t = totals.lines[i]!;
      return {
        lineNo: i + 1,
        itemId: p.item?.id ?? null,
        description: p.description,
        hsn: p.l.hsn ?? p.item?.hsnCode ?? null,
        uom: p.l.uom ?? p.item?.uom ?? null,
        qty: p.qty.toFixed(3),
        rate: money2(p.rate),
        discountPct: p.disc.toFixed(2),
        taxRatePct: p.taxRate.toFixed(2),
        taxable: t.taxable, cgst: t.cgst, sgst: t.sgst, igst: t.igst, total: t.total,
        sourceLineId: p.l.sourceLineId ?? null,
        machineId: p.l.machineId ?? (p.l.data?.machineId as string | undefined) ?? null,
        warehouseId: p.l.warehouseId ?? null,
        batchNo: p.l.batchNo ?? null,
        serialNo: p.l.serialNo ?? null,
        data: (p.l.data ?? undefined) as Prisma.InputJsonValue | undefined,
      };
    });
    // money-only documents (receipts, payments, deposits) carry their amount in data
    const amountOnly = !form.lines && data.amount != null ? money2(String(data.amount)) : null;
    const grand = amountOnly ?? totals.grandTotal;
    Object.assign(header, {
      placeOfSupply: pos,
      isInterState: totals.isInterState,
      subtotal: amountOnly ?? totals.subtotal,
      discountTotal: totals.discountTotal,
      taxableTotal: amountOnly ?? totals.taxableTotal,
      cgstTotal: totals.cgstTotal, sgstTotal: totals.sgstTotal, igstTotal: totals.igstTotal,
      taxTotal: totals.taxTotal, roundOff: totals.roundOff, grandTotal: grand,
      balanceDue: dec(grand).sub(dec(existing?.adjustedTotal ?? 0)).toFixed(2),
      tdsAmount: data.tdsAmount != null && data.tdsAmount !== '' ? money2(String(data.tdsAmount)) : '0',
      data: data as Prisma.InputJsonValue,
    });
    return { header: header as Omit<Prisma.DocUncheckedCreateInput, 'companyId' | 'docType' | 'docNo' | 'docDate' | 'fyCode'>, lines };
  }

  // ── status actions ──────────────────────────────────────────────────────
  async act(ctx: Ctx, type: string, id: string, action: DocAction | 'revise', body: { reason?: string; comment?: string } = {}) {
    const perm = action === 'approve' || action === 'reject' ? 'approve' : action === 'cancel' ? 'delete' : action === 'revise' ? 'create' : 'edit';
    this.assertCan(ctx, type, perm);
    if (action === 'revise') return this.revise(ctx, type, id);
    return this.prisma.$transaction(async (tx) => {
      const doc = await this.load(tx, ctx, id, type);
      await tx.$executeRaw`SELECT 1 FROM "Doc" WHERE id = ${id} FOR UPDATE`;
      const was = doc.status;
      let needs: ApprovalNeed[] = [];
      const extra: Prisma.DocUncheckedUpdateInput = {};

      if (action === 'submit') {
        if (DOC_FORMS[type]!.lines && !doc.lines.length && !['IND', 'RFQ'].includes(type) && DOC_FORMS[type]!.tax) {
          throw new BusinessError('Add at least one line before submitting.');
        }
        for (const h of this.hooksFor(type)) needs = needs.concat((await h.onSubmit?.(tx, ctx, doc)) ?? []);
        needs = needs.concat(await this.ruleNeeds(tx, doc));
        extra.submittedAt = new Date();
        extra.submittedById = ctx.user.id;
      }
      if (action === 'approve') {
        const pending = await tx.approvalDecision.findMany({ where: { documentType: type, documentId: id, decision: 'PENDING' } });
        const roles = new Set(pending.flatMap((p) => (p.reason?.match(/\[roles:([^\]]*)\]/)?.[1] ?? '').split(',').filter(Boolean)));
        const elevated = ['SUPER_ADMIN', 'DIRECTOR'].includes(ctx.user.roleCode);
        if (!elevated && roles.size && !roles.has(ctx.user.roleCode)) {
          throw new ForbiddenException(`This needs approval by ${[...roles].join(' or ')}.`);
        }
        if (!elevated && doc.submittedById === ctx.user.id) throw new ForbiddenException('You cannot approve a document you submitted.');
        await tx.approvalDecision.updateMany({ where: { documentType: type, documentId: id, decision: 'PENDING' }, data: { decision: 'APPROVED', decidedById: ctx.user.id, decidedAt: new Date() } });
      }
      if (action === 'reject') {
        const why = (body.comment ?? body.reason ?? '').trim();
        if (why.length < 3) throw new BusinessError('Say why you are rejecting it.');
        await tx.approvalDecision.updateMany({ where: { documentType: type, documentId: id, decision: 'PENDING' }, data: { decision: 'REJECTED', decidedById: ctx.user.id, decidedAt: new Date(), reason: why } });
      }
      if (action === 'cancel') {
        const err = validateCancelReason(body.reason);
        if (err) throw new BusinessError(err);
        const children = await tx.documentLink.findMany({ where: { parentType: type, parentId: id } });
        if (children.length) {
          const live = await tx.doc.count({ where: { id: { in: children.map((c) => c.childId) }, status: { not: 'CANCELLED' } } });
          if (live) throw new BusinessError(`Cancel the ${live} document(s) made from this one first.`);
        }
        Object.assign(extra, { cancelReason: body.reason, cancelledAt: new Date(), cancelledById: ctx.user.id });
      }

      let to = nextStatus(was, action, needs.length > 0);
      const updated = await tx.doc.update({
        where: { id },
        data: { ...extra, status: to, updatedById: ctx.user.id, ...(to === 'APPROVED' ? { approvedAt: new Date(), approvedById: ctx.user.id } : {}) },
        include: { lines: { orderBy: { lineNo: 'asc' } } },
      });

      if (to === 'SUBMITTED') {
        for (const n of needs) {
          await tx.approvalDecision.create({
            data: { documentType: type, documentId: id, documentNo: doc.docNo, requestedById: ctx.user.id, decision: 'PENDING', amount: n.amount ?? doc.grandTotal, reason: `${n.reason} [roles:${n.roles.join(',')}]` },
          });
        }
        await this.notify.toRoles(tx, [...new Set(needs.flatMap((n) => n.roles))], {
          title: `Approval needed: ${DOC_TYPES[type]!.label} ${doc.docNo}`,
          body: needs.map((n) => n.reason).join(' · '),
          href: docHref(type, id), module: permModule(type), entityType: `Doc:${type}`, entityId: id, category: 'APPROVAL', priority: 'HIGH',
        }, ctx.companyId);
      }
      if (to === 'APPROVED') {
        await this.postStock(tx, ctx, updated);
        for (const h of this.hooksFor(type)) await h.onApproved?.(tx, ctx, updated);
        if (doc.submittedById && doc.submittedById !== ctx.user.id && action === 'approve') {
          await this.notify.toUsers(tx, [doc.submittedById], { title: `${DOC_TYPES[type]!.label} ${doc.docNo} approved`, body: `Approved by ${ctx.user.email}`, href: docHref(type, id), category: 'APPROVAL' });
        }
      }
      if (action === 'reject' && doc.submittedById) {
        await this.notify.toUsers(tx, [doc.submittedById], { title: `${DOC_TYPES[type]!.label} ${doc.docNo} rejected`, body: body.comment ?? '', href: docHref(type, id), category: 'APPROVAL', priority: 'HIGH' });
      }
      if (to === 'CANCELLED') {
        if (was === 'APPROVED') await this.stock.reverseDoc(tx, id);
        for (const h of this.hooksFor(type)) await h.onCancelled?.(tx, ctx, updated, was === 'APPROVED');
        await this.refreshParents(tx, type, id);
      }
      if (to === 'CLOSED') for (const h of this.hooksFor(type)) await h.onClosed?.(tx, ctx, updated);

      await this.audit.log({
        actorId: ctx.user.id, module: permModule(type), action: action.toUpperCase(), entityType: `Doc:${type}`, entityId: id,
        before: { status: was } as Prisma.InputJsonValue,
        after: { status: to, reason: body.reason ?? body.comment, approvals: needs.map((n) => n.reason) } as Prisma.InputJsonValue,
      });
      to = updated.status as typeof to;
      return { id, status: to, approvalsNeeded: needs.map((n) => n.reason) };
    }, { timeout: 30000 });
  }

  /** Approval rules configured in Settings → Approvals for this document type. */
  private async ruleNeeds(tx: Tx, doc: DocWithLines): Promise<ApprovalNeed[]> {
    const rules = await tx.approvalRule.findMany({ where: { documentType: doc.docType, enabled: true } });
    const metrics: Record<string, string> = {
      grandTotal: doc.grandTotal.toString(),
      maxDiscountPct: doc.lines.reduce((m, l) => (dec(l.discountPct).gt(m) ? l.discountPct.toString() : m), '0'),
    };
    const out: ApprovalNeed[] = [];
    for (const r of rules) {
      const v = metrics[r.field ?? 'grandTotal'];
      if (v === undefined) continue;
      const t = r.threshold.toString();
      const op = (r.operator ?? 'GTE').toUpperCase();
      const hit = op === 'GT' ? dec(v).gt(t) : op === 'LTE' ? dec(v).lte(t) : op === 'LT' ? dec(v).lt(t) : op === 'EQ' ? dec(v).eq(t) : dec(v).gte(t);
      if (hit) out.push({ reason: `${r.name} (${r.field ?? 'grandTotal'} ${v} over ${r.threshold.toString()})`, roles: (r.approverRoleCodes as string[]) ?? ['DIRECTOR'] });
    }
    return out;
  }

  /** Generic stock posting for types whose form says they move stock. */
  private async postStock(tx: Tx, ctx: Ctx, doc: DocWithLines) {
    const form: DocFormDef = DOC_FORMS[doc.docType]!;
    let sign = form.stock ?? 0;
    if (doc.docType === 'JWC' && doc.kind === 'IN') sign = 1;
    if (!sign) return;
    for (const l of doc.lines) {
      if (!l.itemId) continue;
      const item = await tx.product.findUnique({ where: { id: l.itemId }, select: { productType: true } });
      if (item?.productType === 'SERVICE') continue;
      const wh = l.warehouseId ?? doc.warehouseId;
      if (!wh) throw new BusinessError(`Line ${l.lineNo}: choose the store for this movement.`);
      const data = (l.data as Record<string, unknown> | null) ?? {};
      const q = doc.docType === 'GRN' && data.acceptedQty != null && data.acceptedQty !== '' ? dec(String(data.acceptedQty)) : dec(l.qty);
      await this.stock.move(tx, {
        companyId: ctx.companyId, itemId: l.itemId, warehouseId: wh, date: doc.docDate, qty: sign > 0 ? q : q.neg(),
        rate: sign > 0 ? l.rate.toString() : undefined, docId: doc.id, docType: doc.docType, docNo: doc.docNo, batchNo: l.batchNo, serialNo: l.serialNo,
      });
    }
  }

  // ── revise / duplicate / convert ────────────────────────────────────────
  async revise(ctx: Ctx, type: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const src = await this.load(tx, ctx, id, type);
      if (!['APPROVED', 'CLOSED'].includes(src.status) || src.stage === 'REVISED') throw new BusinessError('Only an approved, current version can be revised.');
      const rootId = src.revisionOfId ?? src.id;
      const latest = await tx.doc.aggregate({ where: { companyId: ctx.companyId, docType: type, docNo: src.docNo }, _max: { revision: true } });
      const rev = (latest._max.revision ?? 0) + 1;
      const copy = await tx.doc.create({
        data: {
          ...this.copyable(src), companyId: ctx.companyId, docType: type, docNo: src.docNo, revision: rev, revisionOfId: rootId,
          docDate: isoDay(new Date().toISOString().slice(0, 10)), fyCode: src.fyCode, status: 'DRAFT', createdById: ctx.user.id, updatedById: ctx.user.id,
          lines: { create: src.lines.map((l) => this.copyLine(l)) },
        },
      });
      await tx.doc.update({ where: { id: src.id }, data: { stage: 'REVISED', status: 'CLOSED' } });
      await this.links.link(tx, { type, id: src.id, no: src.docNo }, { type, id: copy.id, no: `${src.docNo}-R${rev}` }, { companyId: ctx.companyId, userId: ctx.user.id });
      await this.audit.log({ actorId: ctx.user.id, module: permModule(type), action: 'REVISE', entityType: `Doc:${type}`, entityId: copy.id, after: { from: src.id, revision: rev } });
      return { id: copy.id, revision: rev };
    });
  }

  async duplicate(ctx: Ctx, type: string, id: string) {
    this.assertCan(ctx, type, 'create');
    const src = await this.load(this.prisma, ctx, id, type);
    return this.create(ctx, type, {
      customerId: src.customerId, vendorId: src.vendorId, fields: this.fieldsOf(src),
      lines: src.lines.map((l) => ({ ...this.copyLine(l), sourceLineId: null, data: l.data as Record<string, unknown> | null })),
    });
  }

  async convert(ctx: Ctx, type: string, id: string, target: string, body: { lines?: { lineId: string; qty: string | number }[]; fields?: Record<string, unknown>; docDate?: string }, txIn?: Tx) {
    this.assertCan(ctx, type, 'view');
    this.assertCan(ctx, target, 'create');
    if (!canConvert(type, target)) throw new BusinessError(`A ${DOC_TYPES[type]?.label} cannot be converted into a ${DOC_TYPES[target]?.label}.`);
    const run = async (tx: Tx) => {
      const src = await this.load(tx, ctx, id, type);
      if (!CONVERTIBLE_STATUSES.includes(src.status)) throw new BusinessError(`Approve the ${DOC_TYPES[type]!.label} before converting it.`);
      const tForm = docForm(target);
      const srcFields = this.fieldsOf(src);
      const fields: Record<string, unknown> = {};
      for (const f of tForm.fields) if (srcFields[f.key] !== undefined && f.key !== 'kind') fields[f.key] = srcFields[f.key];
      for (const k of HEADER_COPY) if ((src as Record<string, unknown>)[k] != null && tForm.fields.some((f) => f.col === k)) fields[k] = (src as Record<string, unknown>)[k] instanceof Date ? asIso((src as unknown as Record<string, Date>)[k]) : (src as Record<string, unknown>)[k];
      Object.assign(fields, body.fields ?? {});
      const input: DocInput = {
        docDate: body.docDate,
        customerId: tForm.party === 'customer' ? src.customerId : undefined,
        vendorId: tForm.party === 'vendor' ? src.vendorId : undefined,
        fields,
        lines: [],
      };
      if (tForm.lines && src.lines.length) {
        const bal = await this.balances(tx, src, target);
        const asked = body.lines?.length
          ? body.lines
          : bal.filter((b) => dec(b.remaining).gt(0)).map((b) => ({ lineId: b.lineId, qty: b.remaining }));
        const err = validateConversion(bal, asked);
        if (err) throw new BusinessError(err);
        input.lines = asked.map((a) => {
          const l = src.lines.find((x) => x.id === a.lineId)!;
          return { ...this.copyLine(l), qty: String(a.qty), sourceLineId: l.id, data: l.data as Record<string, unknown> | null, ...(tForm.tax ? {} : { taxRatePct: 0 }) };
        });
      }
      // untaxed source (indent, RFQ, BOM, challan…) → taxed target: GST rate from the item master
      if (tForm.tax && !DOC_FORMS[type]!.tax && input.lines?.length) {
        const items = await tx.product.findMany({ where: { id: { in: input.lines.map((l) => l.itemId).filter((x): x is string => !!x) } }, select: { id: true, gstRate: true } });
        for (const l of input.lines) { const it = items.find((i) => i.id === l.itemId); if (it) l.taxRatePct = it.gstRate.toString(); }
      }
      for (const h of this.hooksFor(target)) await h.mapConvert?.(tx, ctx, src, target, input);
      for (const h of this.hooksFor(type)) await h.mapConvert?.(tx, ctx, src, target, input);
      const created = await this.create(ctx, target, input, { tx, parent: src, skipPermission: true });
      if (src.lines.length && tForm.lines) {
        const state = conversionState(await this.balances(tx, src));
        await tx.doc.update({ where: { id: src.id }, data: { convertState: state } });
      }
      for (const h of this.hooksFor(target)) await h.afterConvert?.(tx, ctx, src, created);
      return created;
    };
    return txIn ? run(txIn) : this.prisma.$transaction(run, { timeout: 30000 });
  }

  /** After a child is cancelled, its parents' conversion state goes back. */
  private async refreshParents(tx: Tx, type: string, id: string) {
    const parents = await tx.documentLink.findMany({ where: { childType: type, childId: id } });
    for (const p of parents) {
      const parent = await tx.doc.findUnique({ where: { id: p.parentId }, include: { lines: true } });
      if (!parent || !parent.lines.length) continue;
      await tx.doc.update({ where: { id: parent.id }, data: { convertState: conversionState(await this.balances(tx, parent)) } });
    }
  }

  private copyable(d: Doc) {
    const { id: _i, docNo: _n, revision: _r, revisionOfId: _ro, status: _s, stage: _st, convertState: _c, createdAt: _ca, updatedAt: _ua,
      submittedAt: _sa, submittedById: _sb, approvedAt: _aa, approvedById: _ab, cancelReason: _cr, cancelledAt: _cat, cancelledById: _cb,
      irn: _irn, irnAckNo: _an, irnAckDate: _ad, signedQr: _q, ewbNo: _e, ewbValidUpto: _ev, companyId: _co, docType: _dt, docDate: _dd, fyCode: _fy,
      createdById: _cbi, updatedById: _ubi, data, ...rest } = d;
    return { ...rest, data: (data ?? undefined) as Prisma.InputJsonValue | undefined };
  }

  private copyLine(l: DocLine) {
    return {
      lineNo: l.lineNo, itemId: l.itemId, description: l.description, hsn: l.hsn, uom: l.uom, qty: l.qty.toString(), rate: l.rate.toString(),
      discountPct: l.discountPct.toString(), taxRatePct: l.taxRatePct.toString(), taxable: l.taxable.toString(), cgst: l.cgst.toString(),
      sgst: l.sgst.toString(), igst: l.igst.toString(), total: l.total.toString(), machineId: l.machineId, warehouseId: l.warehouseId,
      batchNo: l.batchNo, serialNo: l.serialNo, data: (l.data ?? undefined) as Prisma.InputJsonValue | undefined,
    };
  }

  /** Change stage / data of a document from a module (e.g. mark LOST, ON_RENT). Audited. */
  async setStage(tx: Tx, ctx: Ctx, doc: Doc, stage: string | null, dataPatch?: Record<string, unknown>) {
    const data = { ...((doc.data as Record<string, unknown>) ?? {}), ...(dataPatch ?? {}) };
    await tx.doc.update({ where: { id: doc.id }, data: { stage, data: data as Prisma.InputJsonValue } });
    await this.audit.log({ actorId: ctx.user.id, module: permModule(doc.docType), action: 'STAGE', entityType: `Doc:${doc.docType}`, entityId: doc.id, before: { stage: doc.stage }, after: { stage, ...(dataPatch ?? {}) } as Prisma.InputJsonValue });
  }
}
