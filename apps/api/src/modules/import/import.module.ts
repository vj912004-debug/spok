import { Module } from '@nestjs/common';
import { FinanceModule } from '../finance/finance.module.js';
import { ImportController } from './import.controller.js';
import { ImportService } from './import.service.js';

@Module({ imports: [FinanceModule], controllers: [ImportController], providers: [ImportService] })
export class ImportModule {}
