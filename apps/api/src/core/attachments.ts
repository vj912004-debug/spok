import { permModule } from './doc-registry.js';
import {
  Body, Controller, Delete, ForbiddenException, Get, Injectable, Param, Post, Query, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CurrentCtx, Secured, type Ctx } from './company-context.js';
import { BusinessError, notFound } from './business-error.js';

const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED = new Set([
  'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/heic',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'text/csv', 'application/dxf', 'image/vnd.dxf', 'application/acad',
]);

/** Which module's permission guards files on each kind of record. */
const ENTITY_MODULE: Record<string, string> = {
  Customer: 'customers', Vendor: 'vendors', Product: 'products', Machine: 'machines', Warehouse: 'inventory',
  Company: 'settings', Quotation: 'quotations', SalesOrder: 'sales_orders', PurchaseOrder: 'purchase',
  Invoice: 'finance', ServiceRequest: 'service', RentalBooking: 'rental',
};

function assertEntityAccess(ctx: Ctx, entityType: string, action: 'view' | 'create' | 'delete') {
  if (ctx.user.roleCode === 'SUPER_ADMIN') return;
  const module = entityType.startsWith('Doc:') ? permModule(entityType.slice(4)) : ENTITY_MODULE[entityType] ?? 'documents';
  const need = `${module}:${action === 'delete' ? 'edit' : action === 'create' ? 'edit' : 'view'}`;
  if (!ctx.user.permissions.includes(need)) throw new ForbiddenException(`You need ${need} to use files on this record.`);
}

type UploadFile = { originalname: string; mimetype: string; size: number; buffer: Buffer };

class UploadDto {
  @IsString() @MaxLength(60) entityType!: string;
  @IsString() @MaxLength(60) entityId!: string;
  @IsOptional() @IsString() @MaxLength(60) category?: string;
  @IsOptional() @IsString() @MaxLength(200) title?: string;
}

/** Files on any record: drawings, site photos, signed copies. Stored under UPLOAD_DIR. */
@Injectable()
export class AttachmentsService {
  private readonly root = resolve(process.env.UPLOAD_DIR || './uploads');
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  private safePath(rel: string) {
    const full = resolve(this.root, rel);
    if (!full.startsWith(this.root + sep)) throw new BusinessError('Invalid file path.');
    return full;
  }

  async save(ctx: Ctx, file: UploadFile | undefined, dto: UploadDto) {
    assertEntityAccess(ctx, dto.entityType, 'create');
    if (!file) throw new BusinessError('Choose a file to upload.');
    if (file.size > MAX_BYTES) throw new BusinessError('Files can be at most 15 MB.');
    const ext = extname(file.originalname).toLowerCase();
    const okByExt = ['.dwg', '.dxf'].includes(ext);
    if (!ALLOWED.has(file.mimetype) && !okByExt) throw new BusinessError('This file type is not allowed. Use PDF, images, Excel, Word or drawings.');
    const rel = join(ctx.companyId, dto.entityType.replace(/[^A-Za-z0-9_-]/g, ''), `${randomUUID()}${ext}`);
    const full = this.safePath(rel);
    mkdirSync(resolve(full, '..'), { recursive: true });
    writeFileSync(full, file.buffer);
    const doc = await this.prisma.document.create({
      data: {
        fileName: rel.split(sep).pop()!, originalName: file.originalname, mimeType: file.mimetype, sizeBytes: file.size,
        storagePath: rel, title: dto.title ?? file.originalname, category: dto.category ?? null,
        module: 'attachments', entityType: dto.entityType, entityId: dto.entityId, uploadedById: ctx.user.id,
      },
    });
    await this.audit.log({ actorId: ctx.user.id, module: 'attachments', action: 'UPLOAD', entityType: dto.entityType, entityId: dto.entityId, after: { file: file.originalname, documentId: doc.id } });
    return doc;
  }

  list(ctx: Ctx, entityType: string, entityId: string) {
    assertEntityAccess(ctx, entityType, 'view');
    return this.prisma.document.findMany({ where: { entityType, entityId }, orderBy: { createdAt: 'desc' } });
  }

  async stream(ctx: Ctx, id: string, res: Response) {
    const doc = await this.prisma.document.findUnique({ where: { id } });
    if (!doc) throw notFound('File');
    assertEntityAccess(ctx, doc.entityType ?? '', 'view');
    const full = this.safePath(doc.storagePath);
    if (!existsSync(full)) throw notFound('File on disk');
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);
    createReadStream(full).pipe(res);
  }

  async remove(ctx: Ctx, id: string) {
    const doc = await this.prisma.document.findUnique({ where: { id } });
    if (!doc) throw notFound('File');
    assertEntityAccess(ctx, doc.entityType ?? '', 'delete');
    const admin = ['SUPER_ADMIN', 'ADMIN', 'DIRECTOR'].includes(ctx.user.roleCode);
    if (doc.uploadedById !== ctx.user.id && !admin) throw new BusinessError('Only the person who uploaded a file, or an admin, can remove it.');
    await this.prisma.document.delete({ where: { id } });
    await this.audit.log({ actorId: ctx.user.id, module: 'attachments', action: 'DELETE', entityType: doc.entityType ?? undefined, entityId: doc.entityId ?? undefined, before: { file: doc.originalName, path: doc.storagePath } });
    return { ok: true };
  }
}

@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly svc: AttachmentsService) {}

  @Secured()
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BYTES } }))
  upload(@CurrentCtx() ctx: Ctx, @UploadedFile() file: UploadFile, @Body() dto: UploadDto) {
    return this.svc.save(ctx, file, dto);
  }

  @Secured()
  @Get()
  list(@CurrentCtx() ctx: Ctx, @Query('entityType') entityType: string, @Query('entityId') entityId: string) {
    if (!entityType || !entityId) throw new BusinessError('entityType and entityId are required.');
    return this.svc.list(ctx, entityType, entityId);
  }

  @Secured()
  @Get(':id/download')
  download(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Res() res: Response) {
    return this.svc.stream(ctx, id, res);
  }

  @Secured()
  @Delete(':id')
  remove(@CurrentCtx() ctx: Ctx, @Param('id') id: string) {
    return this.svc.remove(ctx, id);
  }
}
