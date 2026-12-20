import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  amcBillingPlan, amcRenewal, amcVisitPlan, coverApprovalReason, coverageOn, dec, formatDate, oilVerdict, rangesOverlap, todayIst,
  type AmcCover, type Coverage,
} from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService, type DocWithLines } from '../../core/doc-engine.service.js';
import { MachineTimelineService } from '../../core/machine-timeline.service.js';
import { NotifyService } from '../../core/notify.service.js';
import { SettingsService } from '../../core/settings.service.js';
import { StockService } from '../../core/stock.service.js';
import { BusinessError, notFound } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';

type Tx = Prisma.TransactionClient;
type Db = Tx | PrismaService;
const LIVE = ['APPROVED', 'CLOSED'];
const OPEN = ['SUBMITTED', 'APPROVED'];
const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
const dataOf = (d: { data: Prisma.JsonValue | null }) => ((d.data as Record<string, unknown> | null) ?? {});
const str = (v: unknown) => (v == null || v === '' ? null : String(v));
/** SAC: maintenance and repair services of other machinery */
const AMC_SAC = '998719';

/**
 * Phase 6 field service on the document engine:
 * service ticket with warranty / AMC cover worked out and the engineer told; visit report (spares
 * from the van move stock, machine timeline); oil test report with a verdict against the configured
 * limits; service invoice that goes for approval when the machine is under warranty or AMC; AMC
 * contracts with visit and billing plans, scheduled visits, instalment invoices and renewal notices.
 */
