import { Body, Controller, Get, Param, Post, Put, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { MASTERS, validateGstin, GST_STATES } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CurrentCtx, Secured, assertPerm, type Ctx } from '../core/company-context.js';
import { BusinessError, notFound } from '../core/business-error.js';
import { MastersService } from './masters.service.js';
import { MachineRecordService } from './machine-record.service.js';

class SiteDto {
  @IsOptional() @IsString() @MaxLength(30) code?: string;
  @IsString() @MaxLength(200) name!: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @IsString() @MaxLength(80) state?: string;
  @IsOptional() @IsString() @MaxLength(6) pincode?: string;
  @IsOptional() @IsString() @MaxLength(120) contactName?: string;
  @IsOptional() @IsString() @MaxLength(20) contactPhone?: string;
  @IsOptional() @IsBoolean() isPrimary?: boolean;
}
class ContactDto {
  @IsString() @MaxLength(120) name!: string;
  @IsOptional() @IsString() @MaxLength(80) designation?: string;
  @IsOptional() @IsString() @MaxLength(120) email?: string;
  @IsOptional() @IsString() @MaxLength(20) phone?: string;
  @IsOptional() @IsString() @MaxLength(20) mobile?: string;
  @IsOptional() @IsBoolean() isPrimary?: boolean;
}
type UploadFile = { buffer: Buffer; size: number; originalname: string };

const send = (res: Response, f: { buffer: Buffer; fileName: string }) => {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${f.fileName}"`);
  res.send(f.buffer);
};

