import { Module } from '@nestjs/common';
import { AiController } from './ai.controller.js';
import { AiChatService } from './ai-chat.service.js';
import { AiAssistService } from './ai-assist.service.js';
import { AiSearchService } from './ai-search.service.js';
import { AiDocumentService } from './ai-document.service.js';
import { AiToolsService } from './ai-tools.service.js';
import { AiSettingsService } from './ai-settings.service.js';
import { AiNextActionsService } from './ai-next-actions.service.js';
import { LLM_PROVIDER } from './providers/llm.types.js';
import { ClaudeLlmProvider, claudeSettings } from './providers/claude.provider.js';
import { DisabledLlmProvider } from './providers/disabled.provider.js';

@Module({
  controllers: [AiController],
  providers: [
    AiToolsService,
    AiChatService,
    AiAssistService,
    AiSearchService,
    AiDocumentService,
    AiSettingsService,
    AiNextActionsService,
    {
      provide: LLM_PROVIDER,
      useFactory: () => (claudeSettings().enabled ? new ClaudeLlmProvider() : new DisabledLlmProvider()),
    },
  ],
  exports: [AiToolsService, LLM_PROVIDER],
})
export class AiModule {}
