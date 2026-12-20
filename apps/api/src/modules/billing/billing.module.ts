import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { BillingController } from './billing.controller.js';
import { BillingService } from './billing.service.js';
import { EinvoiceGateway } from './einvoice.gateway.js';
import { ProductionService } from './production.service.js';

/** Phase 4 — production, QC, dispatch and sales billing (engine hooks, e-invoice / e-way bill gateway). */
@Module({ imports: [AuditModule], controllers: [BillingController], providers: [ProductionService, BillingService, EinvoiceGateway], exports: [BillingService, ProductionService] })
export class BillingModule {}