@ApiTags('masters')
@Controller()
export class MastersController {
  constructor(
    private readonly masters: MastersService,
    private readonly machines: MachineRecordService,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get('masters/meta') @Secured()
  meta() { return MASTERS; }

  /** GSTIN check: format + checksum, state and PAN derived. (Live GSP lookup comes with the GST adapter.) */
  @Get('gstin/:gstin') @Secured()
  gstin(@Param('gstin') g: string) {
    const r = validateGstin(g);
    const up = g.trim().toUpperCase();
    return r.valid ? { valid: true, gstin: up, stateCode: up.slice(0, 2), stateName: GST_STATES[up.slice(0, 2)], pan: up.slice(2, 12) } : { valid: false, error: r.error };
  }

  /** Label for one id (pickers showing a saved value). */
  @Get('lookup/:kind/label/:id') @Secured()
  async label(@Param('kind') kind: string, @Param('id') id: string) {
    const p = this.prisma;
    let label: string | null | undefined;
    switch (kind) {
      case 'customer': label = (await p.customer.findUnique({ where: { id }, select: { companyName: true } }))?.companyName; break;
      case 'vendor': label = (await p.vendor.findUnique({ where: { id }, select: { companyName: true } }))?.companyName; break;
      case 'product': label = (await p.product.findUnique({ where: { id }, select: { name: true } }))?.name; break;
      case 'warehouse': label = (await p.warehouse.findUnique({ where: { id }, select: { name: true } }))?.name; break;
      case 'category': label = (await p.productCategory.findUnique({ where: { id }, select: { name: true } }))?.name; break;
      case 'machine': { const m = await p.machine.findUnique({ where: { id }, select: { serialNumber: true, name: true } }); label = m?.serialNumber ?? m?.name; break; }
      case 'site': label = (await p.customerSite.findUnique({ where: { id }, select: { name: true } }))?.name; break;
      case 'user': { const u = await p.user.findUnique({ where: { id }, select: { firstName: true, lastName: true } }); label = u ? `${u.firstName} ${u.lastName ?? ''}`.trim() : null; break; }
      default: throw notFound(`Lookup "${kind}"`);
    }
    return { id, label: label ?? null };
  }

  /** Picker lookups: id + label for any reference field. */
  @Get('lookup/:kind') @Secured()
  async lookup(@CurrentCtx() ctx: Ctx, @Param('kind') kind: string, @Query('q') q = '', @Query('customerId') customerId?: string) {
    const ci = { contains: q.trim(), mode: 'insensitive' as const };
    const take = 20;
    switch (kind) {
      case 'customer': return (await this.prisma.customer.findMany({ where: { isActive: true, ...(q ? { OR: [{ companyName: ci }, { customerCode: ci }, { gstin: ci }] } : {}) }, take, orderBy: { companyName: 'asc' }, select: { id: true, companyName: true, customerCode: true, gstin: true, billingCity: true, billingState: true, creditLimit: true } }))
        .map((r) => ({ id: r.id, label: r.companyName, sub: [r.customerCode, r.billingCity, r.gstin].filter(Boolean).join(' · '), extra: { gstin: r.gstin, state: r.billingState, creditLimit: r.creditLimit } }));
      case 'vendor': return (await this.prisma.vendor.findMany({ where: { isActive: true, ...(q ? { OR: [{ companyName: ci }, { vendorCode: ci }, { gstin: ci }] } : {}) }, take, orderBy: { companyName: 'asc' }, select: { id: true, companyName: true, vendorCode: true, city: true, gstin: true, state: true } }))
        .map((r) => ({ id: r.id, label: r.companyName, sub: [r.vendorCode, r.city].filter(Boolean).join(' · '), extra: { gstin: r.gstin, state: r.state } }));
      case 'product': return (await this.prisma.product.findMany({ where: { isActive: true, ...(q ? { OR: [{ name: ci }, { productCode: ci }, { sku: ci }, { hsnCode: ci }] } : {}) }, take, orderBy: { name: 'asc' }, select: { id: true, name: true, productCode: true, uom: true, hsnCode: true, gstRate: true, sellingPrice: true, purchaseCost: true, productType: true, trackSerial: true } }))
        .map((r) => ({ id: r.id, label: r.name, sub: [r.productCode, r.hsnCode ? `HSN ${r.hsnCode}` : null].filter(Boolean).join(' · '), extra: r }));
      case 'warehouse': return (await this.prisma.warehouse.findMany({ where: { isActive: true, ...(q ? { OR: [{ name: ci }, { code: ci }] } : {}) }, take: 50, orderBy: { name: 'asc' } }))
        .map((r) => ({ id: r.id, label: r.name, sub: `${r.code} · ${r.kind}` }));
      case 'category': return (await this.prisma.productCategory.findMany({ where: q ? { name: ci } : {}, take: 50, orderBy: { name: 'asc' } })).map((r) => ({ id: r.id, label: r.name, sub: r.code }));
      case 'user': return (await this.prisma.user.findMany({ where: { status: 'ACTIVE', customerId: null, ...(q ? { OR: [{ firstName: ci }, { lastName: ci }, { email: ci }] } : {}) }, take, orderBy: { firstName: 'asc' }, select: { id: true, firstName: true, lastName: true, email: true } }))
        .map((r) => ({ id: r.id, label: `${r.firstName} ${r.lastName ?? ''}`.trim(), sub: r.email }));
      case 'machine': return (await this.prisma.machine.findMany({ where: { ...(customerId ? { currentCustomerId: customerId } : {}), ...(q ? { OR: [{ serialNumber: ci }, { equipmentCode: ci }, { name: ci }, { model: ci }] } : {}) }, take, orderBy: { serialNumber: 'asc' }, select: { id: true, serialNumber: true, name: true, status: true, currentSiteName: true, capacityLph: true, monthlyRate: true, warehouseId: true, ownershipType: true } }))
        .map((r) => ({ id: r.id, label: r.serialNumber ?? r.name, sub: [r.name, r.status, r.currentSiteName].filter(Boolean).join(' · '), extra: r }));
      case 'site': {
        if (!customerId) return [];
        return (await this.prisma.customerSite.findMany({ where: { customerId, ...(q ? { name: ci } : {}) }, take: 50, orderBy: [{ isPrimary: 'desc' }, { name: 'asc' }] }))
          .map((r) => ({ id: r.id, label: r.name, sub: [r.city, r.state].filter(Boolean).join(', '), extra: r }));
      }
      case 'terms': return (await this.prisma.termsTemplate.findMany({ where: { isActive: true, OR: [{ companyId: ctx.companyId }, { companyId: null }], ...(q ? { docType: q } : {}) }, orderBy: [{ isDefault: 'desc' }, { name: 'asc' }] }))
        .map((r) => ({ id: r.id, label: r.name, sub: r.docType ?? 'All documents', extra: { body: r.body, isDefault: r.isDefault, docType: r.docType } }));
      default: throw notFound(`Lookup "${kind}"`);
    }
  }

  // ── machine record ──
  @Get('machines/by-serial/:serial') @Secured()
  bySerial(@CurrentCtx() ctx: Ctx, @Param('serial') serial: string) { return this.machines.bySerial(ctx, serial); }

  @Get('machines/:id/record') @Secured()
  record(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.machines.record(ctx, id); }

  @Post('machines/:id/note') @Secured('machines:edit')
  async note(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() body: ContactDto) {
    const m = await this.prisma.machine.findUnique({ where: { id } });
    if (!m) throw notFound('Machine');
    return this.prisma.machineEvent.create({ data: { equipmentId: id, eventType: 'NOTE', title: body.name, detail: body.designation ?? null, actorId: ctx.user.id } });
  }

  // ── customer sites & contacts ──
  @Post('masters/customers/:id/sites') @Secured('customers:edit')
  async addSite(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: SiteDto) {
    await this.mustCustomer(id);
    if (dto.pincode && !/^[1-9]\d{5}$/.test(dto.pincode)) throw new BusinessError('PIN code must be 6 digits.', { pincode: 'Invalid' });
    const row = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) await tx.customerSite.updateMany({ where: { customerId: id }, data: { isPrimary: false } });
      return tx.customerSite.create({ data: { ...dto, customerId: id } });
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'customers', action: 'CREATE', entityType: 'CustomerSite', entityId: row.id });
    return row;
  }
  @Put('masters/customers/:id/sites/:siteId') @Secured('customers:edit')
  async editSite(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Param('siteId') siteId: string, @Body() dto: SiteDto) {
    const s = await this.prisma.customerSite.findFirst({ where: { id: siteId, customerId: id } });
    if (!s) throw notFound('Site');
    const row = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) await tx.customerSite.updateMany({ where: { customerId: id }, data: { isPrimary: false } });
      return tx.customerSite.update({ where: { id: siteId }, data: dto });
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'customers', action: 'UPDATE', entityType: 'CustomerSite', entityId: siteId });
    return row;
  }
  @Post('masters/customers/:id/contacts') @Secured('customers:edit')
  async addContact(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: ContactDto) {
    await this.mustCustomer(id);
    const row = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) await tx.customerContact.updateMany({ where: { customerId: id }, data: { isPrimary: false } });
      return tx.customerContact.create({ data: { ...dto, customerId: id } });
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'customers', action: 'CREATE', entityType: 'CustomerContact', entityId: row.id });
    return row;
  }
  @Put('masters/customers/:id/contacts/:contactId') @Secured('customers:edit')
  async editContact(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Param('contactId') cid: string, @Body() dto: ContactDto) {
    const c = await this.prisma.customerContact.findFirst({ where: { id: cid, customerId: id } });
    if (!c) throw notFound('Contact');
    const row = await this.prisma.customerContact.update({ where: { id: cid }, data: dto });
    await this.audit.log({ actorId: ctx.user.id, module: 'customers', action: 'UPDATE', entityType: 'CustomerContact', entityId: cid });
    return row;
  }

  /** Customer 360: open documents, outstanding, machines. */
  @Get('masters/customers/:id/summary') @Secured('customers:view')
  async customerSummary(@CurrentCtx() ctx: Ctx, @Param('id') id: string) {
    const c = await this.mustCustomer(id);
    const [open, outstanding, machines] = await Promise.all([
      this.prisma.doc.groupBy({ by: ['docType'], where: { companyId: ctx.companyId, customerId: id, status: { in: ['DRAFT', 'SUBMITTED', 'APPROVED'] } }, _count: true }),
      this.prisma.doc.aggregate({ where: { companyId: ctx.companyId, customerId: id, docType: 'TI', status: { in: ['APPROVED'] } }, _sum: { balanceDue: true } }),
      this.prisma.machine.findMany({ where: { currentCustomerId: id }, select: { id: true, serialNumber: true, name: true, status: true, warrantyEnd: true, currentSiteName: true } }),
    ]);
    return { customer: c, open: open.map((o) => ({ docType: o.docType, count: o._count })), outstanding: outstanding._sum.balanceDue?.toString() ?? '0', creditLimit: c.creditLimit.toString(), machines };
  }

  private async mustCustomer(id: string) {
    const c = await this.prisma.customer.findUnique({ where: { id } });
    if (!c) throw notFound('Customer');
    return c;
  }

  // ── generic masters ──
  @Get('masters/:entity') @Secured()
  list(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Query() q: Record<string, string>) {
    const { q: text, page, pageSize, sort, dir, active, ...filter } = q;
    return this.masters.list(ctx, entity, { q: text, page: Number(page) || 1, pageSize: Number(pageSize) || 50, sort, dir: dir === 'desc' ? 'desc' : 'asc', active, filter });
  }
  @Get('masters/:entity/export.xlsx') @Secured()
  async export(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Query() q: Record<string, string>, @Res() res: Response) {
    send(res, await this.masters.exportXlsx(ctx, entity, { q: q.q, active: q.active }));
  }
  @Get('masters/:entity/template.xlsx') @Secured()
  async template(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Res() res: Response) {
    assertPerm(ctx, `${this.masters.def(entity).module}:create`);
    send(res, await this.masters.template(entity));
  }
  @Post('masters/:entity/import') @Secured()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  import(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @UploadedFile() file: UploadFile | undefined, @Query('dryRun') dryRun?: string) {
    if (!file) throw new BusinessError('Attach an .xlsx file.');
    return this.masters.importXlsx(ctx, entity, file.buffer, dryRun !== 'false');
  }
  @Post('masters/:entity/check-duplicates') @Secured()
  dupCheck(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Body() body: Record<string, unknown>) {
    assertPerm(ctx, `${this.masters.def(entity).module}:view`);
    return this.masters.duplicates(entity, body, typeof body.id === 'string' ? body.id : undefined);
  }
  @Get('masters/:entity/:id') @Secured()
  get(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Param('id') id: string) { return this.masters.get(ctx, entity, id); }
  @Post('masters/:entity') @Secured()
  create(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Body() body: Record<string, unknown>, @Query('allowDuplicate') allowDuplicate?: string) {
    return this.masters.create(ctx, entity, body, { allowDuplicate: allowDuplicate === 'true' });
  }
  @Put('masters/:entity/:id') @Secured()
  update(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.masters.update(ctx, entity, id, body);
  }
  @Post('masters/:entity/:id/deactivate') @Secured()
  deactivate(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Param('id') id: string) { return this.masters.setActive(ctx, entity, id, false); }
  @Post('masters/:entity/:id/activate') @Secured()
  activate(@CurrentCtx() ctx: Ctx, @Param('entity') entity: string, @Param('id') id: string) { return this.masters.setActive(ctx, entity, id, true); }
}
