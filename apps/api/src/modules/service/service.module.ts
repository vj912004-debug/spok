import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { ServiceController } from './service.controller.js';
import { ServiceService } from './service.service.js';

/** Phase 6 — service: tickets, visit reports, oil test reports, warranty/AMC cover, AMC contracts. */
@Module({ imports: [AuditModule], controllers: [ServiceController], providers: [ServiceService], exports: [ServiceService] })
export class ServiceModule {}
