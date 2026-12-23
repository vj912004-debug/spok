import { Module } from '@nestjs/common';
import { AuditModule } from '../../audit/audit.module.js';
import { PurchaseController } from './purchase.controller.js';
import { PurchaseService } from './purchase.service.js';
import { InventoryControlService } from './inventory-control.service.js';

/** Phase 3 — engineering, MRP, purchase, stores and bill passing (engine hooks + reports). */
@Module({ imports: [AuditModule], controllers: [PurchaseController], providers: [PurchaseService, InventoryControlService], exports: [PurchaseService] })
export class PurchaseModule {}
