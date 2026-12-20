import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { MastersModule } from '../../masters/masters.module.js';
import { SalesController } from './sales.controller.js';
import { SalesService } from './sales.service.js';
import { LeadImportService } from './lead-import.service.js';

/** Phase 2 — Sales & CRM rules (engine hooks), receipts allocation, follow-ups, lead board and import. */
@Module({
  imports: [AuditModule, MastersModule],
  controllers: [SalesController],
  providers: [SalesService, LeadImportService],
  exports: [SalesService],
})
export class SalesModule {}
