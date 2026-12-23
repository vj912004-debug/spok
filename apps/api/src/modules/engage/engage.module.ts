import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { FinanceModule } from '../finance/finance.module.js';
import { PurchaseModule } from '../purchase/purchase.module.js';
import { RentalModule } from '../rental/rental.module.js';
import { SalesModule } from '../sales/sales.module.js';
import { ServiceModule } from '../service/service.module.js';
import { EngageController } from './engage.controller.js';
import { EngageService } from './engage.service.js';
import { MessagingGateway } from './messaging.gateway.js';
import { WhatsappSessionService } from './whatsapp-session.service.js';

/** Phase 8 — notifications inbox, e-mail / WhatsApp sending, smart alerts, dashboard insights, daily digest. */
@Module({
  imports: [AuditModule, FinanceModule, PurchaseModule, RentalModule, SalesModule, ServiceModule],
  controllers: [EngageController], providers: [EngageService, MessagingGateway, WhatsappSessionService], exports: [EngageService, MessagingGateway, WhatsappSessionService],
})
export class EngageModule {}
