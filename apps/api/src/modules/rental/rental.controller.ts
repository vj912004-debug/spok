import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { BusinessError } from '../../core/business-error.js';
import { RentalService } from './rental.service.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
class RunDto { @IsOptional() @Matches(DAY, { message: 'Date must be YYYY-MM-DD' }) asOf?: string; }
const day = (v?: string) => { if (v && !DAY.test(v)) throw new BusinessError('Date must be YYYY-MM-DD.'); return v || undefined; };

@ApiTags('rental')
@Controller('rental')
export class RentalController {
  constructor(private readonly svc: RentalService) {}

  @Get('availability') @Secured()
  availability(@CurrentCtx() ctx: Ctx, @Query('from') from?: string, @Query('to') to?: string) { return this.svc.availability(ctx, day(from), day(to)); }

  @Get('billing/due') @Secured()
  due(@CurrentCtx() ctx: Ctx, @Query('asOf') asOf?: string) { return this.svc.dueList(ctx, day(asOf)); }

  @Post('billing/run') @Secured()
  run(@CurrentCtx() ctx: Ctx, @Body() b: RunDto) { return this.svc.run(ctx, b.asOf); }

  @Get('agreements/:id/summary') @Secured()
  summary(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.agreementSummary(ctx, id); }
}
