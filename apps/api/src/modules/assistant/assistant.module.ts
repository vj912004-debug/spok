import { Module } from '@nestjs/common';
import { MastersModule } from '../../masters/masters.module.js';
import { EngageModule } from '../engage/engage.module.js';
import { FinanceModule } from '../finance/finance.module.js';
import { ServiceModule } from '../service/service.module.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';

/** Phase 9 — the ERP assistant on the Claude API: read-only tools plus draft proposals a person confirms. */
@Module({ imports: [MastersModule, EngageModule, FinanceModule, ServiceModule], controllers: [AssistantController], providers: [AssistantService], exports: [AssistantService] })
export class AssistantModule {}
