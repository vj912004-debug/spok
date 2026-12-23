import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { CostingController, FinanceController, HrController, StatutoryController } from './finance.controller.js';
import { FinanceService } from './finance.service.js';
import { HrService } from './hr.service.js';
import { LedgerService } from './ledger.service.js';

/** Phase 7 — ledger postings, finance reports, GST returns, machine costing, HR basics. */
@Module({ imports: [AuditModule], controllers: [FinanceController, StatutoryController, CostingController, HrController], providers: [LedgerService, FinanceService, HrService], exports: [LedgerService, FinanceService] })
// LedgerService is exported so financial statements can report control-account conflicts.
export class FinanceModule {}
