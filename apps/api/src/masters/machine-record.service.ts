import { Injectable } from '@nestjs/common';
import { dec, money2 } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { assertPerm, type Ctx } from '../core/company-context.js';
import { notFound } from '../core/business-error.js';

/**
 * The machine record: one serial's whole life — build, FAT, sale, install,
 * warranty/AMC, rentals, service, oil tests — with revenue and cost totals.
 */
@Injectable()
export class MachineRecordService {
  constructor(private readonly prisma: PrismaService) {}

  async bySerial(ctx: Ctx, serial: string) {
    assertPerm(ctx, 'machines:view');
    const m = await this.prisma.machine.findFirst({
      where: { OR: [{ serialNumber: { equals: serial.trim(), mode: 'insensitive' } }, { equipmentCode: serial.trim() }, { qrCode: serial.trim() }] },
      select: { id: true, serialNumber: true, equipmentCode: true, name: true },
    });
    if (!m) throw notFound(`Machine with serial ${serial}`);
    return m;
  }

  async record(ctx: Ctx, id: string) {
    assertPerm(ctx, 'machines:view');
    const m = await this.prisma.machine.findUnique({
      where: { id },
      include: {
        product: { select: { id: true, name: true, productCode: true } },
        currentCustomer: { select: { id: true, companyName: true, customerCode: true } },
        warehouse: { select: { id: true, name: true, kind: true } },
        events: { orderBy: { occurredAt: 'desc' }, take: 500 },
      },
    });
    if (!m) throw notFound('Machine');
    const lineDocIds = (await this.prisma.docLine.findMany({ where: { machineId: id }, select: { docId: true }, distinct: ['docId'] })).map((l) => l.docId);
    const docs = await this.prisma.doc.findMany({
      where: { OR: [{ machineId: id }, { id: { in: lineDocIds } }], companyId: ctx.companyId },
      select: { id: true, docType: true, docNo: true, revision: true, docDate: true, status: true, partyName: true, grandTotal: true, data: true },
      orderBy: { docDate: 'desc' }, take: 300,
    });
    const today = new Date();
    const warrantyActive = !!m.warrantyEnd && m.warrantyEnd >= today && (!m.warrantyStart || m.warrantyStart <= today);
    const amc = docs.find((d) => d.docType === 'AMC' && d.status === 'APPROVED' && (() => {
      const data = (d.data ?? {}) as Record<string, string>;
      const from = data.startDate ?? data.periodFrom, to = data.endDate ?? data.periodTo;
      return (!from || new Date(from) <= today) && (!to || new Date(`${to}T23:59:59Z`) >= today);
    })());
    let revenue = dec(0), cost = dec(0);
    for (const e of m.events) {
      if (!e.amount) continue;
      if (e.amountKind === 'REVENUE') revenue = revenue.add(dec(e.amount.toString()));
      if (e.amountKind === 'COST') cost = cost.add(dec(e.amount.toString()));
    }
    const lastOil = docs.find((d) => d.docType === 'OTR' && d.status !== 'CANCELLED');
    const openService = docs.filter((d) => ['SQ', 'SVR'].includes(d.docType) && ['DRAFT', 'SUBMITTED', 'APPROVED'].includes(d.status)).length;
    return {
      machine: m,
      coverage: {
        warranty: warrantyActive ? 'ACTIVE' : m.warrantyEnd ? 'EXPIRED' : 'NONE',
        warrantyEnd: m.warrantyEnd,
        amc: amc ? { id: amc.id, docNo: amc.docNo, to: ((amc.data ?? {}) as Record<string, string>).endDate ?? ((amc.data ?? {}) as Record<string, string>).periodTo ?? null } : null,
      },
      totals: { revenue: money2(revenue), cost: money2(cost), margin: money2(revenue.sub(cost)) },
      openService,
      lastOilTest: lastOil ? { id: lastOil.id, docNo: lastOil.docNo, date: lastOil.docDate, data: lastOil.data } : null,
      docs,
    };
  }
}
