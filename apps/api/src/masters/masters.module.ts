import { Module } from '@nestjs/common';
import { MastersController } from './masters.controller.js';
import { MastersService } from './masters.service.js';
import { MachineRecordService } from './machine-record.service.js';
import { GstinLookupService } from './gstin-lookup.service.js';
import { SettingsController } from '../settings/settings.controller.js';
import { AuditModule } from '../audit/audit.module.js';

@Module({
  imports: [AuditModule],
  controllers: [MastersController, SettingsController],
  providers: [MastersService, MachineRecordService, GstinLookupService],
  exports: [MastersService, MachineRecordService, GstinLookupService],
})
export class MastersModule {}
