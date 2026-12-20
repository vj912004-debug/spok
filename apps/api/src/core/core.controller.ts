import { Controller, ForbiddenException, Get, Param, Query } from '@nestjs/common';
import { DOC_TYPES, docHref } from '@sumesh/domain';
import { canView, permModule } from './doc-registry.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentCtx, Secured, type Ctx } from './company-context.js';
import { SearchService } from './search.service.js';
import { DocumentsService } from './documents.service.js';
import { NumberingService } from './numbering.service.js';
import { BusinessError, notFound } from './business-error.js';

@Controller()
export class CoreController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly search: SearchService,
    private readonly docs: DocumentsService,
    private readonly numbering: NumberingService,
  ) {}

  /** Working context for the shell: companies the user may use, the current one and its years. */
  @Secured()
  @Get('context')
  async context(@CurrentCtx() ctx: Ctx) {
    const access = await this.prisma.userCompany.findMany({
      where: { userId: ctx.user.id, company: { isActive: true } },
      include: { company: { select: { id: true, code: true, legalName: true, gstin: true, stateName: true } } },
      orderBy: { isDefault: 'desc' },
    });
    let companies = access.map((a) => ({ ...a.company, isDefault: a.isDefault }));
    if (ctx.user.roleCode === 'SUPER_ADMIN') {
      const all = await this.prisma.company.findMany({ where: { isActive: true }, select: { id: true, code: true, legalName: true, gstin: true, stateName: true } });
      for (const c of all) if (!companies.some((x) => x.id === c.id)) companies.push({ ...c, isDefault: false });
    }
    const fys = await this.prisma.financialYear.findMany({ where: { companyId: ctx.companyId }, orderBy: { startDate: 'desc' } });
    return {
      company: { id: ctx.company.id, code: ctx.company.code, legalName: ctx.company.legalName, gstin: ctx.company.gstin, stateCode: ctx.company.stateCode, stateName: ctx.company.stateName, einvoiceApplicable: ctx.company.einvoiceApplicable },
      companies,
      fy: ctx.fy ? { id: ctx.fy.id, code: ctx.fy.code } : null,
      fys: fys.map((f) => ({ id: f.id, code: f.code, isCurrent: f.isCurrent, isClosed: f.isClosed })),
      permissions: ctx.user.permissions,
      roleCode: ctx.user.roleCode,
    };
  }

  @Secured()
  @Get('search')
  find(@CurrentCtx() ctx: Ctx, @Query('q') q = '') {
    return this.search.search(ctx, q);
  }

  @Secured()
  @Get('documents/:type/:id/chain')
  async chain(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string) {
    if (!DOC_TYPES[type]) throw new BusinessError(`Unknown document type ${type}.`);
    if (!canView(ctx.user.permissions, ctx.user.roleCode, type)) throw new ForbiddenException('You cannot view this document.');
    const doc = await this.prisma.doc.findFirst({ where: { id, docType: type, companyId: ctx.companyId }, select: { id: true } });
    if (!doc) throw notFound('Document');
    return this.docs.chain(type, id);
  }

  /** Documents waiting for this user's approval, in the current company. */
  @Secured()
  @Get('approvals/inbox')
  async inbox(@CurrentCtx() ctx: Ctx) {
    const elevated = ['SUPER_ADMIN', 'DIRECTOR'].includes(ctx.user.roleCode);
    const docs = await this.prisma.doc.findMany({
      where: { companyId: ctx.companyId, status: 'SUBMITTED' },
      select: { id: true, docType: true, docNo: true, revision: true, docDate: true, partyName: true, grandTotal: true, submittedAt: true, submittedById: true },
      orderBy: { submittedAt: 'asc' }, take: 300,
    });
    const pend = await this.prisma.approvalDecision.findMany({ where: { documentId: { in: docs.map((d) => d.id) }, decision: 'PENDING' } });
    return docs
      .filter((d) => ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes(`${permModule(d.docType)}:approve`))
      .map((d) => {
        const reasons = pend.filter((p) => p.documentId === d.id);
        const roles = new Set(reasons.flatMap((p) => (p.reason?.match(/\[roles:([^\]]*)\]/)?.[1] ?? '').split(',').filter(Boolean)));
        return { ...d, label: DOC_TYPES[d.docType]?.label, href: docHref(d.docType, d.id), reasons: reasons.map((p) => (p.reason ?? '').replace(/\s*\[roles:[^\]]*\]/, '')), roles: [...roles], mine: d.submittedById === ctx.user.id };
      })
      .filter((d) => elevated || ((!d.roles.length || d.roles.includes(ctx.user.roleCode)) && !d.mine));
  }

  /** Dashboard figures for the current company (more tiles arrive with each module). */
  @Secured('dashboard:view')
  @Get('dashboard/summary')
  async summary(@CurrentCtx() ctx: Ctx) {
    const c = ctx.companyId;
    const today = new Date();
    const fyStart = ctx.fy?.startDate ?? new Date(Date.UTC(today.getUTCMonth() >= 3 ? today.getUTCFullYear() : today.getUTCFullYear() - 1, 3, 1));
    const [byType, machines, sales, receivable, openQuotes] = await Promise.all([
      this.prisma.doc.groupBy({ by: ['docType', 'status'], where: { companyId: c, status: { in: ['DRAFT', 'SUBMITTED', 'APPROVED'] } }, _count: true }),
      this.prisma.machine.groupBy({ by: ['status'], _count: true }),
      this.prisma.doc.aggregate({ where: { companyId: c, docType: 'TI', status: { in: ['APPROVED', 'CLOSED'] }, docDate: { gte: fyStart }, OR: [{ kind: null }, { kind: { notIn: ['OPENING', 'LEGACY'] } }] }, _sum: { taxableTotal: true } }),
      this.prisma.doc.aggregate({ where: { companyId: c, docType: 'TI', status: 'APPROVED' }, _sum: { balanceDue: true } }),
      this.prisma.doc.aggregate({ where: { companyId: c, docType: 'QTN', status: 'APPROVED', convertState: 'NONE', OR: [{ stage: null }, { stage: { notIn: ['REVISED', 'LOST'] } }] }, _sum: { grandTotal: true }, _count: true }),
    ]);
    const visible = byType.filter((r) => canView(ctx.user.permissions, ctx.user.roleCode, r.docType));
    return {
      fy: ctx.fy?.code ?? null,
      salesFy: sales._sum.taxableTotal?.toString() ?? '0',
      receivable: receivable._sum.balanceDue?.toString() ?? '0',
      openQuotes: { count: openQuotes._count, value: openQuotes._sum.grandTotal?.toString() ?? '0' },
      awaitingApproval: visible.filter((r) => r.status === 'SUBMITTED').reduce((n, r) => n + r._count, 0),
      drafts: visible.filter((r) => r.status === 'DRAFT').reduce((n, r) => n + r._count, 0),
      open: visible.map((r) => ({ docType: r.docType, status: r.status, count: r._count })),
      machines: machines.map((m) => ({ status: m.status, count: m._count })),
    };
  }

  @Secured()
  @Get('numbering/preview/:type')
  async preview(@CurrentCtx() ctx: Ctx, @Param('type') type: string) {
    if (!DOC_TYPES[type]) throw new BusinessError(`Unknown document type ${type}.`);
    return { docNo: await this.numbering.preview(ctx.companyId, type) };
  }

  /** The document type registry, for the web app's labels and routes. */
  @Secured()
  @Get('documents/types')
  types() {
    return Object.values(DOC_TYPES);
  }
}
