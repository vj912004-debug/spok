import { Global, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { DomainErrorFilter } from './domain-error.filter.js';
import { AuditModule } from '../audit/audit.module.js';
import { CompanyGuard } from './company-context.js';
import { NumberingService } from './numbering.service.js';
import { DocumentsService } from './documents.service.js';
import { MachineTimelineService } from './machine-timeline.service.js';
import { SearchService } from './search.service.js';
import { AttachmentsController, AttachmentsService } from './attachments.js';
import { CoreController } from './core.controller.js';
import { ExcelService } from './excel.service.js';
import { SettingsService } from './settings.service.js';
import { IntegrationConfigService } from './integration-config.service.js';
import { NotifyService } from './notify.service.js';
import { StockService } from './stock.service.js';
import { DocEngineService } from './doc-engine.service.js';
import { DocPdfService } from './doc-pdf.service.js';
import { DocsController } from './docs.controller.js';

/** Shared building blocks every module uses: company context, numbering, links, timeline, files, search, Excel. */
@Global()
@Module({
  imports: [AuditModule],
  controllers: [CoreController, AttachmentsController, DocsController],
  providers: [{ provide: APP_FILTER, useClass: DomainErrorFilter }, CompanyGuard, NumberingService, DocumentsService, MachineTimelineService, SearchService, AttachmentsService, ExcelService, SettingsService, IntegrationConfigService, NotifyService, StockService, DocEngineService, DocPdfService],
  exports: [CompanyGuard, NumberingService, DocumentsService, MachineTimelineService, SearchService, ExcelService, SettingsService, IntegrationConfigService, NotifyService, StockService, DocEngineService, DocPdfService],
})
export class CoreModule {}
