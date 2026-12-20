import {
  applyDecorators,
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UseGuards,
} from '@nestjs/common';
import type { Company, FinancialYear } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';

/** Header the web app sends with the company (GSTIN) the user is working in. */
export const COMPANY_HEADER = 'x-company-id';

export type Ctx = {
  user: AuthUser;
  company: Company;
  companyId: string;
  /** Current financial year of the company (documents still pick their FY from their date). */
  fy: FinancialYear | null;
};

type Req = { user?: AuthUser; headers: Record<string, string | string[] | undefined>; ctx?: Ctx };

/**
 * Resolves the working company for the request: the X-Company-Id header if the
 * user has access to it, otherwise the user's default company. Super admins
 * may work in any active company.
 */
@Injectable()
export class CompanyGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Req>();
    const user = req.user;
    if (!user) throw new ForbiddenException('Authentication required');
    const asked = req.headers[COMPANY_HEADER];
    const askedId = Array.isArray(asked) ? asked[0] : asked;

    const access = await this.prisma.userCompany.findMany({
      where: { userId: user.id, company: { isActive: true } },
      include: { company: true },
      orderBy: { isDefault: 'desc' },
    });
    let company: Company | null = null;
    if (askedId) {
      company = access.find((a) => a.companyId === askedId)?.company ?? null;
      if (!company && user.roleCode === 'SUPER_ADMIN') {
        company = await this.prisma.company.findFirst({ where: { id: askedId, isActive: true } });
      }
      if (!company) throw new ForbiddenException('You do not have access to that company.');
    } else {
      company =
        access[0]?.company ??
        (user.roleCode === 'SUPER_ADMIN'
          ? await this.prisma.company.findFirst({ where: { isActive: true }, orderBy: { isDefault: 'desc' } })
          : null);
      if (!company) throw new ForbiddenException('Your login is not linked to any company. Ask an administrator.');
    }
    const fy = await this.prisma.financialYear.findFirst({
      where: { companyId: company.id },
      orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
    });
    req.ctx = { user, company, companyId: company.id, fy };
    return true;
  }
}

/** JWT + permission check + company context in one decorator. */
export function Secured(...permissions: string[]) {
  return applyDecorators(
    UseGuards(JwtAuthGuard, PermissionsGuard, CompanyGuard),
    ...(permissions.length ? [RequirePermissions(...permissions)] : []),
  );
}

export const CurrentCtx = createParamDecorator((_d: unknown, ctx: ExecutionContext): Ctx => {
  const req = ctx.switchToHttp().getRequest<Req>();
  if (!req.ctx) throw new ForbiddenException('Company context missing');
  return req.ctx;
});

/** True if the user holds `module:action` (super admins hold everything). */
export function hasPerm(ctx: { user: AuthUser }, code: string) {
  return ctx.user.roleCode === 'SUPER_ADMIN' || ctx.user.permissions.includes(code);
}
export function assertPerm(ctx: { user: AuthUser }, code: string) {
  if (!hasPerm(ctx, code)) throw new ForbiddenException(`Your role does not allow this (needs ${code}).`);
}
