import { Injectable } from '@nestjs/common';
import { DOC_TYPES, docHref } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { canView } from './doc-registry.js';
import type { Ctx } from './company-context.js';

export type SearchHit = { kind: string; label: string; sub?: string | null; href: string };

const can = (ctx: Ctx, module: string) =>
  ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes(`${module}:view`);

/**
 * Global search for the Ctrl+K palette: customers, vendors, items, machine
 * serials and any document number, limited to what the user may view.
 * Documents are searched in the working company only; masters are shared.
 */
@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(ctx: Ctx, raw: string): Promise<SearchHit[]> {
    const q = raw.trim();
    if (q.length < 2) return [];
    const ci = { contains: q, mode: 'insensitive' as const };
    const jobs: Promise<SearchHit[]>[] = [];

    if (can(ctx, 'customers')) {
      jobs.push(this.prisma.customer.findMany({
        where: { OR: [{ companyName: ci }, { customerCode: ci }, { gstin: ci }, { phone: ci }] },
        select: { id: true, companyName: true, customerCode: true, billingCity: true }, take: 6,
      }).then((r) => r.map((c) => ({ kind: 'Customer', label: c.companyName, sub: [c.customerCode, c.billingCity].filter(Boolean).join(' · '), href: `/masters/customers/${c.id}` }))));
    }
    if (can(ctx, 'vendors')) {
      jobs.push(this.prisma.vendor.findMany({
        where: { OR: [{ companyName: ci }, { vendorCode: ci }, { gstin: ci }, { phone: ci }] },
        select: { id: true, companyName: true, vendorCode: true, city: true }, take: 5,
      }).then((r) => r.map((v) => ({ kind: 'Vendor', label: v.companyName, sub: [v.vendorCode, v.city].filter(Boolean).join(' · '), href: `/masters/vendors/${v.id}` }))));
    }
    if (can(ctx, 'products')) {
      jobs.push(this.prisma.product.findMany({
        where: { OR: [{ name: ci }, { productCode: ci }, { sku: ci }, { modelNumber: ci }] },
        select: { id: true, name: true, productCode: true, productType: true }, take: 6,
      }).then((r) => r.map((p) => ({ kind: 'Item', label: p.name, sub: [p.productCode, p.productType].filter(Boolean).join(' · '), href: `/masters/items/${p.id}` }))));
    }
    if (can(ctx, 'machines') || can(ctx, 'rental') || can(ctx, 'service')) {
      jobs.push(this.prisma.machine.findMany({
        where: { OR: [{ serialNumber: ci }, { equipmentCode: ci }, { name: ci }, { model: ci }] },
        select: { id: true, name: true, serialNumber: true, equipmentCode: true, status: true }, take: 6,
      }).then((r) => r.map((m) => ({ kind: 'Machine', label: `${m.serialNumber ?? m.equipmentCode} · ${m.name}`, sub: m.status, href: `/machines/${m.id}` }))));
    }
    const viewable = Object.keys(DOC_TYPES).filter((t) => canView(ctx.user.permissions, ctx.user.roleCode, t));
    if (viewable.length) {
      jobs.push(this.prisma.doc.findMany({
        where: { companyId: ctx.companyId, docType: { in: viewable }, OR: [{ docNo: ci }, { partyName: ci }, { refNo: ci }] },
        select: { id: true, docType: true, docNo: true, revision: true, partyName: true, status: true },
        orderBy: { createdAt: 'desc' },
        take: 12,
      }).then((r) => r.map((d) => ({
        kind: DOC_TYPES[d.docType]?.label ?? d.docType,
        label: d.revision ? `${d.docNo}-R${d.revision}` : d.docNo,
        sub: [d.partyName, d.status].filter(Boolean).join(' · '),
        href: docHref(d.docType, d.id),
      }))));
    }
    const results = await Promise.allSettled(jobs);
    return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])).slice(0, 40);
  }
}
