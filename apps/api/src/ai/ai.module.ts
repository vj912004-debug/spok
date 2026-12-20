import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiController } from './ai.controller.js';
import { AiChatService } from './ai-chat.service.js';
import { AiAssistService } from './ai-assist.service.js';
import { AiSearchService } from './ai-search.service.js';
import { AiDocumentService } from './ai-document.service.js';
import { AiToolsService } from './ai-tools.service.js';
import { AiSettingsService } from './ai-settings.service.js';
import { AiNextActionsService } from './ai-next-actions.service.js';
import { LLM_PROVIDER } from './providers/llm.types.js';
import { OpenAiCompatibleProvider } from './providers/openai-compatible.provider.js';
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
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const enabled = (config.get<string>('AI_ENABLED') || 'false').toLowerCase() === 'true';
        const key = config.get<string>('AI_API_KEY')?.trim();
        if (enabled && key) {
          return new OpenAiCompatibleProvider(config);
        }
        return new DisabledLlmProvider();
      },
    },
  ],
  exports: [AiToolsService, LLM_PROVIDER],
})
export class AiModule {}
