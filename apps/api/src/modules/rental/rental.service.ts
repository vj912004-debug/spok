import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  dayRate, dec, depositEntryIssue, depositHeld, formatDate, minimumTopUpDays, periodsDue, rangesOverlap, rentCharge, rentalDispatchIssue,
  todayIst, type BillingCycle, type DepositEntry, type RentBasis,
} from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { DocEngineService, type DocInput, type DocWithLines } from '../../core/doc-engine.service.js';
import { MachineTimelineService } from '../../core/machine-timeline.service.js';
import { NotifyService } from '../../core/notify.service.js';
import { SettingsService } from '../../core/settings.service.js';
import { BusinessError } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';

type Tx = Prisma.TransactionClient;
type Db = Tx | PrismaService;
const LIVE = ['APPROVED', 'CLOSED'];
const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
const dataOf = (d: { data: Prisma.JsonValue | null }) => ((d.data as Record<string, unknown> | null) ?? {});
const str = (v: unknown) => (v == null || v === '' ? null : String(v));
/** SAC for leasing / rental of machinery without operator */
const RENT_SAC = '997319';
const DEFAULT_CHECKLIST = ['Vacuum pump & booster', 'Heaters & thermostat', 'Filter elements & housings', 'Hoses & couplings', 'Control panel & cables', 'Tool kit & accessories'];

export type RentDue = {
  rdcId: string; rdcNo: string; agreementNo: string | null; customer: string | null; start: string; billedUpTo: string | null; returnDate: string | null;
  periods: { from: string; to: string; days: number; final: boolean; amount: string }[];
};

/**
 * Phase 5 rental rules on the document engine:
 * agreement booking (no double booking of a machine), dispatch only from the rental yard when the
 * machine is free, return challan and inspection (damage invoice), security deposit as a liability,
 * and rent invoices raised every billing period, in arrears, until the machine is returned. A daily
 * job raises the due invoices as drafts for accounts (or submits them when `rent.autoSubmit` is true).
 */
type DuePreload = { billed: Map<string, string>; ras: Map<string, DocWithLines> };

