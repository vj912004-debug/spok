import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { DOC_TYPES, validateGstin, GST_STATES, validatePattern, fyCode } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CurrentCtx, Secured, type Ctx } from '../core/company-context.js';
import { BusinessError, notFound } from '../core/business-error.js';
import { SETTING_DEFAULTS, SettingsService, type SettingKey } from '../core/settings.service.js';
import { NumberingService } from '../core/numbering.service.js';

class CompanyDto {
  @IsOptional() @IsString() @MaxLength(200) legalName?: string;
  @IsOptional() @IsString() @MaxLength(200) tradeName?: string;
  @IsOptional() @IsString() @MaxLength(21) cin?: string;
  @IsOptional() @IsString() @MaxLength(200) addressLine1?: string;
  @IsOptional() @IsString() @MaxLength(200) addressLine2?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @Matches(/^[1-9]\d{5}$/) pincode?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(120) email?: string;
  @IsOptional() @IsString() @MaxLength(200) website?: string;
  @IsOptional() @IsString() @MaxLength(120) bankName?: string;
  @IsOptional() @IsString() @MaxLength(40) bankAccountNo?: string;
  @IsOptional() @Matches(/^[A-Z]{4}0[A-Z0-9]{6}$/) bankIfsc?: string;
  @IsOptional() @IsString() @MaxLength(120) bankBranch?: string;
  @IsOptional() @IsBoolean() einvoiceApplicable?: boolean;
  @IsOptional() @IsString() @MaxLength(400) letterheadFooter?: string;
}
class NewCompanyDto extends CompanyDto {
  @IsString() @MaxLength(6) @Matches(/^[A-Z0-9]{2,6}$/) code!: string;
  @IsString() gstin!: string;
}
class SeriesDto {
  @IsOptional() @IsString() @MaxLength(10) @Matches(/^[A-Z0-9-]+$/) prefix?: string;
  @IsOptional() @IsString() @MaxLength(60) pattern?: string;
  @IsOptional() @IsInt() @Min(2) @Max(8) padding?: number;
  /** only allowed to move forward, never back (to avoid duplicate numbers) */
  @IsOptional() @IsInt() @Min(0) lastValue?: number;
}
class FyDto {
  @Matches(/^\d{4}$/) startYear!: string;
}
class RuleDto {
  @IsString() value!: string;
}
class TermsDto {
  @IsString() @MaxLength(30) code!: string;
  @IsString() @MaxLength(120) name!: string;
  @IsOptional() @IsString() @MaxLength(10) docType?: string;
  @IsString() @MaxLength(8000) body!: string;
  @IsOptional() @IsBoolean() isDefault?: boolean;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsBoolean() allCompanies?: boolean;
}
class UserCompaniesDto {
  @IsArray() @ArrayMaxSize(10) @IsString({ each: true }) companyIds!: string[];
  @IsOptional() @IsString() defaultCompanyId?: string;
}
class FyCloseDto {
  @IsIn(['close', 'reopen', 'current']) action!: 'close' | 'reopen' | 'current';
}

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
    private readonly numbering: NumberingService,
  ) {}

  // ── companies ──
  @Get('companies') @Secured('settings:view')
  companies() { return this.prisma.company.findMany({ orderBy: [{ isDefault: 'desc' }, { code: 'asc' }], include: { financialYears: { orderBy: { startDate: 'desc' } } } }); }

  @Post('companies') @Secured('settings:edit')
  async addCompany(@CurrentCtx() ctx: Ctx, @Body() dto: NewCompanyDto) {
    const g = validateGstin(dto.gstin);
    if (!g.valid) throw new BusinessError(g.error ?? 'Invalid GSTIN', { gstin: g.error ?? 'Invalid' });
    const gstin = dto.gstin.trim().toUpperCase();
    if (await this.prisma.company.findFirst({ where: { OR: [{ gstin }, { code: dto.code }] } })) throw new BusinessError('A company with this GSTIN or code already exists.');
    const sc = gstin.slice(0, 2);
    const row = await this.prisma.company.create({
      data: { ...dto, gstin, pan: gstin.slice(2, 12), stateCode: sc, stateName: GST_STATES[sc] ?? '', legalName: dto.legalName ?? dto.code, addressLine1: dto.addressLine1 ?? '', city: dto.city ?? '', pincode: dto.pincode ?? '' },
    });
    await this.prisma.userCompany.create({ data: { userId: ctx.user.id, companyId: row.id } });
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: 'CREATE', entityType: 'Company', entityId: row.id, after: { code: row.code, gstin } });
    return row;
  }

  @Put('companies/:id') @Secured('settings:edit')
  async editCompany(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: CompanyDto) {
    const before = await this.prisma.company.findUnique({ where: { id } });
    if (!before) throw notFound('Company');
    const row = await this.prisma.company.update({ where: { id }, data: dto });
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: 'UPDATE', entityType: 'Company', entityId: id, after: dto as object });
    return row;
  }

  // ── financial years ──
  @Post('companies/:id/fy') @Secured('settings:edit')
  async addFy(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: FyDto) {
    const y = Number(dto.startYear);
    const code = fyCode(new Date(Date.UTC(y, 3, 1)));
    const exists = await this.prisma.financialYear.findFirst({ where: { companyId: id, code } });
    if (exists) throw new BusinessError(`FY ${code} already exists.`);
    const row = await this.prisma.financialYear.create({ data: { companyId: id, code, startDate: new Date(Date.UTC(y, 3, 1)), endDate: new Date(Date.UTC(y + 1, 2, 31)) } });
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: 'CREATE', entityType: 'FinancialYear', entityId: row.id });
    return row;
  }

  @Post('fy/:fyId') @Secured('settings:approve')
  async fyAction(@CurrentCtx() ctx: Ctx, @Param('fyId') fyId: string, @Body() dto: FyCloseDto) {
    const fy = await this.prisma.financialYear.findUnique({ where: { id: fyId } });
    if (!fy) throw notFound('Financial year');
    let row;
    if (dto.action === 'current') {
      row = await this.prisma.$transaction(async (tx) => {
        await tx.financialYear.updateMany({ where: { companyId: fy.companyId }, data: { isCurrent: false } });
        return tx.financialYear.update({ where: { id: fyId }, data: { isCurrent: true } });
      });
    } else {
      row = await this.prisma.financialYear.update({ where: { id: fyId }, data: { isClosed: dto.action === 'close', closedAt: dto.action === 'close' ? new Date() : null } });
    }
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: `FY_${dto.action.toUpperCase()}`, entityType: 'FinancialYear', entityId: fyId });
    return row;
  }

  // ── number series ──
  @Get('series') @Secured('settings:view')
  async series(@CurrentCtx() ctx: Ctx) {
    const rows = await this.prisma.docSeries.findMany({ where: { companyId: ctx.companyId }, include: { fy: { select: { code: true } } }, orderBy: [{ docType: 'asc' }] });
    const fy = ctx.fy;
    const previews = await Promise.all(Object.keys(DOC_TYPES).map(async (t) => ({ docType: t, label: DOC_TYPES[t]!.label, next: await this.numbering.preview(ctx.companyId, t, new Date()).catch(() => null) })));
    return { fy: fy?.code ?? null, rows, previews };
  }

  @Put('series/:id') @Secured('settings:edit')
  async editSeries(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: SeriesDto) {
    const s = await this.prisma.docSeries.findFirst({ where: { id, companyId: ctx.companyId } });
    if (!s) throw notFound('Series');
    if (dto.pattern) {
      const err = validatePattern(dto.pattern);
      if (err) throw new BusinessError(err, { pattern: err });
    }
    if (dto.lastValue !== undefined && dto.lastValue < s.lastValue) throw new BusinessError(`The counter can only move forward (now ${s.lastValue}) — going back would repeat numbers.`, { lastValue: 'Cannot go back' });
    const row = await this.prisma.docSeries.update({ where: { id }, data: dto });
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: 'UPDATE', entityType: 'DocSeries', entityId: id, before: { prefix: s.prefix, pattern: s.pattern, lastValue: s.lastValue }, after: dto as object });
    return row;
  }

  // ── business rules ──
  @Get('rules') @Secured()
  rules() { return this.settings.all(); }

  @Put('rules/:key') @Secured('settings:edit')
  async setRule(@CurrentCtx() ctx: Ctx, @Param('key') key: string, @Body() dto: RuleDto) {
    if (!(key in SETTING_DEFAULTS)) throw notFound(`Setting ${key}`);
    const def: string = SETTING_DEFAULTS[key as SettingKey];
    const v = dto.value.trim();
    if (def === 'true' || def === 'false') { if (!['true', 'false'].includes(v)) throw new BusinessError('Use true or false.'); }
    else if (/^\d+(\.\d+)?$/.test(def)) { if (!/^\d+(\.\d+)?$/.test(v)) throw new BusinessError('Enter a number.'); }
    else if (key === 'credit.mode' && !['WARN', 'BLOCK', 'OFF'].includes(v)) throw new BusinessError('Use WARN, BLOCK or OFF.');
    else if (key === 'service.posRule' && !['SITE', 'BILLING'].includes(v)) throw new BusinessError('Use SITE or BILLING.');
    const before = await this.settings.get(key as SettingKey);
    await this.settings.set(key as SettingKey, v);
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: 'UPDATE', entityType: 'Setting', entityId: key, before: { value: before }, after: { value: v } });
    return this.settings.all();
  }

  // ── terms templates ──
  @Get('terms') @Secured()
  terms(@CurrentCtx() ctx: Ctx) { return this.prisma.termsTemplate.findMany({ where: { OR: [{ companyId: ctx.companyId }, { companyId: null }] }, orderBy: [{ docType: 'asc' }, { name: 'asc' }] }); }

  @Post('terms') @Secured('settings:edit')
  async addTerms(@CurrentCtx() ctx: Ctx, @Body() dto: TermsDto) {
    const { allCompanies, ...data } = dto;
    if (data.docType && !DOC_TYPES[data.docType]) throw new BusinessError('Unknown document type.', { docType: 'Unknown' });
    const row = await this.prisma.$transaction(async (tx) => {
      if (data.isDefault) await tx.termsTemplate.updateMany({ where: { companyId: allCompanies ? null : ctx.companyId, docType: data.docType ?? null }, data: { isDefault: false } });
      return tx.termsTemplate.create({ data: { ...data, companyId: allCompanies ? null : ctx.companyId } });
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: 'CREATE', entityType: 'TermsTemplate', entityId: row.id });
    return row;
  }

  @Put('terms/:id') @Secured('settings:edit')
  async editTerms(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: TermsDto) {
    const t = await this.prisma.termsTemplate.findUnique({ where: { id } });
    if (!t) throw notFound('Terms template');
    const { allCompanies: _a, ...data } = dto;
    const row = await this.prisma.$transaction(async (tx) => {
      if (data.isDefault) await tx.termsTemplate.updateMany({ where: { companyId: t.companyId, docType: data.docType ?? null, id: { not: id } }, data: { isDefault: false } });
      return tx.termsTemplate.update({ where: { id }, data });
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'settings', action: 'UPDATE', entityType: 'TermsTemplate', entityId: id });
    return row;
  }

  // ── users ↔ companies ──
  @Get('users') @Secured('users:view')
  async users() {
    return this.prisma.user.findMany({
      where: { customerId: null },
      select: { id: true, email: true, firstName: true, lastName: true, status: true, role: { select: { code: true, name: true } }, companies: { select: { companyId: true, isDefault: true } }, lastLoginAt: true },
      orderBy: { firstName: 'asc' },
    });
  }

  @Put('users/:id/companies') @Secured('users:edit')
  async setUserCompanies(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: UserCompaniesDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw notFound('User');
    const valid = await this.prisma.company.findMany({ where: { id: { in: dto.companyIds } }, select: { id: true } });
    if (valid.length !== new Set(dto.companyIds).size) throw new BusinessError('Unknown company in the list.');
    const def = dto.defaultCompanyId && dto.companyIds.includes(dto.defaultCompanyId) ? dto.defaultCompanyId : dto.companyIds[0];
    await this.prisma.$transaction(async (tx) => {
      await tx.userCompany.deleteMany({ where: { userId: id, companyId: { notIn: dto.companyIds } } });
      for (const cid of dto.companyIds) {
        await tx.userCompany.upsert({ where: { userId_companyId: { userId: id, companyId: cid } }, update: { isDefault: cid === def }, create: { userId: id, companyId: cid, isDefault: cid === def } });
      }
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'users', action: 'UPDATE', entityType: 'UserCompany', entityId: id, after: { companyIds: dto.companyIds, defaultCompanyId: def ?? null } });
    return { ok: true };
  }
}
