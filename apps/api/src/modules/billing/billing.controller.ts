import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { JC_STAGES } from '@sumesh/domain';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { BillingService } from './billing.service.js';
import { ProductionService } from './production.service.js';

class StageDto { @IsIn([...JC_STAGES]) stage!: string; }
class CancelIrnDto { @IsIn(['1', '2', '3', '4']) reasonCode!: string; @IsString() @MaxLength(100) remark!: string; }
class EwbDto {
  @IsInt() @Min(1) @Max(4000) distanceKm!: number;
  @IsOptional() @IsString() @MaxLength(15) vehicleNo?: string;
  @IsOptional() @Matches(/^[0-9A-Z]{15}$/, { message: 'Transporter ID is a 15-character GSTIN / TRANSIN' }) transporterId?: string;
}

@ApiTags('billing')
@Controller()
export class BillingController {
  constructor(private readonly billing: BillingService, private readonly production: ProductionService) {}

  @Get('production/job-cards/:id/progress') @Secured()
  jobCard(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.production.jobCard(ctx, id); }

  @Post('production/job-cards/:id/stage') @Secured()
  stage(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() b: StageDto) { return this.production.moveStage(ctx, id, b.stage); }

  @Get('billing/invoices/:id/notes') @Secured()
  notes(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.billing.notes(ctx, id); }

  @Get('billing/:type/:id/einvoice') @Secured()
  einvoice(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string) { return this.billing.einvoiceStatus(ctx, type.toUpperCase(), id); }

  @Post('billing/:type/:id/irn') @Secured()
  irn(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string) { return this.billing.generateIrn(ctx, type.toUpperCase(), id); }

  @Post('billing/:type/:id/irn/cancel') @Secured()
  cancelIrn(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string, @Body() b: CancelIrnDto) { return this.billing.cancelIrn(ctx, type.toUpperCase(), id, b.reasonCode, b.remark); }

  @Post('billing/invoices/:id/ewb') @Secured()
  ewb(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() b: EwbDto) { return this.billing.generateEwb(ctx, id, b); }
}
