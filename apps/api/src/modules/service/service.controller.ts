import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsObject, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { BusinessError } from '../../core/business-error.js';
import { ServiceService } from './service.service.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const NUM = /^\d+(\.\d+)?$/;
const day = (v?: string) => { if (v && !DAY.test(v)) throw new BusinessError('Date must be YYYY-MM-DD.'); return v || undefined; };

class AssignDto {
  @IsString() @IsNotEmpty() engineerId!: string;
  @IsOptional() @Matches(DAY, { message: 'Date must be YYYY-MM-DD' }) visitDate?: string;
}
class SpareDto { @IsString() itemId!: string; @Matches(NUM, { message: 'Quantity must be a number' }) qty!: string; }
class QuickVisitDto {
  @IsString() @IsNotEmpty({ message: 'Describe the work done' }) @MaxLength(4000) workDone!: string;
  @IsOptional() @Matches(/^\d{2}:\d{2}$/, { message: 'Time is HH:MM' }) arrivedAt?: string;
  @IsOptional() @Matches(/^\d{2}:\d{2}$/, { message: 'Time is HH:MM' }) leftAt?: string;
  @IsOptional() @Matches(NUM, { message: 'Litres must be a number' }) litresFiltered?: string;
  @IsOptional() @IsString() @MaxLength(120) customerSignedBy?: string;
  @IsOptional() @IsString() warehouseId?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => SpareDto) spares?: SpareDto[];
  @IsOptional() @IsObject() oil?: Record<string, string>;
}

@ApiTags('service')
@Controller('service')
export class ServiceController {
  constructor(private readonly svc: ServiceService) {}

  @Get('coverage/:machineId') @Secured()
  coverage(@CurrentCtx() ctx: Ctx, @Param('machineId') id: string, @Query('date') date?: string) { return this.svc.coverageFor(ctx, id, day(date)); }

  @Post('tickets/:id/assign') @Secured()
  assign(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() b: AssignDto) { return this.svc.assign(ctx, id, b.engineerId, b.visitDate); }

  @Get('my-jobs') @Secured()
  myJobs(@CurrentCtx() ctx: Ctx, @Query('all') all?: string) { return this.svc.myJobs(ctx, all === '1'); }

  @Post('tickets/:id/visit') @Secured()
  visit(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() b: QuickVisitDto) { return this.svc.quickVisit(ctx, id, b); }

  @Get('amc/due') @Secured()
  amcDue(@CurrentCtx() ctx: Ctx, @Query('days') days?: string) { return this.svc.amcDue(ctx, Math.min(365, Math.max(1, Number(days) || 30))); }

  @Get('amc/:id/plan') @Secured()
  amcPlan(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.amcPlan(ctx, id); }
}
