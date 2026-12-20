import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { RentalController } from './rental.controller.js';
import { RentalService } from './rental.service.js';

/** Phase 5 — rental: booking, yard dispatch, return, inspection, deposit, monthly rent invoices. */
@Module({ imports: [AuditModule], controllers: [RentalController], providers: [RentalService], exports: [RentalService] })
export class RentalModule {}
