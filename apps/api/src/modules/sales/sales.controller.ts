import { Body, Controller, Get, Param, Post, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Type } from 'class-transformer';
import { IsArray, IsIn, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import { LEAD_STAGE_CODES } from '@sumesh/domain';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { BusinessError } from '../../core/business-error.js';
import { SalesService } from './sales.service.js';
import { LeadImportService } from './lead-import.service.js';

const MONEY = /^\d{1,12}(\.\d{1,2})?$/;

class LostDto {
  @IsString() reason!: string;
  @IsOptional() @IsString() @MaxLength(500) remarks?: string;
  @IsOptional() @IsString() @MaxLength(120) competitor?: string;
  @IsOptional() @Matches(MONEY, { message: 'Competitor price must be an amount' }) competitorPrice?: string;
}
class StageDto { @IsIn(LEAD_STAGE_CODES) stage!: string; }
class FollowUpDto {
  @IsString() @MaxLength(1000) note!: string;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) nextFollowUp?: string;
  @IsOptional() @IsString() @MaxLength(40) outcome?: string;
}
class AllocLineDto {
  @IsString() invoiceId!: string;
  @Matches(MONEY, { message: 'Amount must be a number with up to 2 decimals' }) amount!: string;
}
class AllocDto { @IsArray() @ValidateNested({ each: true }) @Type(() => AllocLineDto) allocations!: AllocLineDto[]; }

type UploadFile = { buffer: Buffer; originalname: string };

@ApiTags('sales')
@Controller()
export class SalesController {
  constructor(private readonly sales: SalesService, private readonly leads: LeadImportService) {}

  @Get('sales/customers/:id/credit') @Secured()
  credit(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Query('orderValue') orderValue?: string) {
    if (orderValue && !MONEY.test(orderValue)) throw new BusinessError('orderValue must be an amount.');
    return this.sales.creditStatus(ctx, id, orderValue ?? '0');
  }

  @Get('sales/customers/:id/open-invoices') @Secured()
  openInvoices(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.sales.openInvoices(ctx, id); }

  @Get('sales/docs/:id/allocations') @Secured()
  allocations(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.sales.allocations(ctx, id); }

  @Post('sales/receipts/:id/allocate') @Secured()
  allocate(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: AllocDto) {
    if (!dto.allocations.length) throw new BusinessError('Choose at least one invoice.');
    return this.sales.allocate(ctx, id, dto.allocations);
  }

  @Post('sales/:type/:id/lost') @Secured()
  lost(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string, @Body() dto: LostDto) {
    return this.sales.markLost(ctx, type.toUpperCase(), id, dto);
  }

  @Post('crm/:type/:id/follow-up') @Secured()
  followUp(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string, @Body() dto: FollowUpDto) {
    return this.sales.logFollowUp(ctx, type.toUpperCase(), id, dto);
  }

  @Get('crm/follow-ups') @Secured()
  followUps(@CurrentCtx() ctx: Ctx, @Query('mine') mine?: string) { return this.sales.followUps(ctx, { mine: mine === 'true' }); }

  @Get('crm/leads/board') @Secured()
  board(@CurrentCtx() ctx: Ctx, @Query('mine') mine?: string) { return this.sales.leadBoard(ctx, { mine: mine === 'true' }); }

  @Post('crm/leads/:id/stage') @Secured()
  stage(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: StageDto) { return this.sales.moveLead(ctx, id, dto.stage); }

  @Post('crm/leads/:id/customer') @Secured()
  toCustomer(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Query('allowDuplicate') allowDuplicate?: string) {
    return this.leads.createCustomer(ctx, id, allowDuplicate === 'true');
  }

  @Get('crm/leads/template.xlsx') @Secured()
  async template(@CurrentCtx() ctx: Ctx, @Res() res: Response) {
    const buf = await this.leads.template(ctx);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="lead-import-template.xlsx"');
    res.end(buf);
  }

  /** IndiaMART Lead Manager export (.csv / .xlsx) or our template. dryRun defaults to true. */
  @Post('crm/leads/import') @Secured()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  import(@CurrentCtx() ctx: Ctx, @UploadedFile() file: UploadFile | undefined, @Query('dryRun') dryRun?: string, @Query('source') source?: string) {
    if (!file) throw new BusinessError('Attach the IndiaMART export (.csv or .xlsx).');
    return this.leads.importFile(ctx, file.buffer, file.originalname, { dryRun: dryRun !== 'false', source: source ?? 'INDIAMART' });
  }

  /** Pull new enquiries from the IndiaMART CRM API (key from INDIAMART_CRM_KEY on the server). */
  @Post('crm/leads/pull-indiamart') @Secured()
  pull(@CurrentCtx() ctx: Ctx, @Query('dryRun') dryRun?: string) { return this.leads.pullIndiaMart(ctx, dryRun !== 'false'); }
}
