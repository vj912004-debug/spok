import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { DOC_TYPES } from '@sumesh/domain';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { notFound } from '../../core/business-error.js';
import { EngageService } from './engage.service.js';

class SendDto {
  @IsIn(['EMAIL', 'WHATSAPP']) channel!: 'EMAIL' | 'WHATSAPP';
  @IsString() @IsNotEmpty({ message: 'Enter the recipient' }) @MaxLength(500) to!: string;
  @IsOptional() @IsString() @MaxLength(500) cc?: string;
  @IsOptional() @IsString() @MaxLength(200) subject?: string;
  @IsString() @IsNotEmpty({ message: 'Write the message' }) @MaxLength(4000) message!: string;
  @IsOptional() @IsBoolean() attachPdf?: boolean;
  @IsOptional() @IsIn(['AUTO', 'WA_WEB', 'MAILTO', 'GMAIL_WEB', 'OUTLOOK_WEB']) deliveryMethod?: 'AUTO' | 'WA_WEB' | 'MAILTO' | 'GMAIL_WEB' | 'OUTLOOK_WEB';
}
class SnoozeDto { @IsInt() @Min(1) @Max(24 * 14) hours!: number; }
class PrefsDto {
  @IsOptional() @IsBoolean() dailySummary?: boolean;
  @IsOptional() @IsBoolean() remindersEnabled?: boolean;
  @IsOptional() @IsBoolean() infoEnabled?: boolean;
}
const docType = (t: string) => { const k = t.toUpperCase(); if (!DOC_TYPES[k]) throw notFound('Document type'); return k; };

@ApiTags('engage')
@Controller()
export class EngageController {
  constructor(private readonly svc: EngageService) {}

  @Get('notifications') @Secured()
  inbox(@CurrentCtx() ctx: Ctx, @Query('unread') unread?: string, @Query('take') take?: string, @Query('before') before?: string) {
    return this.svc.inbox(ctx.user.id, { unread: unread === '1' || unread === 'true', take: take ? Number(take) || 30 : 30, before });
  }
  @Get('notifications/count') @Secured()
  async count(@CurrentCtx() ctx: Ctx) { return { unread: await this.svc.unread(ctx.user.id) }; }
  @Post('notifications/read-all') @Secured()
  readAll(@CurrentCtx() ctx: Ctx) { return this.svc.read(ctx.user.id, 'all'); }
  @Post('notifications/:id/read') @Secured()
  read(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.read(ctx.user.id, id); }
  @Post('notifications/:id/snooze') @Secured()
  snooze(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() b: SnoozeDto) { return this.svc.snooze(ctx.user.id, id, b.hours); }
  @Get('notifications/preferences') @Secured()
  prefs(@CurrentCtx() ctx: Ctx) { return this.svc.prefs(ctx.user.id); }
  @Put('notifications/preferences') @Secured()
  setPrefs(@CurrentCtx() ctx: Ctx, @Body() b: PrefsDto) { return this.svc.setPrefs(ctx.user.id, b); }

  @Get('send/:type/:id') @Secured()
  sendDefaults(@CurrentCtx() ctx: Ctx, @Param('type') t: string, @Param('id') id: string) { return this.svc.sendDefaults(ctx, docType(t), id); }
  /** Sending is always a person's explicit click in the UI; the AI assistant has no tool for it. */
  @Post('send/:type/:id') @Secured()
  send(@CurrentCtx() ctx: Ctx, @Param('type') t: string, @Param('id') id: string, @Body() b: SendDto) { return this.svc.send(ctx, docType(t), id, b); }

  @Get('dashboard/alerts') @Secured()
  alerts(@CurrentCtx() ctx: Ctx) { return this.svc.alerts(ctx); }
  @Get('dashboard/insights') @Secured()
  insights(@CurrentCtx() ctx: Ctx) { return this.svc.insights(ctx); }
  @Post('dashboard/digest') @Secured('settings:edit')
  digest(@CurrentCtx() ctx: Ctx) { return this.svc.digest(ctx.user, ctx.companyId); }
}
