import { Injectable, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { canMoveJobCard, dec, dispatchSerialIssues, fatResult, warrantyEnd, JC_STAGES } from '@sumesh/domain';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DocEngineService, type DocWithLines } from '../../core/doc-engine.service.js';
import { SettingsService } from '../../core/settings.service.js';
import { StockService } from '../../core/stock.service.js';
import { MachineTimelineService } from '../../core/machine-timeline.service.js';
import { BusinessError } from '../../core/business-error.js';
import { type Ctx } from '../../core/company-context.js';
import { allocateDocumentNo } from '../../common/utils/number-series.js';

type Tx = Prisma.TransactionClient;
type Db = Tx | PrismaService;
const LIVE = ['APPROVED', 'CLOSED'];
const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
const dataOf = (d: { data: Prisma.JsonValue | null }) => ((d.data as Record<string, unknown> | null) ?? {});

/**
 * Phase 4, shop floor to site: job card per machine (stages, material cost, finished-goods receipt),
 * FAT pass / fail against the configured limits, test certificate only after a passed FAT,
 * packing list per machine, delivery challan with serial checks, installation & commissioning
 * (warranty from the commissioning date). Every step writes the machine timeline.
 */
@Injectable()
export class ProductionService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: DocEngineService,
    private readonly settings: SettingsService,
    private readonly stock: StockService,
    private readonly timeline: MachineTimelineService,
  ) {}

  onModuleInit() {
    this.engine.register('JC', {
      mapConvert: async (tx, ctx, src, target, input) => {
        if (target !== 'JC' || src.docType !== 'SO') return;
        const f = input.fields ?? (input.fields = {});
        const asked = f.soLineId as string | undefined;
        delete f.soLineId;
        const candidates = [];
        for (const l of src.lines) {
          if (!l.itemId) continue;
          const p = await tx.product.findUnique({ where: { id: l.itemId }, select: { productType: true } });
          if (p?.productType === 'FINISHED') candidates.push(l);
        }
        const line = asked ? candidates.find((l) => l.id === asked) : undefined;
        let pick = line;
        if (!pick) {
          for (const l of candidates) {
            if (dec(await this.jobCardsFor(tx, l.id)).lt(dec(l.qty))) { pick = l; break; }
          }
        }
        if (asked && !line) throw new BusinessError('That order line is not a finished machine.');
        if (!pick) throw new BusinessError(candidates.length ? 'Every machine on this order already has a job card.' : 'This order has no finished-machine line to build.');
        if (dec(await this.jobCardsFor(tx, pick.id)).gte(dec(pick.qty))) throw new BusinessError(`All ${pick.qty} machine(s) of "${pick.description}" already have job cards.`);
        f.modelName ??= pick.description;
        if (!f.dueDate) f.dueDate = (dataOf(src).deliveryDate as string | undefined) ?? iso(src.dueDate) ?? iso(new Date(Date.now() + 30 * 864e5));
        if (!f.machineId) {
          f.machineId = (await this.registerMachine(tx, ctx, pick.itemId!, pick.description, src.customerId)).id;
          f.registeredByJc = true;
        } else {
          const busy = await tx.doc.findFirst({ where: { docType: 'JC', machineId: String(f.machineId), status: { not: 'CANCELLED' } } });
          if (busy) throw new BusinessError(`That machine already has job card ${busy.docNo}.`);
        }
        input.fields = { ...f, soLineId: pick.id, productId: pick.itemId };
      },
      onApproved: async (tx, ctx, doc) => {
        if (doc.machineId) await this.timeline.record(tx, doc.machineId, { eventType: 'STATUS', title: `Job card ${doc.docNo} released to the shop floor`, docType: 'JC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        if (!doc.stage) await this.engine.setStage(tx, ctx, doc, 'PLANNED');
      },
      onCancelled: async (tx, ctx, doc) => {
        if (!doc.machineId) return;
        const fat = await tx.doc.findFirst({ where: { docType: { in: ['FAT', 'DC'] }, machineId: doc.machineId, status: { in: [...LIVE, 'SUBMITTED'] } } });
        if (fat) throw new BusinessError(`Cancel ${fat.docNo} first: it is based on this machine.`);
        const m = await tx.machine.findUnique({ where: { id: doc.machineId } });
        if (m && m.status === 'RESERVED' && dataOf(doc).registeredByJc) {
          await tx.machine.update({ where: { id: m.id }, data: { status: 'RETIRED', warehouseId: null, notes: `${m.notes ?? ''}\nJob card ${doc.docNo} cancelled.`.trim() } });
        }
        await this.timeline.record(tx, doc.machineId, { eventType: 'STATUS', title: `Job card ${doc.docNo} cancelled`, detail: doc.cancelReason, docType: 'JC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
    });

    this.engine.register('FAT', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (target === 'FAT' && src.docType === 'JC') {
          if (src.stage !== 'COMPLETED') throw new BusinessError('Complete the job card (all stages) before the FAT.');
          input.fields = { ...(input.fields ?? {}), jcId: src.id };
        }
      },
      onSubmit: async (tx, _ctx, doc) => {
        const r = await this.evaluateFat(tx, doc);
        await tx.doc.update({ where: { id: doc.id }, data: { data: { ...dataOf(doc), result: r } as Prisma.InputJsonValue } });
      },
      onApproved: async (tx, ctx, doc) => {
        const r = await this.evaluateFat(tx, doc);
        await this.engine.setStage(tx, ctx, doc, r.pass ? 'PASS' : 'FAIL', { result: r });
        if (doc.machineId) {
          await this.timeline.record(tx, doc.machineId, { eventType: 'FAT', title: `FAT ${r.pass ? 'passed' : 'FAILED'} (${doc.docNo})`, detail: r.summary, docType: 'FAT', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id, metadata: r as unknown as Prisma.InputJsonValue });
        }
      },
    });

    this.engine.register('RWK', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (target === 'RWK' && src.docType === 'FAT') input.fields = { ...(input.fields ?? {}), stage: 'TESTING', defect: (input.fields?.defect as string) ?? `FAT ${src.docNo}: ${String((dataOf(src).result as { summary?: string } | undefined)?.summary ?? 'failed')}` };
      },
      onApproved: async (tx, ctx, doc) => {
        if (doc.machineId) await this.timeline.record(tx, doc.machineId, { eventType: 'NOTE', title: `Rework ${doc.docNo}`, detail: String(dataOf(doc).defect ?? ''), docType: 'RWK', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
    });

    this.engine.register('TC', {
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (target !== 'TC' || src.docType !== 'FAT') return;
        if (src.stage !== 'PASS') throw new BusinessError(`FAT ${src.docNo} did not pass. Raise a rework note, then a fresh FAT from the job card.`);
        input.fields = { warrantyMonths: 12, ...(input.fields ?? {}), fatId: src.id };
      },
      onSubmit: async (tx, _ctx, doc) => {
        if (!doc.machineId) throw new BusinessError('Choose the machine.');
        if (!(await this.passedFat(tx, doc.machineId))) throw new BusinessError('This machine has no passed FAT. A test certificate needs one.');
      },
      onApproved: async (tx, ctx, doc) => {
        const months = Number(dataOf(doc).warrantyMonths ?? 12);
        await tx.machine.update({ where: { id: doc.machineId! }, data: { warrantyMonths: months } });
        await this.timeline.record(tx, doc.machineId!, { eventType: 'NOTE', title: `Test certificate ${doc.docNo} issued (warranty ${months} months)`, docType: 'TC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
    });

    this.engine.register('PL', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'PL' || src.docType !== 'TC' || !src.machineId) return;
        const jc = await tx.doc.findFirst({ where: { docType: 'JC', machineId: src.machineId, status: { in: LIVE } }, orderBy: { createdAt: 'desc' } });
        const soLineId = jc ? (dataOf(jc).soLineId as string | undefined) : undefined;
        const soLine = soLineId ? await tx.docLine.findUnique({ where: { id: soLineId } }) : null;
        const m = await tx.machine.findUniqueOrThrow({ where: { id: src.machineId } });
        const itemId = soLine?.itemId ?? m.productId;
        input.lines = [{
          itemId, description: `${soLine?.description ?? m.name} — Sr. no. ${m.serialNumber ?? m.equipmentCode}`, uom: soLine?.uom ?? 'NOS',
          qty: '1', rate: soLine?.rate.toString() ?? '0', discountPct: soLine?.discountPct.toString() ?? '0', taxRatePct: 0,
          hsn: soLine?.hsn ?? null, machineId: m.id, serialNo: m.serialNumber, sourceLineId: soLine?.id ?? null, data: { boxNo: '1' },
        }];
      },
    });

    this.engine.register('DC', {
      beforeSave: async (tx, _ctx, _type, input) => {
        const f = input.fields ?? (input.fields = {});
        if (!f.warehouseId) { const fg = await this.fgStore(tx); if (fg) f.warehouseId = fg; }
        for (const l of input.lines ?? []) {
          const mid = l.machineId ?? (l.data?.machineId as string | undefined);
          if (mid && !l.serialNo) l.serialNo = (await tx.machine.findUnique({ where: { id: mid }, select: { serialNumber: true } }))?.serialNumber ?? null;
        }
      },
      onSubmit: (tx, _ctx, doc) => this.checkDispatch(tx, doc),
      onApproved: async (tx, ctx, doc) => {
        for (const l of doc.lines) {
          if (!l.machineId) continue;
          const site = doc.siteId ? await tx.customerSite.findUnique({ where: { id: doc.siteId } }) : null;
          await tx.machine.update({ where: { id: l.machineId }, data: { status: 'DISPATCHED', currentCustomerId: doc.customerId, warehouseId: null, ownershipType: 'SOLD', currentSiteName: site ? [site.name, site.city].filter(Boolean).join(', ') : null } });
          await this.timeline.record(tx, l.machineId, { eventType: 'DISPATCHED', title: `Dispatched to ${doc.partyName ?? 'customer'} (${doc.docNo})`, detail: [dataOf(doc).vehicleNo && `Vehicle ${dataOf(doc).vehicleNo}`, dataOf(doc).lrNo && `LR ${dataOf(doc).lrNo}`].filter(Boolean).join(' · ') || null, docType: 'DC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
      },
      onCancelled: async (tx, ctx, doc, wasApproved) => {
        if (!wasApproved) return;
        for (const l of doc.lines) {
          if (!l.machineId) continue;
          const later = await tx.doc.findFirst({ where: { docType: 'ICR', machineId: l.machineId, status: { in: LIVE } } });
          if (later) throw new BusinessError(`Cancel installation report ${later.docNo} first.`);
          await tx.machine.update({ where: { id: l.machineId }, data: { status: 'RESERVED', warehouseId: doc.warehouseId, currentSiteName: null } });
          await this.timeline.record(tx, l.machineId, { eventType: 'STATUS', title: `Dispatch ${doc.docNo} cancelled — back in store`, detail: doc.cancelReason, docType: 'DC', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
        }
      },
    });

    this.engine.register('ICR', {
      mapConvert: async (tx, _ctx, src, target, input) => {
        if (target !== 'ICR') return;
        const f = input.fields ?? (input.fields = {});
        const mid = (f.machineId as string | undefined) ?? src.machineId ?? src.lines.find((l) => l.machineId)?.machineId;
        if (!mid) throw new BusinessError('This invoice has no machine serial; choose the machine on the installation report.');
        f.machineId = mid;
        const m = await tx.machine.findUnique({ where: { id: mid }, select: { warrantyMonths: true } });
        f.warrantyMonths ??= m?.warrantyMonths ?? 12;
      },
      onSubmit: async (tx, _ctx, doc) => {
        const d = dataOf(doc);
        if (!doc.machineId) throw new BusinessError('Choose the machine.');
        if (String(d.commissionedOn ?? '') < String(d.installedOn ?? '')) throw new BusinessError('Commissioning cannot be before installation.');
        const m = await tx.machine.findUniqueOrThrow({ where: { id: doc.machineId } });
        if (m.currentCustomerId && doc.customerId && m.currentCustomerId !== doc.customerId) throw new BusinessError(`Machine ${m.serialNumber} was dispatched to another customer.`);
        const done = await tx.doc.findFirst({ where: { docType: 'ICR', machineId: doc.machineId, status: { in: LIVE }, id: { not: doc.id } } });
        if (done) throw new BusinessError(`Machine ${m.serialNumber} is already commissioned (${done.docNo}).`);
      },
      onApproved: async (tx, ctx, doc) => {
        const d = dataOf(doc);
        const start = String(d.commissionedOn);
        const months = Number(d.warrantyMonths ?? 12);
        const end = warrantyEnd(start, months);
        const site = doc.siteId ? await tx.customerSite.findUnique({ where: { id: doc.siteId } }) : null;
        await tx.machine.update({
          where: { id: doc.machineId! },
          data: {
            status: 'SOLD_INSTALLED', ownershipType: 'SOLD', currentCustomerId: doc.customerId, installedAt: new Date(`${String(d.installedOn)}T00:00:00Z`),
            warrantyStart: new Date(`${start}T00:00:00Z`), warrantyEnd: new Date(`${end}T00:00:00Z`), warrantyMonths: months,
            ...(site ? { currentSiteName: [site.name, site.city].filter(Boolean).join(', ') } : {}),
          },
        });
        await this.timeline.record(tx, doc.machineId!, { eventType: 'INSTALLED', title: `Installed & commissioned (${doc.docNo})`, detail: `Warranty ${start.split('-').reverse().join('-')} to ${end.split('-').reverse().join('-')}`, docType: 'ICR', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
      onCancelled: async (tx, ctx, doc, wasApproved) => {
        if (!wasApproved || !doc.machineId) return;
        await tx.machine.update({ where: { id: doc.machineId }, data: { status: 'DISPATCHED', installedAt: null, warrantyStart: null, warrantyEnd: null } });
        await this.timeline.record(tx, doc.machineId, { eventType: 'STATUS', title: `Installation report ${doc.docNo} cancelled`, detail: doc.cancelReason, docType: 'ICR', docId: doc.id, docNo: doc.docNo, actorId: ctx.user.id });
      },
    });
  }

  // ── job card ─────────────────────────────────────────────────────────────
  private async jobCardsFor(tx: Db, soLineId: string) {
    return tx.doc.count({ where: { docType: 'JC', status: { not: 'CANCELLED' }, data: { path: ['soLineId'], equals: soLineId } } });
  }

  private async registerMachine(tx: Tx, ctx: Ctx, productId: string, description: string, customerId: string | null) {
    const p = await tx.product.findUniqueOrThrow({ where: { id: productId } });
    const code = await allocateDocumentNo(tx, 'EQUIPMENT');
    const now = new Date();
    const yymm = `${String(now.getUTCFullYear()).slice(2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    let serial = `SP-${yymm}-${code.replace(/\D/g, '').slice(-4).padStart(4, '0')}`;
    if (await tx.machine.findUnique({ where: { serialNumber: serial } })) serial = `${serial}-${Date.now() % 1000}`;
    const lph = Number(String(p.capacity ?? '').replace(/[^0-9]/g, '')) || null;
    const m = await tx.machine.create({
      data: {
        equipmentCode: code, name: p.name ?? description, model: p.productCode, serialNumber: serial, productId, category: 'Transformer oil filtration',
        status: 'RESERVED', ownershipType: 'COMPANY_STOCK', yearOfMfg: now.getUTCFullYear(), capacityLph: lph, currentCustomerId: customerId,
        manufacturer: 'Sumesh Petroleum', warehouseId: (await this.wipStore(tx)) ?? null,
      },
    });
    await this.timeline.record(tx, m.id, { eventType: 'REGISTERED', title: `Serial ${serial} allotted for production`, actorId: ctx.user.id });
    return m;
  }

  /** Move a released job card to its next stage. COMPLETED receives the machine into finished goods at material cost. */
  async moveStage(ctx: Ctx, id: string, stage: string) {
    this.engine.assertCan(ctx, 'JC', 'edit');
    return this.prisma.$transaction(async (tx) => {
      const jc = await this.engine.load(tx, ctx, id, 'JC');
      if (jc.status !== 'APPROVED') throw new BusinessError('Approve (release) the job card before moving it through the stages.');
      const ok = canMoveJobCard(jc.stage, stage);
      if (!ok.ok) throw new BusinessError(ok.reason!);
      const d = dataOf(jc);
      const history = [...((d.stageLog as unknown[]) ?? []), { stage, at: new Date().toISOString(), by: ctx.user.email }];
      let cost: string | null = null;
      if (stage === 'COMPLETED') {
        cost = (await this.materialCost(tx, jc)).toFixed(2);
        const fg = await this.fgStore(tx);
        const productId = (d.productId as string | undefined) ?? (jc.machineId ? (await tx.machine.findUnique({ where: { id: jc.machineId } }))?.productId : null);
        const m = jc.machineId ? await tx.machine.findUnique({ where: { id: jc.machineId } }) : null;
        if (productId && fg) {
          await this.stock.move(tx, { companyId: ctx.companyId, itemId: productId, warehouseId: fg, date: new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`), qty: 1, rate: cost, docId: jc.id, docType: 'JC', docNo: jc.docNo, serialNo: m?.serialNumber ?? undefined });
        }
        if (m) {
          await tx.machine.update({ where: { id: m.id }, data: { warehouseId: fg ?? m.warehouseId, originalCost: cost, bookValue: cost } });
          await this.timeline.record(tx, m.id, { eventType: 'BUILT', title: `Built (${jc.docNo}) — material cost recorded`, docType: 'JC', docId: jc.id, docNo: jc.docNo, actorId: ctx.user.id, amountKind: 'COST', amount: cost });
        }
      } else if (jc.machineId) {
        await this.timeline.record(tx, jc.machineId, { eventType: 'STATUS', title: `Production stage: ${stage[0] + stage.slice(1).toLowerCase()}`, docType: 'JC', docId: jc.id, docNo: jc.docNo, actorId: ctx.user.id });
      }
      await this.engine.setStage(tx, ctx, jc, stage, { stageLog: history, ...(cost ? { materialCost: cost, completedOn: new Date().toISOString().slice(0, 10) } : {}) });
      return { stage, materialCost: cost };
    });
  }

  /** Material issued (less returned) against the job card's machine, at stock value. */
  private async materialCost(db: Db, jc: DocWithLines) {
    if (!jc.machineId) return dec(0);
    const docs = await db.doc.findMany({ where: { companyId: jc.companyId, docType: { in: ['MIS', 'MRN'] }, status: { in: LIVE }, OR: [{ machineId: jc.machineId }, { lines: { some: { machineId: jc.machineId } } }] }, select: { id: true } });
    if (!docs.length) return dec(0);
    const moves = await db.stockMove.findMany({ where: { docId: { in: docs.map((d) => d.id) } }, select: { qtyIn: true, qtyOut: true, value: true } });
    return moves.reduce((s, m) => (dec(m.qtyOut).gt(0) ? s.add(dec(m.value).abs()) : s.sub(dec(m.value).abs())), dec(0));
  }

  async jobCard(ctx: Ctx, id: string) {
    this.engine.assertCan(ctx, 'JC', 'view');
    const jc = await this.engine.load(this.prisma, ctx, id, 'JC');
    const d = dataOf(jc);
    const issues = jc.machineId
      ? await this.prisma.doc.findMany({ where: { companyId: ctx.companyId, docType: { in: ['MIS', 'MRN'] }, status: { not: 'CANCELLED' }, OR: [{ machineId: jc.machineId }, { lines: { some: { machineId: jc.machineId } } }] }, select: { id: true, docType: true, docNo: true, docDate: true, status: true }, orderBy: { docDate: 'asc' } })
      : [];
    const fats = jc.machineId ? await this.prisma.doc.findMany({ where: { docType: 'FAT', machineId: jc.machineId, status: { not: 'CANCELLED' } }, select: { id: true, docNo: true, status: true, stage: true, docDate: true }, orderBy: { createdAt: 'asc' } }) : [];
    const budget = d.quotedCost != null && d.quotedCost !== '' ? dec(String(d.quotedCost)) : null;
    const cost = await this.materialCost(this.prisma, jc);
    return {
      stages: JC_STAGES, stage: jc.stage ?? (jc.status === 'APPROVED' ? 'PLANNED' : null), stageLog: d.stageLog ?? [],
      materialCost: cost.toFixed(2), budget: budget?.toFixed(2) ?? null, overBudget: budget ? cost.gt(budget) : false,
      issues: issues.map((i) => ({ ...i, docDate: iso(i.docDate) })), fats: fats.map((f) => ({ ...f, docDate: iso(f.docDate) })),
      machine: jc.machineId ? await this.prisma.machine.findUnique({ where: { id: jc.machineId }, select: { id: true, equipmentCode: true, serialNumber: true, status: true, name: true } }) : null,
    };
  }

  // ── FAT / dispatch ──────────────────────────────────────────────────────
  private async evaluateFat(db: Db, doc: DocWithLines) {
    const d = dataOf(doc);
    const m = doc.machineId ? await db.machine.findUnique({ where: { id: doc.machineId }, select: { capacityLph: true } }) : null;
    const limits = {
      bdvMinKv: await this.settings.get('oil.bdvMinKv'), ppmMax: await this.settings.get('oil.ppmMax'),
      vacuumMaxMbar: await this.settings.get('fat.vacuumMaxMbar'), flowMinPct: await this.settings.get('fat.flowMinPct'), ratedLph: m?.capacityLph ?? undefined,
    };
    try {
      return fatResult({ vacuumMbar: d.vacuumMbar as string, flowLph: d.flowLph as string, outletBdvKv: d.outletBdvKv as string, outletPpm: d.outletPpm as string, heaterOk: !!d.heaterOk }, limits);
    } catch (e) { throw new BusinessError((e as Error).message); }
  }

  private async passedFat(db: Db, machineId: string) {
    const last = await db.doc.findFirst({ where: { docType: 'FAT', machineId, status: { in: LIVE } }, orderBy: [{ approvedAt: 'desc' }, { createdAt: 'desc' }] });
    return last?.stage === 'PASS' ? last : null;
  }

  private async checkDispatch(tx: Tx, doc: DocWithLines) {
    const lines = [];
    for (const l of doc.lines) {
      const p = l.itemId ? await tx.product.findUnique({ where: { id: l.itemId }, select: { productType: true } }) : null;
      lines.push({ lineNo: l.lineNo, isMachine: p?.productType === 'FINISHED', machineId: l.machineId, qty: l.qty.toString(), description: l.description });
    }
    const issues = dispatchSerialIssues(lines);
    if (issues.length) throw new BusinessError(issues.join(' '));
    for (const l of doc.lines) {
      if (!l.machineId) continue;
      const m = await tx.machine.findUniqueOrThrow({ where: { id: l.machineId } });
      if (['DISPATCHED', 'SOLD_INSTALLED', 'RENTED', 'AT_CUSTOMER_SITE', 'RETIRED'].includes(m.status)) throw new BusinessError(`Machine ${m.serialNumber} is ${m.status.replace(/_/g, ' ').toLowerCase()} and cannot be dispatched.`);
      if (m.ownershipType !== 'RENTAL_FLEET' && !(await this.passedFat(tx, m.id))) throw new BusinessError(`Machine ${m.serialNumber} has no passed FAT. Dispatch needs a passed FAT.`);
      const other = await tx.doc.findFirst({ where: { docType: 'DC', status: { in: [...LIVE, 'SUBMITTED'] }, id: { not: doc.id }, lines: { some: { machineId: m.id } } } });
      if (other) throw new BusinessError(`Machine ${m.serialNumber} is already on delivery challan ${other.docNo}.`);
    }
  }

  private async fgStore(db: Db) {
    return (await db.warehouse.findFirst({ where: { kind: { in: ['FG', 'FINISHED_GOODS'] }, isActive: true }, orderBy: { code: 'asc' } }))?.id ?? null;
  }
  private async wipStore(db: Db) {
    return (await db.warehouse.findFirst({ where: { kind: 'WIP', isActive: true }, orderBy: { code: 'asc' } }))?.id ?? null;
  }
}
