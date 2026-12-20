import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsOptional, IsString, Matches, Max, Min, ValidateNested } from 'class-validator';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { BusinessError } from '../../core/business-error.js';
import { PurchaseService } from './purchase.service.js';

const QTY = /^\d{1,11}(\.\d{1,3})?$/;
const MONEY = /^\d{1,12}(\.\d{1,2})?$/;

class QuoteDto {
  @IsString() vendorId!: string;
  @IsString() lineId!: string;
  @Matches(MONEY, { message: 'Rate must be an amount' }) rate!: string;
  @IsOptional() @IsInt() @Min(0) @Max(730) leadDays?: number;
  @IsOptional() @Matches(MONEY, { message: 'Freight must be an amount' }) freight?: string;
}
class QuotesDto { @IsArray() @ArrayMaxSize(2000) @ValidateNested({ each: true }) @Type(() => QuoteDto) quotes!: QuoteDto[]; }
class ReorderLineDto { @IsString() itemId!: string; @Matches(QTY, { message: 'Quantity must be a number' }) qty!: string; }
class ReorderDto { @IsArray() @ValidateNested({ each: true }) @Type(() => ReorderLineDto) items!: ReorderLineDto[]; }
class AllocLineDto { @IsString() invoiceId!: string; @Matches(MONEY) amount!: string; }
class AllocDto { @IsArray() @ValidateNested({ each: true }) @Type(() => AllocLineDto) allocations!: AllocLineDto[]; }

@ApiTags('purchase')
@Controller()
export class PurchaseController {
  constructor(private readonly svc: PurchaseService) {}

  @Get('engineering/boms/:productId/explode') @Secured()
  explode(@CurrentCtx() ctx: Ctx, @Param('productId') productId: string, @Query('qty') qty = '1') {
    if (!QTY.test(qty)) throw new BusinessError('qty must be a number.');
    return this.svc.explodeFor(ctx, productId, qty);
  }

  @Get('mrp/order-boms/:id/shortages') @Secured()
  shortages(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.shortages(ctx, id); }

  @Get('mrp/reorder') @Secured()
  reorder(@CurrentCtx() ctx: Ctx) { return this.svc.reorder(ctx); }

  @Post('mrp/reorder/indent') @Secured()
  reorderIndent(@CurrentCtx() ctx: Ctx, @Body() dto: ReorderDto) { return this.svc.reorderIndent(ctx, dto.items); }

  @Get('purchase/items/:itemId/vendors') @Secured()
  vendors(@CurrentCtx() ctx: Ctx, @Param('itemId') itemId: string) { return this.svc.vendorsForItem(ctx, itemId); }

  @Get('purchase/rfqs/:id/comparison') @Secured()
  comparison(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.comparison(ctx, id); }

  @Put('purchase/rfqs/:id/quotes') @Secured()
  quotes(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: QuotesDto) { return this.svc.setQuotes(ctx, id, dto.quotes); }

  @Get('bills/purchase-bills/:id/match') @Secured()
  match(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.matchFor(ctx, id); }

  @Get('bills/vendors/:id/open-bills') @Secured()
  openBills(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.openBills(ctx, id); }

  @Post('bills/payments/:id/allocate') @Secured()
  allocate(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() dto: AllocDto) {
    if (!dto.allocations.length) throw new BusinessError('Choose at least one bill.');
    return this.svc.allocatePayment(ctx, id, dto.allocations);
  }

  @Get('stores/stock') @Secured()
  stock(@CurrentCtx() ctx: Ctx, @Query('warehouseId') warehouseId?: string, @Query('q') q?: string, @Query('below') below?: string, @Query('all') all?: string) {
    return this.svc.stockBalance(ctx, { warehouseId: warehouseId || undefined, q: q || undefined, below: below === 'true', nonZero: all !== 'true' });
  }

  @Get('stores/stock/ledger') @Secured()
  ledger(@CurrentCtx() ctx: Ctx, @Query('itemId') itemId: string, @Query('warehouseId') warehouseId?: string) {
    if (!itemId) throw new BusinessError('itemId is required.');
    return this.svc.stockLedger(ctx, itemId, warehouseId || undefined);
  }

  @Get('stores/job-work/itc04') @Secured()
  itc04(@CurrentCtx() ctx: Ctx, @Query('fy') fy: string, @Query('period') period: string) {
    if (!/^\d{4}-\d{2}$/.test(fy ?? '')) throw new BusinessError('fy must look like 2026-27.');
    return this.svc.itc04(ctx, fy, period ?? 'Q1');
  }
}