@Injectable()
export class RentalService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('RentBilling');
  private timer: NodeJS.Timeout | null = null;
  private lastRunDay: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: DocEngineService,
    private readonly settings: SettingsService,
    private readonly timeline: MachineTimelineService,
    private readonly notify: NotifyService,
    private readonly audit: AuditService,
  ) {}

  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  onModuleInit() {
    // daily rent billing: checked every 30 minutes, runs once a day after 06:00 IST
    if ((process.env.RENT_BILLING_JOB ?? 'on') !== 'off' && process.env.NODE_ENV !== 'test') {
      this.timer = setInterval(() => void this.tick(), 30 * 60 * 1000);
      this.timer.unref?.();
    }

    this.engine.register('RA', {
      onSubmit: async (tx, _ctx, doc) => {
        const d = dataOf(doc);
        if (!doc.lines.length) throw new BusinessError('Add the machine(s) to rent out.');
        if (String(d.endDate ?? '') < String(d.startDate ?? '')) throw new BusinessError('The planned end date is before the start date.');
        for (const l of doc.lines) {
          if (!l.machineId) throw new BusinessError(`Line ${l.lineNo}: choose the machine.`);
          if (dec(l.rate).lte(0)) throw new BusinessError(`Line ${l.lineNo}: enter the rent rate.`);
          const m = await tx.machine.findUniqueOrThrow({ where: { id: l.machineId } });
          if (m.ownershipType !== 'RENTAL_FLEET') throw new BusinessError(`Machine ${m.serialNumber} is not in the rental fleet.`);
          if (['RETIRED', 'SOLD_INSTALLED'].includes(m.status)) throw new BusinessError(`Machine ${m.serialNumber} is ${m.status.toLowerCase().replace(/_/g, ' ')}.`);
          const clash = await this.bookingClash(tx, l.machineId, String(d.startDate), str(d.endDate), doc.id);
          if (clash) throw new BusinessError(`Machine ${m.serialNumber} is already booked on ${clash.docNo} for ${formatDate(clash.from)} to ${clash.to ? formatDate(clash.to) : 'open'}.`);
        }
      },
      onApproved: async (tx, ctx, doc) => {
        await this.engine.setStage(tx, ctx, doc, 'BOOKED');
        for (const l of doc.lines) {
          if (!l.machineId) continue;
          const m = await tx.machine.findUniqueOrThrow({ where: { id: l.machineId } });
          if (m.status === 'AVAILABLE' || m.status === 'RETURNED') await tx.machine.update({ where: { id: m.id }, data: { status: 'RESERVED' } });
          await this.timeline.record(tx, m.id, { eventType: 'STATUS', title: `Booked for ${doc.partyName ?? 'customer'} (${doc.docNo})`, detail: `${formatDate(String(dataOf(doc).startDate))} to ${formatDate(String(dataOf(doc).endDate))}`, docType: 'RA', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
      },
      onCancelled: async (tx, ctx, doc, wasApproved) => {
        if (!wasApproved) return;
        for (const l of doc.lines) {
          if (!l.machineId) continue;
          const m = await tx.machine.findUnique({ where: { id: l.machineId } });
          if (m?.status === 'RESERVED') await tx.machine.update({ where: { id: m.id }, data: { status: 'AVAILABLE' } });
          await this.timeline.record(tx, l.machineId, { eventType: 'STATUS', title: `Booking ${doc.docNo} cancelled`, detail: doc.cancelReason, docType: 'RA', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
      },
    });

    this.engine.register('SD', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'SD' || src.docType !== 'RA') return;
        const held = await this.depositOf(tx, src.id);
        const f = input.fields ?? (input.fields = {});
        f.kind ??= dec(held).gt(0) ? 'REFUNDED' : 'RECEIVED';
        f.amount ??= f.kind === 'RECEIVED' ? str(dataOf(src).deposit) : held;
        f.raId = src.id;
      },
      onSubmit: async (tx, _ctx, doc) => {
        const raId = await this.agreementIdOf(tx, doc);
        if (!raId) throw new BusinessError('Record the deposit from its rental agreement (Convert → Record security deposit).');
        const held = await this.depositOf(tx, raId, doc.id);
        const err = depositEntryIssue(held, { kind: (doc.kind ?? 'RECEIVED') as DepositEntry['kind'], amount: String(dataOf(doc).amount ?? 0) });
        if (err) throw new BusinessError(err);
      },
    });

    this.engine.register('RDC', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'RDC' || src.docType !== 'RA') return;
        const f = input.fields ?? (input.fields = {});
        f.dispatchDate ??= todayIst();
        f.raId = src.id;
        if (!f.warehouseId) f.warehouseId = (await tx.warehouse.findFirst({ where: { kind: 'RENTAL_YARD', isActive: true }, orderBy: { code: 'asc' } }))?.id;
        input.lines = (input.lines ?? []).filter((l) => !!l.machineId).map((l) => ({ ...l, qty: '1', rate: '0', taxRatePct: 0 }));
      },
      beforeSave: async (tx, _ctx, _type, input) => {
        for (const l of input.lines ?? []) {
          const mid = l.machineId ?? (l.data?.machineId as string | undefined);
          if (mid) { l.machineId = mid; l.serialNo ??= (await tx.machine.findUnique({ where: { id: mid }, select: { serialNumber: true } }))?.serialNumber ?? null; }
        }
      },
      onSubmit: async (tx, _ctx, doc) => {
        const raId = await this.agreementIdOf(tx, doc);
        if (!raId) throw new BusinessError('Dispatch a rental machine from its agreement (Convert → Dispatch machine).');
        if (!doc.lines.length) throw new BusinessError('Add the machine(s) being dispatched.');
        for (const l of doc.lines) {
          if (!l.machineId) throw new BusinessError(`Line ${l.lineNo}: choose the machine serial.`);
          const m = await tx.machine.findUniqueOrThrow({ where: { id: l.machineId }, include: { warehouse: { select: { kind: true } } } });
          const d = dataOf(doc);
          const clash = await this.bookingClash(tx, m.id, String(d.dispatchDate), null, raId);
          const issue = rentalDispatchIssue({ serial: m.serialNumber ?? m.equipmentCode, status: m.status, ownershipType: m.ownershipType, warehouseKind: m.warehouse?.kind ?? null, bookedByOther: clash?.docNo ?? null });
          if (issue) throw new BusinessError(issue);
          const linked = await tx.documentLink.findMany({ where: { parentType: 'RA', parentId: raId, childType: 'PDI' }, select: { childId: true } });
          if (linked.length) {
            const pdi = await tx.doc.findFirst({
              where: { id: { in: linked.map((x) => x.childId) }, companyId: doc.companyId, docType: 'PDI', machineId: m.id, status: { in: ['APPROVED', 'CLOSED'] } },
              orderBy: [{ approvedAt: 'desc' }, { createdAt: 'desc' }],
            });
            if (pdi && dataOf(pdi).release === 'HOLD') throw new BusinessError(`Pre-dispatch inspection ${pdi.docNo} holds machine ${m.serialNumber ?? m.equipmentCode}. Release it on an approved inspection before dispatch.`);
          }
        }
      },
      onApproved: async (tx, ctx, doc) => {
        const site = doc.siteId ? await tx.customerSite.findUnique({ where: { id: doc.siteId } }) : null;
        for (const l of doc.lines) {
          await tx.machine.update({ where: { id: l.machineId! }, data: { status: 'RENTED', warehouseId: null, currentCustomerId: doc.customerId, currentSiteName: site ? [site.name, site.city].filter(Boolean).join(', ') : null } });
          await this.timeline.record(tx, l.machineId!, { eventType: 'RENTED_OUT', title: `On rent to ${doc.partyName ?? 'customer'} (${doc.docNo})`, detail: `From ${formatDate(String(dataOf(doc).dispatchDate))}`, docType: 'RDC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
        const ra = await this.agreementOf(tx, doc);
        if (ra) await this.engine.setStage(tx, ctx, ra, 'ON_RENT');
      },
      onCancelled: async (tx, ctx, doc, wasApproved) => {
        if (!wasApproved) return;
        for (const l of doc.lines) {
          await tx.machine.update({ where: { id: l.machineId! }, data: { status: 'RESERVED', warehouseId: doc.warehouseId, currentSiteName: null } });
          await this.timeline.record(tx, l.machineId!, { eventType: 'STATUS', title: `Rental dispatch ${doc.docNo} cancelled — back in yard`, detail: doc.cancelReason, docType: 'RDC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
      },
    });

    this.engine.register('RRC', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'RRC' || src.docType !== 'RDC') return;
        const f = input.fields ?? (input.fields = {});
        f.returnDate ??= todayIst();
        f.rdcId = src.id;
        if (!f.warehouseId) f.warehouseId = src.warehouseId ?? (await tx.warehouse.findFirst({ where: { kind: 'RENTAL_YARD' } }))?.id;
      },
      onSubmit: async (tx, _ctx, doc) => {
        const rdc = await this.rdcOf(tx, doc);
        if (!rdc) throw new BusinessError('Make the return challan from the rental dispatch (Convert → Return challan).');
        if (String(dataOf(doc).returnDate) < String(dataOf(rdc).dispatchDate)) throw new BusinessError('The return date is before the dispatch date.');
        if (String(dataOf(doc).returnDate) > todayIst()) throw new BusinessError('The return date cannot be in the future.');
        for (const l of doc.lines) {
          if (!l.machineId || !rdc.lines.some((x) => x.machineId === l.machineId)) throw new BusinessError(`Line ${l.lineNo}: the machine is not on dispatch ${rdc.docNo}.`);
        }
      },
      onApproved: async (tx, ctx, doc) => {
        const d = dataOf(doc);
        for (const l of doc.lines) {
          const hm = str(d.hourMeter);
          await tx.machine.update({ where: { id: l.machineId! }, data: { status: 'RETURNED', warehouseId: doc.warehouseId, currentCustomerId: null, currentSiteName: null, ...(hm ? { hourMeter: hm } : {}) } });
          await this.timeline.record(tx, l.machineId!, { eventType: 'RETURNED', title: `Returned from ${doc.partyName ?? 'customer'} (${doc.docNo})`, detail: `On ${formatDate(String(d.returnDate))}${hm ? ` · hour meter ${hm}` : ''}`, docType: 'RRC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
        const rdc = (await this.rdcOf(tx, doc))!;
        const returned = await this.returnsOf(tx, rdc);
        if (rdc.lines.every((l) => returned.has(l.id))) {
          await this.engine.setStage(tx, ctx, rdc, 'RETURNED');
          const ra = await this.agreementOf(tx, rdc);
          if (ra) {
            const rdcs = await this.rdcsOfAgreement(tx, ra.id);
            let all = true;
            for (const r of rdcs) { const ret = await this.returnsOf(tx, r); if (!r.lines.every((l) => ret.has(l.id))) all = false; }
            if (all) await this.engine.setStage(tx, ctx, ra, 'RETURNED');
          }
        }
        // the last rent invoice (up to the return date) is raised at once
        await this.billRdc(tx, ctx, rdc.id, todayIst());
      },
      onCancelled: async (tx, ctx, doc, wasApproved) => {
        if (!wasApproved) return;
        const rdc = await this.rdcOf(tx, doc);
        if (rdc) {
          const finalInv = await tx.doc.findFirst({ where: { docType: 'TI', status: { not: 'CANCELLED' }, kind: 'RENT', AND: [{ data: { path: ['rdcId'], equals: rdc.id } }, { data: { path: ['finalPeriod'], equals: true } }] } });
          if (finalInv) throw new BusinessError(`Cancel the final rent invoice ${finalInv.docNo} first.`);
          await this.engine.setStage(tx, ctx, rdc, null);
        }
        for (const l of doc.lines) {
          await tx.machine.update({ where: { id: l.machineId! }, data: { status: 'RENTED', warehouseId: null, currentCustomerId: doc.customerId } });
          await this.timeline.record(tx, l.machineId!, { eventType: 'STATUS', title: `Return ${doc.docNo} cancelled — machine still on rent`, detail: doc.cancelReason, docType: 'RRC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
      },
    });

    this.engine.register('RIN', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (target !== 'RIN' || src.docType !== 'RRC') return;
        const f = input.fields ?? (input.fields = {});
        f.machineId ??= src.lines[0]?.machineId;
        f.rrcId = src.id;
        input.lines = DEFAULT_CHECKLIST.map((c) => ({ description: c, qty: '1', rate: '0', taxRatePct: 0, data: { result: 'OK', damageCost: null } }));
      },
      onSubmit: (_tx, _ctx, doc) => {
        for (const l of doc.lines) {
          const d = dataOf(l);
          if (!d.result) throw new BusinessError(`Line ${l.lineNo}: mark ${l.description} OK, damaged or missing.`);
          if (d.result !== 'OK' && !(dec(String(d.damageCost ?? 0)).gt(0))) throw new BusinessError(`Line ${l.lineNo}: enter the damage cost for ${l.description}.`);
        }
      },
      onApproved: async (tx, ctx, doc) => {
        if (!doc.machineId) return;
        const bad = doc.lines.filter((l) => dataOf(l).result !== 'OK');
        const m = await tx.machine.findUniqueOrThrow({ where: { id: doc.machineId } });
        if (m.status === 'RETURNED') await tx.machine.update({ where: { id: m.id }, data: { status: bad.length ? 'DAMAGED' : 'AVAILABLE' } });
        await this.timeline.record(tx, m.id, { eventType: bad.length ? 'MAINTENANCE' : 'STATUS', title: bad.length ? `Return inspection: ${bad.length} item(s) damaged / missing (${doc.docNo})` : `Return inspection OK — available for rent (${doc.docNo})`, detail: bad.map((l) => `${l.description}: ${String(dataOf(l).result).toLowerCase()}`).join('; ') || null, docType: 'RIN', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
    });

    this.engine.register('PDI', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (target !== 'PDI' || src.docType !== 'RA') return;
        const f = input.fields ?? (input.fields = {});
        f.machineId ??= src.lines.find((l) => l.machineId)?.machineId;
        f.refNo = src.docNo;
        input.lines = DEFAULT_CHECKLIST.map((c) => ({ description: c, qty: '1', rate: '0', taxRatePct: 0, data: { result: 'OK' } }));
      },
      onSubmit: (_tx, _ctx, doc) => {
        const d = dataOf(doc);
        const bad = doc.lines.some((l) => dataOf(l).result && dataOf(l).result !== 'OK');
        if (d.release === 'RELEASED' && (bad || d.condition === 'NEEDS_REPAIR')) {
          return [{ reason: `Pre-dispatch inspection ${doc.docNo} releases equipment with recorded damage or a repair need`, roles: ['DIRECTOR'] }];
        }
      },
    });

    this.engine.register('RUS', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (target !== 'RUS' || src.docType !== 'RDC') return;
        const f = input.fields ?? (input.fields = {});
        f.machineId ??= src.lines.find((l) => l.machineId)?.machineId;
        f.refNo = src.docNo;
        f.usageDate ??= todayIst();
      },
      beforeSave: (_tx, _ctx, _type, input, existing) => {
        const fields = { ...((existing?.data as Record<string, unknown> | null) ?? {}), ...(input.fields ?? {}) };
        if (fields.openingMeter === undefined || fields.openingMeter === '' || fields.openingMeter === null) return;
        if (fields.closingMeter === undefined || fields.closingMeter === '' || fields.closingMeter === null) return;
        const opening = dec(String(fields.openingMeter));
        const closing = dec(String(fields.closingMeter));
        if (closing.lt(opening)) throw new BusinessError('The closing meter reading is below the opening meter reading.');
        input.fields = { ...(input.fields ?? {}), operatingHours: closing.sub(opening).toFixed(2) };
      },
      onApproved: async (tx, ctx, doc) => {
        if (!doc.machineId) return;
        const closing = str(dataOf(doc).closingMeter);
        if (!closing) return;
        const m = await tx.machine.findUnique({ where: { id: doc.machineId } });
        if (m && dec(closing).gt(m.hourMeter)) await tx.machine.update({ where: { id: m.id }, data: { hourMeter: closing } });
        await this.timeline.record(tx, doc.machineId, { eventType: 'NOTE', title: `Usage recorded (${doc.docNo})`, detail: `Meter ${str(dataOf(doc).openingMeter) ?? ''} to ${closing}`, docType: 'RUS', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
    });

    this.engine.register('MNT', {
      onSubmit: (_tx, _ctx, doc) => {
        if (dataOf(doc).release === 'RELEASED' && !str(dataOf(doc).testResult)) {
          return [{ reason: `Maintenance ${doc.docNo} releases equipment without a recorded test result`, roles: ['DIRECTOR'] }];
        }
      },
      onApproved: async (tx, ctx, doc) => {
        if (!doc.machineId) throw new BusinessError('Choose the equipment.');
        const m = await tx.machine.findUniqueOrThrow({ where: { id: doc.machineId } });
        const d = dataOf(doc);
        const next = str(d.nextMaintenance);
        const dates = { lastMaintenanceDate: doc.docDate, ...(next ? { nextMaintenanceDate: new Date(`${next}T00:00:00Z`) } : {}) };
        let status = m.status;
        if (d.release === 'BLOCKED' && ['AVAILABLE', 'RETURNED', 'DAMAGED', 'UNDER_MAINTENANCE'].includes(m.status)) status = 'UNDER_MAINTENANCE';
        if (d.release === 'RELEASED' && ['UNDER_MAINTENANCE', 'DAMAGED'].includes(m.status)) status = 'AVAILABLE';
        await tx.doc.update({ where: { id: doc.id }, data: { data: { ...d, previousStatus: m.status } as Prisma.InputJsonValue } });
        await tx.machine.update({ where: { id: m.id }, data: { ...dates, status } });
        await this.timeline.record(tx, m.id, { eventType: 'MAINTENANCE', title: `Maintenance ${doc.docNo}: ${d.release === 'RELEASED' ? 'released' : 'blocked'}`, detail: str(d.issue), docType: 'MNT', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
      onCancelled: async (tx, ctx, doc, wasApproved) => {
        if (!wasApproved || !doc.machineId) return;
        const previous = str(dataOf(doc).previousStatus);
        const m = await tx.machine.findUnique({ where: { id: doc.machineId } });
        if (previous && m && ['UNDER_MAINTENANCE', 'AVAILABLE'].includes(m.status)) {
          await tx.machine.update({ where: { id: m.id }, data: { status: previous as typeof m.status } });
        }
        await this.timeline.record(tx, doc.machineId, { eventType: 'MAINTENANCE', title: `Maintenance ${doc.docNo} cancelled`, detail: doc.cancelReason, docType: 'MNT', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
    });

    this.engine.register('TI', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'TI') return;
        if (src.docType === 'RDC') await this.rentLines(tx, src, input);
        if (src.docType === 'RIN') {
          const lines = src.lines.filter((l) => dec(String(dataOf(l).damageCost ?? 0)).gt(0));
          if (!lines.length) throw new BusinessError('The inspection found no damage to charge.');
          input.fields = { ...(input.fields ?? {}), kind: 'DAMAGE', machineId: src.machineId };
          input.lines = lines.map((l) => ({ description: `Damage / missing: ${l.description}`, hsn: '998729', uom: 'NOS', qty: '1', rate: String(dataOf(l).damageCost), taxRatePct: '18', machineId: src.machineId, sourceLineId: l.id }));
        }
      },
    });
  }

  // ── look-ups ────────────────────────────────────────────────────────────
  private async agreementIdOf(db: Db, doc: DocWithLines): Promise<string | null> {
    const id = str(dataOf(doc).raId);
    if (id) return id;
    const link = await db.documentLink.findFirst({ where: { childId: doc.id, parentType: 'RA' } });
    return link?.parentId ?? null;
  }
  private async agreementOf(db: Db, doc: DocWithLines) {
    const id = await this.agreementIdOf(db, doc);
    return id ? db.doc.findUnique({ where: { id }, include: { lines: true } }) : null;
  }
  private async rdcOf(db: Db, doc: DocWithLines) {
    const id = str(dataOf(doc).rdcId) ?? (await db.documentLink.findFirst({ where: { childId: doc.id, parentType: 'RDC' } }))?.parentId;
    return id ? db.doc.findUnique({ where: { id }, include: { lines: true } }) : null;
  }
  private rdcsOfAgreement(db: Db, raId: string) {
    return db.doc.findMany({ where: { docType: 'RDC', status: { in: LIVE }, data: { path: ['raId'], equals: raId } }, include: { lines: true } });
  }
  /** RDC line id → return date, from approved return challans. */
  private async returnsOf(db: Db, rdc: DocWithLines): Promise<Map<string, string>> {
    const kids = await db.docLine.findMany({ where: { sourceLineId: { in: rdc.lines.map((l) => l.id) }, doc: { docType: 'RRC', status: { in: LIVE } } }, include: { doc: { select: { data: true } } } });
    return new Map(kids.map((k) => [k.sourceLineId!, String(dataOf(k.doc).returnDate)]));
  }

  /** Another live agreement booking the machine over an overlapping range. */
  private async bookingClash(db: Db, machineId: string, from: string, to: string | null, exceptRaId: string) {
    const others = await db.doc.findMany({
      where: { docType: 'RA', id: { not: exceptRaId }, status: { in: ['SUBMITTED', 'APPROVED'] }, OR: [{ stage: null }, { stage: { notIn: ['RETURNED'] } }], lines: { some: { machineId } } },
      select: { id: true, docNo: true, data: true },
    });
    for (const o of others) {
      const d = dataOf(o);
      // an agreement on rent runs until its machines are returned
      if (rangesOverlap({ from, to }, { from: String(d.startDate), to: str(d.endDate) })) return { docNo: o.docNo, from: String(d.startDate), to: str(d.endDate) };
    }
    return null;
  }

  private async depositOf(db: Db, raId: string, exclude?: string): Promise<string> {
    const rows = await db.doc.findMany({ where: { docType: 'SD', status: { in: LIVE }, id: exclude ? { not: exclude } : undefined, data: { path: ['raId'], equals: raId } }, select: { kind: true, data: true } });
    return depositHeld(rows.map((r) => ({ kind: (r.kind ?? 'RECEIVED') as DepositEntry['kind'], amount: String(dataOf(r).amount ?? 0) })));
  }

  // ── rent billing ────────────────────────────────────────────────────────
  private async billedUpTo(db: Db, rdcId: string): Promise<string | null> {
    const invs = await db.doc.findMany({ where: { docType: 'TI', kind: 'RENT', status: { not: 'CANCELLED' }, data: { path: ['rdcId'], equals: rdcId } }, select: { data: true } });
    return invs.map((i) => str(dataOf(i).periodTo)).filter((x): x is string => !!x).sort().at(-1) ?? null;
  }

  /** For a list of dispatches: rent billed so far and their agreements, in two queries instead of two per dispatch. */
  private async preload(rdcs: DocWithLines[]): Promise<DuePreload> {
    const billed = new Map<string, string>();
    const invs = await this.prisma.doc.findMany({ where: { docType: 'TI', kind: 'RENT', status: { not: 'CANCELLED' } }, select: { data: true } });
    for (const i of invs) {
      const rdcId = str(dataOf(i).rdcId), to = str(dataOf(i).periodTo);
      if (rdcId && to && (!billed.has(rdcId) || billed.get(rdcId)! < to)) billed.set(rdcId, to);
    }
    const raIds = [...new Set(rdcs.map((r) => str(dataOf(r).raId)).filter((x): x is string => !!x))];
    const ras = new Map((await this.prisma.doc.findMany({ where: { id: { in: raIds } }, include: { lines: true } })).map((r) => [r.id, r] as const));
    return { billed, ras };
  }

  /** What is due on one rental dispatch as of a date. */
  async dueFor(db: Db, rdc: DocWithLines, asOf: string, pre?: DuePreload): Promise<RentDue | null> {
    const raId = str(dataOf(rdc).raId);
    const ra = (pre && raId ? pre.ras.get(raId) : undefined) ?? await this.agreementOf(db, rdc);
    if (!ra) return null;
    const start = String(dataOf(rdc).dispatchDate ?? iso(rdc.docDate));
    const returns = await this.returnsOf(db, rdc);
    const allBack = rdc.lines.length > 0 && rdc.lines.every((l) => returns.has(l.id));
    const returnDate = allBack ? [...returns.values()].sort().at(-1)! : null;
    const billed = pre ? (pre.billed.get(rdc.id) ?? null) : await this.billedUpTo(db, rdc.id);
    const cycle = (str(dataOf(ra).billingDay) ?? 'MONTH_END') as BillingCycle;
    const periods = periodsDue({ start, cycle, billedUpTo: billed, returnDate, asOf });
    const out: RentDue['periods'] = [];
    for (const p of periods) {
      const lines = await this.chargesFor(db, ra, rdc, returns, start, p);
      out.push({ from: p.from, to: p.to, days: p.days, final: p.final, amount: lines.reduce((s, l) => s.add(dec(l.rate)), dec(0)).toFixed(2) });
    }
    return { rdcId: rdc.id, rdcNo: rdc.docNo, agreementNo: ra.docNo, customer: rdc.partyName, start, billedUpTo: billed, returnDate, periods: out };
  }

  /** Rent lines for one period: each machine for the days it was out, operator charges, minimum-period top-up on the last bill. */
  private async chargesFor(db: Db, ra: DocWithLines, rdc: DocWithLines, returns: Map<string, string>, start: string, p: { from: string; to: string; days: number; cycleDays: number; final: boolean }) {
    const lines: NonNullable<DocInput['lines']> = [];
    const raD = dataOf(ra);
    const period = `${formatDate(p.from)} to ${formatDate(p.to)}`;
    const machineIds = rdc.lines.map((l) => l.machineId).filter((x): x is string => !!x);
    const machines = new Map((machineIds.length ? await db.machine.findMany({ where: { id: { in: machineIds } }, select: { id: true, serialNumber: true, name: true } }) : []).map((m) => [m.id, m] as const));
    for (const l of rdc.lines) {
      const raLine = ra.lines.find((x) => x.id === l.sourceLineId) ?? ra.lines.find((x) => x.machineId === l.machineId);
      if (!raLine) throw new BusinessError(`Dispatch line ${l.lineNo} is not on agreement ${ra.docNo}: no rent rate.`);
      const back = returns.get(l.id);
      const to = back && back < p.to ? back : p.to;
      if (back && back < p.from) continue;
      const days = Math.max(0, (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${p.from}T00:00:00Z`)) / 864e5 + 1);
      if (!days) continue;
      const basis = (str(dataOf(raLine).basis) ?? 'MONTH') as RentBasis;
      const amount = rentCharge(basis, raLine.rate.toString(), days, p.cycleDays);
      const m = l.machineId ? machines.get(l.machineId) ?? null : null;
      lines.push({
        itemId: raLine.itemId, description: `Rent: ${m?.name ?? raLine.description} Sr. ${m?.serialNumber ?? ''} — ${period} (${days} day${days > 1 ? 's' : ''})`,
        hsn: raLine.hsn ?? RENT_SAC, uom: 'LOT', qty: '1', rate: amount, taxRatePct: raLine.taxRatePct.toString(), machineId: l.machineId, sourceLineId: l.id,
        data: { basis, days, rate: raLine.rate.toString() },
      });
      // minimum hire on the machine's last bill
      if (back && back <= p.to) {
        const total = (Date.parse(`${back}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 864e5 + 1;
        const extra = minimumTopUpDays(total, Number(raD.minDays ?? 0) || null);
        if (extra) lines.push({ itemId: raLine.itemId, description: `Minimum hire of ${raD.minDays} days: ${extra} day(s) not used (Sr. ${m?.serialNumber ?? ''})`, hsn: raLine.hsn ?? RENT_SAC, uom: 'DAY', qty: String(extra), rate: dayRate(basis, raLine.rate.toString()), taxRatePct: raLine.taxRatePct.toString(), machineId: l.machineId });
      }
    }
    const op = str(raD.operatorCharges);
    if (op && dec(op).gt(0) && lines.length) {
      lines.push({ description: `Operator charges — ${period}`, hsn: '998729', uom: 'LOT', qty: '1', rate: rentCharge('MONTH', op, p.days, p.cycleDays), taxRatePct: '18' });
    }
    return lines;
  }

  /** TI from RDC: the next due period (or the one asked for), checked to follow on from what is billed. */
  private async rentLines(tx: Tx, rdc: DocWithLines, input: DocInput) {
    const ra = await this.agreementOf(tx, rdc);
    if (!ra) throw new BusinessError('This dispatch has no rental agreement.');
    const asOf = str(input.fields?.asOf) ?? todayIst();
    const due = await this.dueFor(tx, rdc, asOf);
    const next = due?.periods[0];
    if (!next) {
      throw new BusinessError(due?.returnDate && due.billedUpTo && due.billedUpTo >= due.returnDate
        ? 'All rent up to the return date is already invoiced.'
        : `Nothing is due yet: rent is billed after each period ends${due?.billedUpTo ? ` (billed up to ${formatDate(due.billedUpTo)})` : ''}.`);
    }
    const asked = str(input.fields?.periodFrom);
    if (asked && asked !== next.from) throw new BusinessError(`The next rent period starts on ${formatDate(next.from)}${due!.billedUpTo ? ` (billed up to ${formatDate(due!.billedUpTo)})` : ''}.`);
    const returns = await this.returnsOf(tx, rdc);
    const cycle = (str(dataOf(ra).billingDay) ?? 'MONTH_END') as BillingCycle;
    const full = periodsDue({ start: due!.start, cycle, billedUpTo: due!.billedUpTo, returnDate: due!.returnDate, asOf })[0]!;
    const lines = await this.chargesFor(tx, ra, rdc, returns, due!.start, full);
    if (!lines.length) throw new BusinessError('No machine was on rent in this period.');
    const f = input.fields ?? (input.fields = {});
    delete f.asOf;
    Object.assign(f, { kind: 'RENT', periodFrom: next.from, periodTo: next.to, rdcId: rdc.id, raId: ra.id, finalPeriod: next.final, siteId: rdc.siteId ?? f.siteId });
    if (!f.dueDate) f.dueDate = new Date(Date.parse(`${todayIst()}T00:00:00Z`) + 30 * 864e5).toISOString().slice(0, 10);
    input.lines = lines;
  }

  /** Raise every due rent invoice for one dispatch. Returns the invoices made. */
  private async billRdc(tx: Tx, ctx: Ctx, rdcId: string, asOf: string) {
    await tx.$executeRaw`SELECT 1 FROM "Doc" WHERE id = ${rdcId} FOR UPDATE`;
    const made: { id: string; docNo: string; periodFrom: string; periodTo: string; total: string }[] = [];
    for (let i = 0; i < 24; i++) {
      const rdc = await tx.doc.findUniqueOrThrow({ where: { id: rdcId }, include: { lines: true } });
      const due = await this.dueFor(tx, rdc, asOf);
      if (!due?.periods.length) break;
      const ti = await this.engine.convert(ctx, 'RDC', rdcId, 'TI', { fields: { asOf } }, tx);
      const d = dataOf(ti as unknown as DocWithLines);
      made.push({ id: ti.id, docNo: ti.docNo, periodFrom: String(d.periodFrom), periodTo: String(d.periodTo), total: ti.grandTotal.toString() });
    }
    return made;
  }

  async dueList(ctx: Ctx, asOf = todayIst()) {
    this.engine.assertCan(ctx, 'TI', 'view');
    const rdcs = await this.prisma.doc.findMany({ where: { companyId: ctx.companyId, docType: 'RDC', status: { in: LIVE } }, include: { lines: true }, orderBy: { docDate: 'asc' } });
    const pre = await this.preload(rdcs);
    const rows: (RentDue & { onRent: boolean })[] = [];
    // a few at a time: one dispatch is several small queries
    for (let i = 0; i < rdcs.length; i += 8) {
      const part = await Promise.all(rdcs.slice(i, i + 8).map((r) => this.dueFor(this.prisma, r, asOf, pre)));
      for (const d of part) if (d) rows.push({ ...d, onRent: !d.returnDate });
    }
    return { asOf, rows: rows.filter((r) => r.onRent || r.periods.length), autoSubmit: await this.settings.bool('rent.autoSubmit') };
  }

  /** Raise all due rent invoices of the company. Draft unless `rent.autoSubmit`. */
  async run(ctx: Ctx, asOf = todayIst(), source: 'USER' | 'JOB' = 'USER') {
    this.engine.assertCan(ctx, 'TI', 'create');
    const rdcs = await this.prisma.doc.findMany({ where: { companyId: ctx.companyId, docType: 'RDC', status: { in: LIVE } }, select: { id: true, docNo: true }, orderBy: { docDate: 'asc' } });
    const made: { rdcNo: string; id: string; docNo: string; periodFrom: string; periodTo: string; total: string }[] = [];
    const errors: { rdcNo: string; error: string }[] = [];
    const autoSubmit = await this.settings.bool('rent.autoSubmit');
    for (const r of rdcs) {
      try {
        const out = await this.prisma.$transaction((tx) => this.billRdc(tx, ctx, r.id, asOf), { timeout: 60000 });
        for (const o of out) {
          made.push({ rdcNo: r.docNo, ...o });
          if (autoSubmit) await this.engine.act(ctx, 'TI', o.id, 'submit').catch((e: Error) => errors.push({ rdcNo: r.docNo, error: `${o.docNo}: ${e.message}` }));
        }
      } catch (e) { errors.push({ rdcNo: r.docNo, error: (e as Error).message }); }
    }
    if (made.length) {
      await this.prisma.$transaction((tx) => this.notify.toRoles(tx, ['ACCOUNTS_MANAGER', 'DIRECTOR'], {
        title: `${made.length} rent invoice${made.length > 1 ? 's' : ''} ${autoSubmit ? 'raised' : 'drafted'}`,
        body: made.slice(0, 5).map((m) => `${m.docNo} (${m.rdcNo}) ${formatDate(m.periodFrom)}–${formatDate(m.periodTo)}`).join('\n'),
        href: '/rental/billing', module: 'rental', category: 'RENT_BILLING',
      }, ctx.companyId));
    }
    await this.audit.log({ actorId: ctx.user.id, module: 'rental', action: 'RENT_BILLING_RUN', entityType: 'Company', entityId: ctx.companyId, after: { asOf, source, made: made.map((m) => m.docNo), errors } as Prisma.InputJsonValue });
    return { asOf, made, errors, autoSubmit };
  }

  /** Daily job: for each company, raise due rent invoices as the system administrator. */
  private async tick() {
    const now = new Date();
    const day = todayIst(now);
    const istHour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(now));
    if (this.lastRunDay === day || istHour < 6) return;
    this.lastRunDay = day;
    try {
      const admin = await this.prisma.user.findFirst({ where: { status: 'ACTIVE', role: { code: 'SUPER_ADMIN' } }, include: { role: true } });
      if (!admin) return;
      for (const company of await this.prisma.company.findMany({ where: { isActive: true } })) {
        const ctx: Ctx = { user: { id: admin.id, email: admin.email, roleId: admin.roleId, roleCode: 'SUPER_ADMIN', permissions: [] }, company, companyId: company.id, fy: null };
        const r = await this.run(ctx, day, 'JOB');
        if (r.made.length || r.errors.length) this.log.log(`${company.id}: ${r.made.length} rent invoice(s), ${r.errors.length} error(s)`);
      }
    } catch (e) { this.log.error(`rent billing failed: ${(e as Error).message}`); }
  }

  // ── screens ──────────────────────────────────────────────────────────────
  async availability(ctx: Ctx, from = todayIst(), to?: string) {
    this.engine.assertCan(ctx, 'RA', 'view');
    const machines = await this.prisma.machine.findMany({ where: { ownershipType: 'RENTAL_FLEET', status: { not: 'RETIRED' } }, include: { warehouse: { select: { name: true, kind: true } }, currentCustomer: { select: { companyName: true } } }, orderBy: { equipmentCode: 'asc' } });
    const ras = await this.prisma.doc.findMany({ where: { docType: 'RA', status: { in: ['SUBMITTED', 'APPROVED'] }, OR: [{ stage: null }, { stage: { not: 'RETURNED' } }] }, include: { lines: { select: { machineId: true } } } });
    return machines.map((m) => {
      const bookings = ras.filter((r) => r.lines.some((l) => l.machineId === m.id)).map((r) => ({ id: r.id, docNo: r.docNo, customer: r.partyName, from: String(dataOf(r).startDate), to: str(dataOf(r).endDate), stage: r.stage, companyId: r.companyId }));
      const clash = bookings.find((b) => rangesOverlap({ from, to: to ?? from }, b));
      const issue = rentalDispatchIssue({ serial: m.serialNumber ?? m.equipmentCode, status: m.status, ownershipType: m.ownershipType, warehouseKind: m.warehouse?.kind ?? null });
      return {
        id: m.id, code: m.equipmentCode, serial: m.serialNumber, name: m.name, capacityLph: m.capacityLph, status: m.status, monthlyRate: m.monthlyRate.toString(),
        location: m.warehouse?.name ?? m.currentSiteName ?? m.currentCustomer?.companyName ?? null, customer: m.currentCustomer?.companyName ?? null,
        bookings, free: !clash && !issue, reason: clash ? `Booked on ${clash.docNo}` : issue,
      };
    });
  }

  async agreementSummary(ctx: Ctx, id: string) {
    this.engine.assertCan(ctx, 'RA', 'view');
    const ra = await this.engine.load(this.prisma, ctx, id, 'RA');
    const rdcs = await this.rdcsOfAgreement(this.prisma, ra.id);
    const dispatches = [];
    for (const r of rdcs) {
      const due = await this.dueFor(this.prisma, r, todayIst());
      const returns = await this.returnsOf(this.prisma, r);
      const machines = await this.prisma.machine.findMany({ where: { id: { in: r.lines.map((l) => l.machineId!).filter(Boolean) } }, select: { id: true, serialNumber: true, status: true } });
      dispatches.push({ id: r.id, docNo: r.docNo, start: due?.start, billedUpTo: due?.billedUpTo ?? null, returnDate: due?.returnDate ?? null, duePeriods: due?.periods ?? [], machines: r.lines.map((l) => ({ ...machines.find((m) => m.id === l.machineId), returnedOn: returns.get(l.id) ?? null })) });
    }
    const invoices = await this.prisma.doc.findMany({ where: { docType: 'TI', status: { not: 'CANCELLED' }, data: { path: ['raId'], equals: ra.id } }, select: { id: true, docNo: true, docDate: true, status: true, grandTotal: true, balanceDue: true, data: true }, orderBy: { docDate: 'asc' } });
    const deposits = await this.prisma.doc.findMany({ where: { docType: 'SD', status: { not: 'CANCELLED' }, data: { path: ['raId'], equals: ra.id } }, select: { id: true, docNo: true, docDate: true, status: true, kind: true, data: true }, orderBy: { docDate: 'asc' } });
    return {
      dispatches,
      invoices: invoices.map((i) => ({ id: i.id, docNo: i.docNo, docDate: iso(i.docDate), status: i.status, grandTotal: i.grandTotal.toString(), balanceDue: i.balanceDue.toString(), periodFrom: str(dataOf(i).periodFrom), periodTo: str(dataOf(i).periodTo) })),
      deposits: deposits.map((d) => ({ id: d.id, docNo: d.docNo, docDate: iso(d.docDate), status: d.status, kind: d.kind, amount: String(dataOf(d).amount ?? '0') })),
      depositHeld: await this.depositOf(this.prisma, ra.id),
      depositAgreed: str(dataOf(ra).deposit),
    };
  }
}
