import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import type { Response } from 'express';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { FinanceService } from './finance.service.js';
import { HrService } from './hr.service.js';
import { LedgerService } from './ledger.service.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const party = (t?: string) => (t === 'VENDOR' || t === 'vendor' ? 'VENDOR' : 'CUSTOMER') as 'CUSTOMER' | 'VENDOR';

@ApiTags('finance')
@Controller('finance')
export class FinanceController {
  constructor(private readonly fin: FinanceService, private readonly ledger: LedgerService) {}

  @Get('accounts') @Secured('finance:view')
  accounts() { return this.fin.accounts(); }

  @Get('trial-balance') @Secured('finance:view')
  tb(@CurrentCtx() ctx: Ctx, @Query('from') from?: string, @Query('to') to?: string) { return this.fin.trialBalance(ctx, from, to); }

  @Get('ledger/:code') @Secured('finance:view')
  led(@CurrentCtx() ctx: Ctx, @Param('code') code: string, @Query('from') from?: string, @Query('to') to?: string) { return this.fin.ledger(ctx, code, from, to); }

  @Get('party/:type/:id') @Secured('finance:view')
  party(@CurrentCtx() ctx: Ctx, @Param('type') type: string, @Param('id') id: string, @Query('from') from?: string, @Query('to') to?: string) { return this.fin.partyLedger(ctx, party(type), id, from, to); }

  @Get('ageing') @Secured('finance:view')
  ageing(@CurrentCtx() ctx: Ctx, @Query('type') type?: string, @Query('asOf') asOf?: string) { return this.fin.ageing(ctx, party(type), asOf); }

  @Get('cost-centres') @Secured('finance:view')
  centres(@CurrentCtx() ctx: Ctx, @Query('from') from?: string, @Query('to') to?: string) { return this.fin.costCentres(ctx, from, to); }

  @Post('repost') @Secured('finance:approve')
  repost(@CurrentCtx() ctx: Ctx) { return this.ledger.repost(ctx); }
}

@ApiTags('statutory')
@Controller('statutory')
export class StatutoryController {
  constructor(private readonly fin: FinanceService) {}

  @Get('gstr1') @Secured('statutory:view')
  gstr1(@CurrentCtx() ctx: Ctx, @Query('month') m?: string) { return this.fin.gstr1(ctx, m); }

  @Get('gstr1.json') @Secured('statutory:export')
  async gstr1Json(@CurrentCtx() ctx: Ctx, @Res() res: Response, @Query('month') m?: string) {
    const j = await this.fin.gstr1Json(ctx, m);
    res.setHeader('Content-Disposition', `attachment; filename="GSTR1_${j.gstin}_${j.fp}.json"`);
    res.json(j);
  }

  @Get('gstr3b') @Secured('statutory:view')
  gstr3b(@CurrentCtx() ctx: Ctx, @Query('month') m?: string) { return this.fin.gstr3b(ctx, m); }

  @Get('tds') @Secured('statutory:view')
  tds(@CurrentCtx() ctx: Ctx, @Query('month') m?: string) { return this.fin.tds(ctx, m); }
}

@ApiTags('costing')
@Controller('costing')
export class CostingController {
  constructor(private readonly fin: FinanceService) {}

  @Get('machines') @Secured('costing:view')
  fleet(@CurrentCtx() ctx: Ctx) { return this.fin.fleetCosting(ctx); }

  @Get('machines/:id') @Secured('machines:view')
  machine(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.fin.machineCosting(ctx, id); }
}

class MarkEntry { @IsString() employeeId!: string; @IsIn(['PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE', 'ON_DUTY']) status!: string; @IsOptional() @IsString() @MaxLength(200) notes?: string; }
class MarkDto { @Matches(DAY, { message: 'Date must be YYYY-MM-DD' }) date!: string; @IsArray() @ArrayMaxSize(1000) @ValidateNested({ each: true }) @Type(() => MarkEntry) entries!: MarkEntry[]; }
class LeaveDto {
  @IsOptional() @IsString() employeeId?: string;
  @IsIn(['CASUAL', 'SICK', 'EARNED', 'UNPAID'], { message: 'Choose casual, sick, earned or unpaid leave' }) leaveType!: string;
  @Matches(DAY, { message: 'Date must be YYYY-MM-DD' }) from!: string;
  @Matches(DAY, { message: 'Date must be YYYY-MM-DD' }) to!: string;
  @IsOptional() @IsBoolean() halfDay?: boolean;
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}
class DecideDto { @IsBoolean() approve!: boolean; }

@ApiTags('hr')
@Controller('hr')
export class HrController {
  constructor(private readonly hr: HrService) {}

  @Get('attendance') @Secured('hr:view')
  attendance(@Query('date') date?: string) { return this.hr.attendance(date && DAY.test(date) ? date : undefined); }

  @Post('attendance') @Secured('hr:create')
  mark(@CurrentCtx() ctx: Ctx, @Body() b: MarkDto) { return this.hr.mark(ctx, b.date, b.entries); }

  @Get('attendance/summary') @Secured('hr:view')
  summary(@Query('month') month?: string) { return this.hr.monthSummary(month); }

  @Get('leaves') @Secured()
  leaves(@CurrentCtx() ctx: Ctx, @Query('status') status?: string) { return this.hr.leaves(ctx, status); }

  @Post('leaves') @Secured()
  apply(@CurrentCtx() ctx: Ctx, @Body() b: LeaveDto) { return this.hr.applyLeave(ctx, b); }

  @Post('leaves/:id/decide') @Secured('hr:approve')
  decide(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() b: DecideDto) { return this.hr.decide(ctx, id, b.approve); }
}
