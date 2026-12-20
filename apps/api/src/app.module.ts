import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AiModule } from './ai/ai.module.js';
import { CoreModule } from './core/core.module.js';
import { MastersModule } from './masters/masters.module.js';
import { SalesModule } from './modules/sales/sales.module.js';
import { PurchaseModule } from './modules/purchase/purchase.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'] }),
    PrismaModule,
    AuditModule,
    AuthModule,
    CoreModule,
    MastersModule,
    SalesModule,
    PurchaseModule,
    AiModule,
  ],
})
export class AppModule {}