@Injectable()
export class ServiceService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('Service');
  private timer: NodeJS.Timeout | null = null;
  private lastRunDay: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: DocEngineService,
    private readonly settings: SettingsService,
    private readonly stock: StockService,
    private readonly timeline: MachineTimelineService,
    private readonly notify: NotifyService,
    private readonly audit: AuditService,
  ) {}

  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  onModuleInit() {
    if ((process.env.SERVICE_REMINDER_JOB ?? 'on') !== 'off' && process.env.NODE_ENV !== 'test') {
      this.timer = setInterval(() => void this.tick(), 30 * 60 * 1000);
      this.timer.unref?.();
    }

    this.engine.register('ST', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'ST' || src.docType !== 'AMC') return;
        const plan = (dataOf(src).visitPlan as string[] | undefined) ?? [];
        const done = await tx.doc.count({ where: { docType: 'ST', status: { not: 'CANCELLED' }, data: { path: ['amcId'], equals: src.id } } });
        const f = input.fields ?? (input.fields = {});
        const mid = (f.machineId as string | undefined) ?? src.lines.find((l) => l.machineId)?.machineId;
        Object.assign(f, {
          kind: 'AMC_VISIT', source: f.source ?? 'CALL', machineId: mid, amcId: src.id, visitNo: done + 1,
          complaint: f.complaint ?? `AMC preventive visit ${done + 1}${plan.length ? ` of ${plan.length}` : ''} (${src.docNo})`,
          visitDate: f.visitDate ?? plan[done] ?? null,
        });
      },
      beforeSave: async (tx, _ctx, _type, input) => {
        const mid = input.fields?.machineId as string | undefined;
        if (!mid) return;
        const cover = await this.coverage(tx, mid, todayIst());
        input.fields = { ...(input.fields ?? {}), coverage: cover };
      },
      onApproved: async (tx, ctx, doc) => {
        const d = dataOf(doc);
        await this.engine.setStage(tx, ctx, doc, d.engineerId ? 'ASSIGNED' : 'OPEN');
        if (d.engineerId) await this.tellEngineer(tx, doc, String(d.engineerId));
        await this.notify.toRoles(tx, ['SERVICE_MANAGER'], { title: `New service ticket ${doc.docNo}`, body: `${doc.partyName ?? ''}: ${String(d.complaint ?? '').slice(0, 140)}`, href: `/service/tickets/${doc.id}`, module: 'service', priority: d.priority === 'CRITICAL' ? 'HIGH' : 'NORMAL' }, ctx.companyId);
      },
    });

    this.engine.register('SVR', {
      mapConvert: (_tx, ctx, src, target, input) => {
        if (target !== 'SVR' || !['ST', 'SQ'].includes(src.docType)) return;
        const d = dataOf(src);
        const f = input.fields ?? (input.fields = {});
        f.engineerId ??= d.engineerId ?? ctx.user.id;
        f.visitDate ??= d.visitDate ?? todayIst();
        f.stId = src.docType === 'ST' ? src.id : d.stId ?? null;
        if (d.coverage) f.coverage = d.coverage;
        if (src.docType === 'ST') input.lines = [];
      },
      onSubmit: async (tx, _ctx, doc) => {
        for (const l of doc.lines) {
          if (!l.itemId) throw new BusinessError(`Line ${l.lineNo}: pick the spare part from the item master.`);
          if (dec(l.qty).lte(0)) throw new BusinessError(`Line ${l.lineNo}: enter the quantity used.`);
        }
        if (doc.lines.length && !doc.warehouseId) throw new BusinessError('Choose the store or service van the spares came from.');
        const d = dataOf(doc);
        if (d.arrivedAt && d.leftAt && !/^\d{2}:\d{2}$/.test(String(d.arrivedAt) + '') ) throw new BusinessError('Times are HH:MM.');
        if (doc.machineId && !d.coverage) await tx.doc.update({ where: { id: doc.id }, data: { data: { ...d, coverage: await this.coverage(tx, doc.machineId, iso(doc.docDate)!) } as Prisma.InputJsonValue } });
      },
      onApproved: async (tx, ctx, doc) => {
        // spares used come out of the van / store on the visit report itself
        for (const l of doc.lines) {
          const p = await tx.product.findUnique({ where: { id: l.itemId! }, select: { productType: true } });
          if (p?.productType === 'SERVICE' || p?.productType === 'RENT') continue;
          await this.stock.move(tx, { companyId: ctx.companyId, itemId: l.itemId!, warehouseId: l.warehouseId ?? doc.warehouseId!, date: doc.docDate, qty: dec(l.qty).neg(), docId: doc.id, docType: 'SVR', docNo: doc.docNo, batchNo: l.batchNo, serialNo: l.serialNo });
        }
        const d = dataOf(doc);
        if (doc.machineId) {
          await tx.machine.update({ where: { id: doc.machineId }, data: { lastMaintenanceDate: doc.docDate } });
          await this.timeline.record(tx, doc.machineId, { eventType: 'SERVICE', title: `Service visit (${doc.docNo})`, detail: String(d.workDone ?? '').slice(0, 400), docType: 'SVR', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
        const st = await this.ticketOf(tx, doc);
        if (st) await this.engine.setStage(tx, ctx, st, 'VISITED', { lastVisit: doc.docNo });
      },
    });

    this.engine.register('OTR', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (target !== 'OTR' || src.docType !== 'SVR') return;
        const st = dataOf(src);
        input.fields = { sampleDate: iso(src.docDate), litresFiltered: st.litresFiltered ?? null, ...(input.fields ?? {}), svrId: src.id };
      },
      onSubmit: async (tx, _ctx, doc) => {
        const v = await this.verdict(doc);
        await tx.doc.update({ where: { id: doc.id }, data: { data: { ...dataOf(doc), verdict: v } as Prisma.InputJsonValue } });
      },
      onApproved: async (tx, ctx, doc) => {
        const v = await this.verdict(doc);
        await this.engine.setStage(tx, ctx, doc, v.pass === null ? null : v.pass ? 'PASS' : 'FAIL', { verdict: v });
        if (doc.machineId) await this.timeline.record(tx, doc.machineId, { eventType: 'OIL_TEST', title: `Oil test ${doc.docNo}: ${v.pass === null ? 'recorded' : v.pass ? 'within limits' : 'NOT within limits'}`, detail: `${String(dataOf(doc).transformerRef ?? '')} · ${v.summary}`, docType: 'OTR', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
    });

    this.engine.register('TI', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'TI') return;
        if (src.docType === 'SVR') {
          const f = input.fields ?? (input.fields = {});
          Object.assign(f, { kind: 'SERVICE', machineId: src.machineId, svrId: src.id, coverage: dataOf(src).coverage ?? (src.machineId ? await this.coverage(tx, src.machineId, todayIst()) : null) });
        }
        if (src.docType === 'AMC') {
          const plan = this.billingPlan(src);
          const billed = await tx.doc.findMany({ where: { docType: 'TI', status: { not: 'CANCELLED' }, data: { path: ['amcId'], equals: src.id } }, select: { data: true } });
          const used = new Set(billed.map((b) => Number(dataOf(b).amcInstalment)));
          const next = plan.find((p) => !used.has(p.no));
          if (!next) throw new BusinessError('Every AMC instalment is already invoiced.');
          const rate = src.lines[0]?.taxRatePct.toString() ?? '18';
          input.fields = { ...(input.fields ?? {}), kind: 'AMC', amcId: src.id, amcInstalment: next.no, periodFrom: next.from, periodTo: next.to };
          input.lines = [{
            description: `AMC ${src.docNo}: ${plan.length > 1 ? `instalment ${next.no} of ${plan.length}, ` : ''}${formatDate(next.from)} to ${formatDate(next.to)} (${src.lines.length} machine${src.lines.length > 1 ? 's' : ''})`,
            hsn: src.lines[0]?.hsn ?? AMC_SAC, uom: 'LOT', qty: '1', rate: dec(next.amount).toFixed(2), taxRatePct: rate,
          }];
        }
      },
      onSubmit: async (tx, _ctx, doc) => {
        if (doc.kind !== 'SERVICE') return;
        const mids = [...new Set([doc.machineId, ...doc.lines.map((l) => l.machineId)].filter((x): x is string => !!x))];
        const needs = [];
        for (const mid of mids) {
          const cover = await this.coverage(tx, mid, iso(doc.docDate)!);
          const reason = coverApprovalReason(cover, doc.grandTotal.toString());
          if (reason) {
            const m = await tx.machine.findUnique({ where: { id: mid }, select: { serialNumber: true } });
            needs.push({ reason: `${m?.serialNumber ?? 'Machine'}: ${reason} Confirm the work is outside the cover (e.g. misuse, consumables).`, roles: ['SERVICE_MANAGER', 'DIRECTOR'] });
          }
        }
        return needs;
      },
    });

    this.engine.register('AMC', {
      onSubmit: async (tx, _ctx, doc) => {
        const d = dataOf(doc);
        if (!doc.lines.length) throw new BusinessError('Add the machine(s) covered.');
        try { amcVisitPlan(String(d.startDate), String(d.endDate), Number(d.visitsPerYear)); } catch (e) { throw new BusinessError((e as Error).message); }
        for (const l of doc.lines) {
          if (!l.machineId) throw new BusinessError(`Line ${l.lineNo}: choose the machine covered.`);
          const other = await tx.doc.findMany({ where: { docType: 'AMC', id: { not: doc.id }, status: { in: OPEN }, lines: { some: { machineId: l.machineId } } }, select: { docNo: true, data: true } });
          const clash = other.find((o) => rangesOverlap({ from: String(d.startDate), to: String(d.endDate) }, { from: String(dataOf(o).startDate), to: String(dataOf(o).endDate) }));
          const m = await tx.machine.findUnique({ where: { id: l.machineId }, select: { serialNumber: true } });
          if (clash) throw new BusinessError(`Machine ${m?.serialNumber} is already under AMC ${clash.docNo} for these dates.`);
        }
      },
      onApproved: async (tx, ctx, doc) => {
        const d = dataOf(doc);
        const visits = amcVisitPlan(String(d.startDate), String(d.endDate), Number(d.visitsPerYear));
        await this.engine.setStage(tx, ctx, doc, 'ACTIVE', { visitPlan: visits, billingPlan: this.billingPlan(doc) });
        for (const l of doc.lines) {
          await this.timeline.record(tx, l.machineId!, { eventType: 'NOTE', title: `AMC ${doc.docNo}: ${formatDate(String(d.startDate))} to ${formatDate(String(d.endDate))}, ${visits.length} visit(s)`, docType: 'AMC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
      },
    });
  }

  private billingPlan(amc: DocWithLines) {
    const d = dataOf(amc);
    return amcBillingPlan(String(d.startDate), String(d.endDate), (str(d.billing) ?? 'UPFRONT') as 'UPFRONT', amc.taxableTotal.toString());
  }

  // ── coverage ────────────────────────────────────────────────────────────
  async coverage(db: Db, machineId: string, date: string): Promise<Coverage> {
    const m = await db.machine.findUnique({ where: { id: machineId }, select: { warrantyEnd: true } });
    const amcs = await db.doc.findMany({ where: { docType: 'AMC', status: { in: LIVE }, lines: { some: { machineId } } }, select: { docNo: true, data: true } });
    return coverageOn({ warrantyEnd: iso(m?.warrantyEnd), amcs: amcs.map((a): AmcCover => ({ docNo: a.docNo, from: String(dataOf(a).startDate), to: String(dataOf(a).endDate) })), date });
  }

  async coverageFor(ctx: Ctx, machineId: string, date = todayIst()) {
    this.engine.assertCan(ctx, 'ST', 'view');
    const m = await this.prisma.machine.findUnique({ where: { id: machineId }, select: { id: true, serialNumber: true, name: true, warrantyStart: true, warrantyEnd: true, currentSiteName: true, currentCustomer: { select: { companyName: true } } } });
    if (!m) throw notFound('Machine');
    return { machine: m, coverage: await this.coverage(this.prisma, machineId, date), date };
  }

  private async ticketOf(db: Db, doc: DocWithLines) {
    const id = str(dataOf(doc).stId) ?? (await db.documentLink.findFirst({ where: { childId: doc.id, parentType: 'ST' } }))?.parentId;
    return id ? db.doc.findUnique({ where: { id } }) : null;
  }

  private async verdict(doc: DocWithLines) {
    const d = dataOf(doc);
    const lim = async (k: 'oil.acidityMax' | 'oil.iftMin' | 'oil.tanDeltaMax') => str(await this.settings.get(k));
    return oilVerdict(
      { bdv: d.bdvBefore as string, ppm: d.ppmBefore as string, acidity: d.acidityBefore as string, ift: d.iftBefore as string, tanDelta: d.tanDeltaBefore as string },
      { bdv: d.bdvAfter as string, ppm: d.ppmAfter as string, acidity: d.acidityAfter as string, ift: d.iftAfter as string, tanDelta: d.tanDeltaAfter as string },
      { bdvMinKv: await this.settings.get('oil.bdvMinKv'), ppmMax: await this.settings.get('oil.ppmMax'), acidityMax: await lim('oil.acidityMax'), iftMin: await lim('oil.iftMin'), tanDeltaMax: await lim('oil.tanDeltaMax') },
    );
  }

  private async tellEngineer(tx: Tx, doc: { id: string; docNo: string; partyName: string | null; data: Prisma.JsonValue | null }, engineerId: string) {
    const d = dataOf(doc);
    await this.notify.toUsers(tx, [engineerId], {
      title: `Service job ${doc.docNo} assigned to you`, body: `${doc.partyName ?? ''}${d.visitDate ? ` · visit ${formatDate(String(d.visitDate))}` : ''}: ${String(d.complaint ?? '').slice(0, 140)}`,
      href: `/m/jobs/${doc.id}`, module: 'service', priority: d.priority === 'CRITICAL' ? 'HIGH' : 'NORMAL',
    });
  }

  // ── engineer & manager actions ──────────────────────────────────────────
  async assign(ctx: Ctx, id: string, engineerId: string, visitDate?: string) {
    this.engine.assertCan(ctx, 'ST', 'edit');
    return this.prisma.$transaction(async (tx) => {
      const st = await this.engine.load(tx, ctx, id, 'ST');
      if (st.status !== 'APPROVED') throw new BusinessError('Submit the ticket before assigning it.');
      if (['VISITED', 'CLOSED'].includes(st.stage ?? '') || st.status !== 'APPROVED') throw new BusinessError('This ticket is already attended.');
      const eng = await tx.user.findUnique({ where: { id: engineerId }, select: { id: true, firstName: true, lastName: true, status: true } });
      if (!eng || eng.status !== 'ACTIVE') throw new BusinessError('Choose an active engineer.');
      await this.engine.setStage(tx, ctx, st, 'ASSIGNED', { engineerId, visitDate: visitDate ?? dataOf(st).visitDate ?? null });
      await this.tellEngineer(tx, { ...st, data: { ...dataOf(st), visitDate: visitDate ?? dataOf(st).visitDate } as Prisma.JsonValue }, engineerId);
      return { stage: 'ASSIGNED', engineer: `${eng.firstName} ${eng.lastName}`.trim() };
    });
  }

  /** Jobs for the signed-in engineer (mobile screen): assigned to me and not yet visited, newest visit date first. */
  async myJobs(ctx: Ctx, all = false) {
    this.engine.assertCan(ctx, 'ST', 'view');
    if (all && !this.engine.can(ctx, 'ST', 'approve')) all = false; // only managers see everyone's jobs
    const rows = await this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, docType: 'ST', status: 'APPROVED', ...(all ? {} : { data: { path: ['engineerId'], equals: ctx.user.id } }), OR: [{ stage: null }, { stage: { in: ['OPEN', 'ASSIGNED'] } }] },
      include: { machine: { select: { id: true, serialNumber: true, name: true } }, site: { select: { name: true, city: true, address: true, contactName: true, contactPhone: true } }, customer: { select: { companyName: true, phone: true } } },
      orderBy: [{ docDate: 'desc' }], take: 100,
    });
    return rows.map((r) => {
      const d = dataOf(r);
      return { id: r.id, docNo: r.docNo, docDate: iso(r.docDate), stage: r.stage, kind: r.kind, priority: str(d.priority) ?? 'NORMAL', complaint: str(d.complaint), transformerRef: str(d.transformerRef), visitDate: str(d.visitDate), coverage: d.coverage ?? null, customer: r.customer?.companyName ?? r.partyName, phone: r.site?.contactPhone ?? r.customer?.phone ?? null, site: r.site, machine: r.machine };
    }).sort((a, b) => (a.priority === 'CRITICAL' ? -1 : 0) - (b.priority === 'CRITICAL' ? -1 : 0) || String(a.visitDate ?? '9').localeCompare(String(b.visitDate ?? '9')));
  }

  /** Engineer's one-screen visit report: makes the visit report (and oil test, if readings are given) and submits them. */
  async quickVisit(ctx: Ctx, ticketId: string, b: { workDone: string; arrivedAt?: string; leftAt?: string; litresFiltered?: string; customerSignedBy?: string; warehouseId?: string; spares?: { itemId: string; qty: string }[]; oil?: Record<string, string | undefined> & { transformerRef?: string } }) {
    this.engine.assertCan(ctx, 'SVR', 'create');
    const st = await this.engine.load(this.prisma, ctx, ticketId, 'ST');
    if (st.status !== 'APPROVED') throw new BusinessError('The ticket is not open.');
    const svr = await this.engine.convert(ctx, 'ST', ticketId, 'SVR', {
      fields: { workDone: b.workDone, arrivedAt: b.arrivedAt ?? null, leftAt: b.leftAt ?? null, litresFiltered: b.litresFiltered ?? null, customerSignedBy: b.customerSignedBy ?? null, warehouseId: b.warehouseId ?? null, engineerId: ctx.user.id, visitDate: todayIst() },
    });
    if (b.spares?.length) {
      const items = await this.prisma.product.findMany({ where: { id: { in: b.spares.map((s) => s.itemId) } }, select: { id: true, name: true, uom: true } });
      await this.engine.update(ctx, 'SVR', svr.id, {
        customerId: st.customerId, fields: { ...this.fieldsOf(svr), warehouseId: b.warehouseId ?? null },
        lines: b.spares.map((s) => ({ itemId: s.itemId, description: items.find((i) => i.id === s.itemId)?.name ?? 'Spare', uom: items.find((i) => i.id === s.itemId)?.uom ?? 'NOS', qty: s.qty, rate: '0', taxRatePct: 0 })),
      });
    }
    const svrAfter = await this.engine.act(ctx, 'SVR', svr.id, 'submit');
    let otr: { id: string; docNo: string } | null = null;
    const oil = b.oil ?? {};
    if (Object.entries(oil).some(([k, v]) => k !== 'transformerRef' && v)) {
      const o = await this.engine.convert(ctx, 'SVR', svr.id, 'OTR', { fields: { transformerRef: oil.transformerRef ?? str(dataOf(st).transformerRef) ?? 'Transformer', bdvBefore: oil.bdvBefore, bdvAfter: oil.bdvAfter, ppmBefore: oil.ppmBefore, ppmAfter: oil.ppmAfter } });
      await this.engine.act(ctx, 'OTR', o.id, 'submit');
      otr = { id: o.id, docNo: o.docNo };
    }
    return { svr: { id: svr.id, docNo: svr.docNo, status: (svrAfter as { status?: string }).status }, otr };
  }

  private fieldsOf(d: { data: Prisma.JsonValue | null }) { return { ...dataOf(d) }; }

  // ── AMC plan, visits due, renewals ──────────────────────────────────────
  async amcPlan(ctx: Ctx, id: string) {
    this.engine.assertCan(ctx, 'AMC', 'view');
    const amc = await this.engine.load(this.prisma, ctx, id, 'AMC');
    const d = dataOf(amc);
    const visits = (d.visitPlan as string[] | undefined) ?? (amc.status === 'DRAFT' ? safePlan(d) : []);
    const tickets = await this.prisma.doc.findMany({ where: { docType: 'ST', status: { not: 'CANCELLED' }, data: { path: ['amcId'], equals: id } }, select: { id: true, docNo: true, stage: true, status: true, data: true }, orderBy: { createdAt: 'asc' } });
    const invs = await this.prisma.doc.findMany({ where: { docType: 'TI', status: { not: 'CANCELLED' }, data: { path: ['amcId'], equals: id } }, select: { id: true, docNo: true, status: true, grandTotal: true, data: true } });
    const plan = this.billingPlan(amc);
    const renewal = amcRenewal(String(d.endDate), todayIst(), Number(await this.settings.get('amc.renewalNoticeDays')));
    return {
      visits: visits.map((v, i) => { const t = tickets.find((x) => Number(dataOf(x).visitNo) === i + 1); return { no: i + 1, due: v, ticket: t ? { id: t.id, docNo: t.docNo, stage: t.stage, status: t.status } : null }; }),
      instalments: plan.map((p) => { const t = invs.find((x) => Number(dataOf(x).amcInstalment) === p.no); return { ...p, invoice: t ? { id: t.id, docNo: t.docNo, status: t.status, grandTotal: t.grandTotal.toString() } : null }; }),
      renewal,
    };
  }

  async amcDue(ctx: Ctx, days = 30) {
    this.engine.assertCan(ctx, 'AMC', 'view');
    const today = todayIst();
    const horizon = new Date(Date.parse(`${today}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10);
    const amcs = await this.prisma.doc.findMany({ where: { companyId: ctx.companyId, docType: 'AMC', status: { in: LIVE } }, select: { id: true, docNo: true, partyName: true, data: true } });
    const notice = Number(await this.settings.get('amc.renewalNoticeDays'));
    const visits: { amcId: string; amcNo: string; customer: string | null; no: number; due: string; overdue: boolean }[] = [];
    const renewals: { amcId: string; amcNo: string; customer: string | null; endDate: string; daysLeft: number; expired: boolean }[] = [];
    // service tickets raised against each AMC, counted in one query
    const madeBy = new Map<string, number>();
    if (amcs.length) {
      const sts = await this.prisma.doc.findMany({ where: { docType: 'ST', status: { not: 'CANCELLED' }, data: { path: ['amcId'], not: Prisma.AnyNull } }, select: { data: true } });
      for (const t of sts) { const id = String(dataOf(t).amcId ?? ''); if (id) madeBy.set(id, (madeBy.get(id) ?? 0) + 1); }
    }
    for (const a of amcs) {
      const d = dataOf(a);
      const plan = (d.visitPlan as string[] | undefined) ?? [];
      const made = madeBy.get(a.id) ?? 0;
      plan.forEach((v, i) => { if (i >= made && v <= horizon) visits.push({ amcId: a.id, amcNo: a.docNo, customer: a.partyName, no: i + 1, due: v, overdue: v < today }); });
      const r = amcRenewal(String(d.endDate), today, notice);
      if (r.due || (r.expired && r.daysLeft > -60)) renewals.push({ amcId: a.id, amcNo: a.docNo, customer: a.partyName, endDate: String(d.endDate), daysLeft: r.daysLeft, expired: r.expired });
    }
    return { visits: visits.sort((x, y) => x.due.localeCompare(y.due)), renewals: renewals.sort((x, y) => x.daysLeft - y.daysLeft) };
  }

  /** Daily: tell the service manager about AMC visits due this week and renewals inside the notice period. */
  private async tick() {
    const now = new Date();
    const day = todayIst(now);
    const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(now));
    if (this.lastRunDay === day || hour < 7) return;
    this.lastRunDay = day;
    try {
      const admin = await this.prisma.user.findFirst({ where: { status: 'ACTIVE', role: { code: 'SUPER_ADMIN' } } });
      if (!admin) return;
      for (const company of await this.prisma.company.findMany({ where: { isActive: true } })) {
        const ctx: Ctx = { user: { id: admin.id, email: admin.email, roleId: admin.roleId, roleCode: 'SUPER_ADMIN', permissions: [] }, company, companyId: company.id, fy: null };
        const due = await this.amcDue(ctx, 7);
        if (!due.visits.length && !due.renewals.length) continue;
        await this.prisma.$transaction((tx) => this.notify.toRoles(tx, ['SERVICE_MANAGER', 'SALES_MANAGER'], {
          title: `AMC: ${due.visits.length} visit(s) due this week, ${due.renewals.length} renewal(s)`,
          body: [...due.visits.slice(0, 5).map((v) => `Visit ${v.no} of ${v.amcNo} (${v.customer}) due ${formatDate(v.due)}`), ...due.renewals.slice(0, 5).map((r) => `${r.amcNo} (${r.customer}) ${r.expired ? 'expired' : 'ends'} ${formatDate(r.endDate)}`)].join('\n'),
          href: '/service/amc-due', module: 'service', category: 'AMC',
        }, company.id));
        await this.audit.log({ actorId: admin.id, module: 'service', action: 'AMC_REMINDER', entityType: 'Company', entityId: company.id, after: { visits: due.visits.length, renewals: due.renewals.length } });
      }
    } catch (e) { this.log.error(`AMC reminders failed: ${(e as Error).message}`); }
  }
}

function safePlan(d: Record<string, unknown>) {
  try { return amcVisitPlan(String(d.startDate), String(d.endDate), Number(d.visitsPerYear)); } catch { return []; }
}
