import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { EngageModule } from '../engage/engage.module.js';
import { FinanceModule } from '../finance/finance.module.js';
import { AutomationConfigService } from './automation-config.service.js';
import { GmailIntegrationService } from './gmail.service.js';
import { WhatsappAutomationService } from './whatsapp-automation.service.js';
import { CalendarReminderService } from './calendar.service.js';
import { TallyShantiService } from './tally-shanti.service.js';
import { KnowledgeChatbotService } from './knowledge-chatbot.service.js';
import { FinancialAssistantService } from './financial-assistant.service.js';
import { ApprovalWorkflowService } from './approval-workflow.service.js';
import { AutomationController } from './automation.controller.js';

/** Modular extension for Claude Office Automation, Gmail, WhatsApp Cloud/Task AI, Calendar, Tally/Shanti bridges & KB Chatbot. */
@Module({
  imports: [AuditModule, EngageModule, FinanceModule],
  controllers: [AutomationController],
  providers: [
    AutomationConfigService,
    GmailIntegrationService,
    WhatsappAutomationService,
    CalendarReminderService,
    TallyShantiService,
    KnowledgeChatbotService,
    FinancialAssistantService,
    ApprovalWorkflowService,
  ],
  exports: [
    AutomationConfigService,
    GmailIntegrationService,
    WhatsappAutomationService,
    CalendarReminderService,
    TallyShantiService,
    KnowledgeChatbotService,
    FinancialAssistantService,
    ApprovalWorkflowService,
  ],
})
export class OfficeAutomationModule {}
