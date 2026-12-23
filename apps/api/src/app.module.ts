import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AiModule } from './ai/ai.module.js';
import { CoreModule } from './core/core.module.js';
import { MastersModule } from './masters/masters.module.js';
import { SalesModule } from './modules/sales/sales.module.js';
import { PurchaseModule } from './modules/purchase/purchase.module.js';
import { BillingModule } from './modules/billing/billing.module.js';
import { RentalModule } from './modules/rental/rental.module.js';
import { ServiceModule } from './modules/service/service.module.js';
import { FinanceModule } from './modules/finance/finance.module.js';
import { EngageModule } from './modules/engage/engage.module.js';
import { ImportModule } from './modules/import/import.module.js';
import { AssistantModule } from './modules/assistant/assistant.module.js';
import { WorkspaceModule } from './modules/workspace/workspace.module.js';
import { OfficeAutomationModule } from './modules/automation/automation.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'] }),
    PrismaModule,
    AuditModule,
    AuthModule,
    CoreModule,
    MastersModule,
    SalesModule,
    PurchaseModule,
    BillingModule,
    RentalModule,
    ServiceModule,
    FinanceModule,
    EngageModule,
    AssistantModule,
    ImportModule,
    WorkspaceModule,
    OfficeAutomationModule,
    AiModule,
  ],
})
export class AppModule {}
