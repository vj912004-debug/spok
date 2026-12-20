import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';


import { PermissionsGuard } from '../common/guards/permissions.guard.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../common/decorators/current-user.decorator.js';
import { AiChatDto, AiAssistDto, AiSearchDto } from './dto/ai.dto.js';
import { AiChatService } from './ai-chat.service.js';
import { AiAssistService } from './ai-assist.service.js';
import { AiSearchService } from './ai-search.service.js';
import { AiDocumentService } from './ai-document.service.js';
import { AiSettingsService } from './ai-settings.service.js';
import { AiNextActionsService } from './ai-next-actions.service.js';
import { Inject } from '@nestjs/common';
import { LLM_PROVIDER, type LlmProvider } from './providers/llm.types.js';

@Controller('ai')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AiController {
  constructor(
    private readonly chat: AiChatService,
    private readonly assist: AiAssistService,
    private readonly search: AiSearchService,
    private readonly documents: AiDocumentService,
    private readonly settings: AiSettingsService,
    private readonly nextActions: AiNextActionsService,
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
  ) {}

  @Get('status')
  @RequirePermissions('dashboard:view')
  async status() {
    const org = await this.settings.assertOrgEnabled();
    const llmOn = this.llm.available;
    const orgOn = org.enabled;
    return {
      enabled: llmOn && orgOn,
      llmConfigured: llmOn,
      orgEnabled: orgOn,
      autonomyLevel: org.autonomyLevel,
      provider: this.llm.name,
      mode: !orgOn ? 'org-disabled' : llmOn ? 'llm+tools' : 'tools-only',
      note: !orgOn
        ? 'AI is off in Settings → AI. Turn on “Enable AI features” to use the assistant.'
        : llmOn
          ? 'AI assistant ready (drafts only — never invents GST/stock/money).'
          : 'LLM offline — ERP tool lookups still work. Set AI_ENABLED + ANTHROPIC_API_KEY on the API server.',
    };
  }

  @Get('next-actions')
  @RequirePermissions('dashboard:view')
  getNextActions(@CurrentUser() user: AuthUser) {
    return this.nextActions.list(user);
  }

  @Get('forecasts')
  @RequirePermissions('dashboard:view')
  forecasts() {
    return this.nextActions.forecasts();
  }

  @Get('conversations')
  @RequirePermissions('dashboard:view')
  listConversations(@CurrentUser() user: AuthUser) {
    return this.chat.listConversations(user);
  }

  @Get('conversations/:id')
  @RequirePermissions('dashboard:view')
  getConversation(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.chat.getConversation(user, id);
  }

  @Post('chat')
  @RequirePermissions('dashboard:view')
  chatMessage(@Body() dto: AiChatDto, @CurrentUser() user: AuthUser) {
    return this.chat.chat(user, dto);
  }

  @Post('search')
  @RequirePermissions('dashboard:view')
  nlSearch(@Body() dto: AiSearchDto, @CurrentUser() user: AuthUser) {
    return this.search.search(user, dto.query);
  }

  @Post('assist')
  @RequirePermissions('dashboard:view')
  formAssist(@Body() dto: AiAssistDto, @CurrentUser() user: AuthUser) {
    return this.assist.assist(user, dto);
  }

  @Post('documents')
  @RequirePermissions('dashboard:view')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 12 * 1024 * 1024 },
    }),
  )
  uploadDocument(
    @UploadedFile()
    file: { originalname: string; mimetype: string; buffer: Buffer; size: number } | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file?.buffer) {
      return { error: 'No file uploaded', note: 'Send multipart field “file”.' };
    }
    return this.documents.ingest(user, {
      originalname: file.originalname,
      mimetype: file.mimetype,
      buffer: file.buffer,
      size: file.size,
    });
  }

  @Get('documents')
  @RequirePermissions('dashboard:view')
  listDocuments(@CurrentUser() user: AuthUser) {
    return this.documents.list(user);
  }

  @Get('settings')
  @RequirePermissions('roles:view')
  getSettings() {
    return this.settings.get();
  }

  @Post('settings')
  @RequirePermissions('roles:edit')
  saveSettings(@Body() body: Record<string, unknown>) {
    return this.settings.upsert(body as any);
  }

  @Get('usage')
  @RequirePermissions('roles:view')
  usage() {
    return this.settings.usage();
  }
}
