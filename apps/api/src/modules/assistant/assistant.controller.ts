import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { AssistantService } from './assistant.service.js';

class ChatDto {
  @IsOptional() @IsString() conversationId?: string;
  @IsString() @IsNotEmpty({ message: 'Type a question' }) @MaxLength(4000) message!: string;
}

@ApiTags('assistant')
@Controller('assistant')
export class AssistantController {
  constructor(private readonly svc: AssistantService) {}

  @Get('status') @Secured()
  status(@CurrentCtx() ctx: Ctx) { return this.svc.status(ctx); }
  @Get('conversations') @Secured()
  conversations(@CurrentCtx() ctx: Ctx) { return this.svc.conversations(ctx); }
  @Get('conversations/:id') @Secured()
  conversation(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.conversation(ctx, id); }
  @Post('chat') @Secured()
  chat(@CurrentCtx() ctx: Ctx, @Body() b: ChatDto) { return this.svc.chat(ctx, b); }
  /** The only way an AI proposal becomes a document: the user's own click. It is saved as a DRAFT. */
  @Post('proposals/:id/confirm') @Secured()
  confirm(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.confirm(ctx, id); }
  @Post('proposals/:id/dismiss') @Secured()
  dismiss(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.svc.dismiss(ctx, id); }
  @Get('logs') @Secured()
  logs(@CurrentCtx() ctx: Ctx, @Query('take') take?: string) { return this.svc.logs(ctx, Number(take) || 100); }
}
