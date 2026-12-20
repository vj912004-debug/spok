import { Body, Controller, Get, Param, Post, Put, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Type } from 'class-transformer';
import {
  IsArray, IsBoolean, IsIn, IsObject, IsOptional, IsString, Matches, MaxLength, ValidateNested,
} from 'class-validator';
import { DOC_FORMS, DOC_TYPES, docForm, formatDate } from '@sumesh/domain';
import { CurrentCtx, Secured, type Ctx } from './company-context.js';
import { DocEngineService } from './doc-engine.service.js';
import { BusinessError } from './business-error.js';
import { ExcelService } from './excel.service.js';
import { DocPdfService } from './doc-pdf.service.js';

const NUM = /^-?\d+(\.\d+)?$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class LineDto {
  @IsOptional() @IsString() id?: string;
  @IsOptional() @IsString() itemId?: string | null;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(20) hsn?: string | null;
  @IsOptional() @IsString() @MaxLength(20) uom?: string | null;
  @IsOptional() @Matches(NUM) qty?: string;
  @IsOptional() @Matches(NUM) rate?: string;
  @IsOptional() @Matches(NUM) discountPct?: string;
  @IsOptional() @Matches(NUM) taxRatePct?: string;
  @IsOptional() @IsString() sourceLineId?: string | null;
  @IsOptional() @IsString() machineId?: string | null;
  @IsOptional() @IsString() warehouseId?: string | null;
  @IsOptional() @IsString() @MaxLength(60) batchNo?: string | null;
  @IsOptional() @IsString() @MaxLength(60) serialNo?: string | null;
  @IsOptional() @IsObject() data?: Record<string, unknown> | null;
}

export class DocDto {
  @IsOptional() @Matches(DAY) docDate?: string;
  @IsOptional() @IsString() customerId?: string | null;
  @IsOptional() @IsString() vendorId?: string | null;
  @IsOptional() @IsObject() fields?: Record<string, unknown>;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => LineDto) lines?: LineDto[];
}

class ActionDto {
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
  @IsOptional() @IsString() @MaxLength(500) comment?: string;
}

class ConvertLineDto {
  @IsString() lineId!: string;
  @Matches(NUM) qty!: string;
}
class ConvertDto {
  @IsString() target!: string;
  @IsOptional() @Matches(DAY) docDate?: string;
  @IsOptional() @IsObject() fields?: Record<string, unknown>;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ConvertLineDto) lines?: ConvertLineDto[];
}

class BulkDto {
  @IsArray() @IsString({ each: true }) ids!: string[];
  @IsIn(['approve', 'submit', 'close']) action!: string;
}

class ListDto {
  @IsOptional() @IsString() status?: string;
  @IsOptional() @IsString() stage?: string;
  @IsOptional() @IsString() kind?: string;
  @IsOptional() @IsString() customerId?: string;
  @IsOptional() @IsString() vendorId?: string;
  @IsOptional() @IsString() machineId?: string;
  @IsOptional() @Matches(DAY) from?: string;
  @IsOptional() @Matches(DAY) to?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() page?: string;
  @IsOptional() @IsString() pageSize?: string;
  @IsOptional() @IsString() sort?: string;
  @IsOptional() @IsBoolean() @Type(() => Boolean) latestOnly?: boolean;
}

function knownType(type: string) {
  if (!DOC_TYPES[type] || !DOC_FORMS[type]) throw new BusinessError(`Unknown document type ${type}.`);
  return type;
}

/** One REST surface for every document type: /api/docs/:type */
@Controller('docs')
export class DocsController {
  constructor(private readonly engine: DocEngineService, private readonly excel: ExcelService, private readonly pdf: DocPdfService) {}

  @Secured() @Get('forms/:type')
  form(@Param('type') type: string) {
    return { type: DOC_TYPES[knownType(type)], form: docForm(type) };
  }

  @Secured() @Get(':type')
  list(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Query() q: ListDto) {
    return this.engine.list(ctx, knownType(type), { ...q, page: Number(q.page) || 1, pageSize: Number(q.pageSize) || 50 });
  }

  @Secured() @Get(':type/export.xlsx')
  async export(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Query() q: ListDto, @Res() res: Response) {
    knownType(type);
    this.engine.assertCan(ctx, type, 'export');
    const { items } = await this.engine.list(ctx, type, { ...q, page: 1, pageSize: 200 });
    const buf = await this.excel.workbook(DOC_TYPES[type]!.label, [
      { header: 'No.', key: 'no', width: 22, value: (d) => (d.revision ? `${d.docNo}-R${d.revision}` : d.docNo) },
      { header: 'Date', key: 'date', value: (d) => formatDate(d.docDate) },
      { header: 'Party', key: 'party', width: 32, value: (d) => d.partyName },
      { header: 'Type', key: 'kind', value: (d) => d.kind },
      { header: 'Ref', key: 'ref', value: (d) => d.refNo },
      { header: 'Machine', key: 'machine', value: (d) => d.machine?.serialNumber },
      { header: 'Status', key: 'status', value: (d) => d.stage ?? d.status },
      { header: 'Amount', key: 'amount', value: (d) => d.grandTotal },
      { header: 'Balance', key: 'balance', value: (d) => d.balanceDue },
    ], items);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-${new Date().toISOString().slice(0, 10)}.xlsx"`);
    res.end(buf);
  }

  @Secured() @Get(':type/:id')
  get(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string) {
    return this.engine.get(ctx, knownType(type), id);
  }

  @Secured() @Get(':type/:id/pdf')
  async print(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string, @Res() res: Response) {
    knownType(type);
    this.engine.assertCan(ctx, type, 'view');
    const { buffer, fileName } = await this.pdf.render(ctx, type, id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.end(buffer);
  }

  @Secured() @Post(':type')
  create(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Body() dto: DocDto) {
    return this.engine.create(ctx, knownType(type), dto);
  }

  @Secured() @Put(':type/:id')
  update(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string, @Body() dto: DocDto) {
    return this.engine.update(ctx, knownType(type), id, dto);
  }

  @Secured() @Post(':type/:id/convert')
  convert(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string, @Body() dto: ConvertDto) {
    return this.engine.convert(ctx, knownType(type), id, knownType(dto.target), dto);
  }

  @Secured() @Post(':type/:id/duplicate')
  duplicate(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string) {
    return this.engine.duplicate(ctx, knownType(type), id);
  }

  @Secured() @Post(':type/bulk')
  async bulk(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Body() dto: BulkDto) {
    knownType(type);
    const results: { id: string; ok: boolean; error?: string }[] = [];
    for (const id of dto.ids.slice(0, 100)) {
      try {
        await this.engine.act(ctx, type, id, dto.action as 'approve');
        results.push({ id, ok: true });
      } catch (e) {
        results.push({ id, ok: false, error: (e as Error).message });
      }
    }
    return { results };
  }

  @Secured() @Post(':type/:id/:action')
  act(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string, @Param('action') action: string, @Body() dto: ActionDto) {
    const allowed = ['submit', 'approve', 'reject', 'close', 'reopen', 'cancel', 'revise'];
    if (!allowed.includes(action)) throw new BusinessError(`Unknown action ${action}.`);
    return this.engine.act(ctx, knownType(type), id, action as 'submit', dto);
  }
}
