import { Controller, Get, Param, Query } from '@nestjs/common';
import { DOC_TYPES } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentCtx, Secured, type Ctx } from './company-context.js';
import { SearchService } from './search.service.js';
import { DocumentsService } from './documents.service.js';
import { NumberingService } from './numbering.service.js';
import { BusinessError } from './business-error.js';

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
  chain(@Param('type') type: string, @Param('id') id: string) {
    if (!DOC_TYPES[type]) throw new BusinessError(`Unknown document type ${type}.`);
    return this.docs.chain(type, id);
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
