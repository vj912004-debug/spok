import { BadRequestException, Controller, Get, Param, Post, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { ImportService } from './import.service.js';

type UploadFile = { buffer: Buffer; size: number; originalname: string };

/** Phase 10 — data migration: templates, dry run, then an all-or-nothing import. */
@ApiTags('import')
@Controller('import')
export class ImportController {
  constructor(private readonly svc: ImportService) {}

  @Get('kinds') @Secured()
  kinds(@CurrentCtx() ctx: Ctx) { return this.svc.kinds(ctx); }

  @Get('template/:kind') @Secured()
  async template(@Param('kind') kind: string, @Res() res: Response) {
    const f = await this.svc.template(kind);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${f.fileName}"`);
    res.send(f.buffer);
  }

  /** Copies the pre-v2 tables (leads, quotations, orders, invoices, POs) into the archive. dryRun defaults to true. */
  @Post('legacy') @Secured()
  legacy(@CurrentCtx() ctx: Ctx, @Query('dryRun') dryRun?: string) { return this.svc.legacy(ctx, dryRun !== 'false'); }

  /** Upload .xlsx or .csv. dryRun defaults to true: nothing is written until dryRun=false. */
  @Post(':kind') @Secured()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  async run(@CurrentCtx() ctx: Ctx, @Param('kind') kind: string, @UploadedFile() file: UploadFile | undefined, @Query('dryRun') dryRun?: string, @Query('cutOver') cutOver?: string) {
    if (!file) throw new BadRequestException('Attach the filled-in template (.xlsx or .csv).');
    const rows = await this.svc.rows(file);
    return this.svc.run(ctx, kind, rows, { dryRun: dryRun !== 'false', cutOver });
  }
}
