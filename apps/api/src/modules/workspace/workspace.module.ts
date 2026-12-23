import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { CoreModule } from '../../core/core.module.js';
import { FinanceModule } from '../finance/finance.module.js';
import { WorkspaceController } from './workspace.controller.js';
import { WorkspaceService } from './workspace.service.js';

@Module({
  imports: [AuditModule, CoreModule, FinanceModule],
  controllers: [WorkspaceController],
  providers: [WorkspaceService],
})
export class WorkspaceModule {}
