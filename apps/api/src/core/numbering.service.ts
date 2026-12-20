import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DEFAULT_SERIES_PATTERN, docType, formatDocNo, fyCode, fyRange } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { BusinessError } from './business-error.js';

type Tx = Prisma.TransactionClient | PrismaService;

/**
 * Document numbers per company × document type × financial year,
 * e.g. SP/TI/26-27/0001. Numbers are issued inside the caller's transaction
 * with an atomic increment, so two users never get the same number and a
 * rolled-back save does not consume one.
 */
@Injectable()
export class NumberingService {
  constructor(private readonly prisma: PrismaService) {}

  /** Financial year row for a date, created on first use (April–March). */
  async fyFor(tx: Tx, companyId: string, date: Date) {
    const range = fyRange(date);
    const found = await tx.financialYear.findUnique({ where: { companyId_code: { companyId, code: range.code } } });
    if (found) {
      if (found.isClosed) throw new BusinessError(`Financial year ${range.code} is closed. Pick a date in an open year.`);
      return found;
    }
    return tx.financialYear.upsert({
      where: { companyId_code: { companyId, code: range.code } },
      update: {},
      create: {
        companyId,
        code: range.code,
        startDate: new Date(`${range.start}T00:00:00Z`),
        endDate: new Date(`${range.end}T00:00:00Z`),
      },
    });
  }

  /** Issue the next number. Call inside the transaction that inserts the document. */
  async next(tx: Tx, companyId: string, code: string, date: Date = new Date()): Promise<string> {
    const def = docType(code);
    const company = await tx.company.findUniqueOrThrow({ where: { id: companyId }, select: { code: true } });
    const fy = await this.fyFor(tx, companyId, date);
    await tx.docSeries.upsert({
      where: { companyId_docType_fyId: { companyId, docType: code, fyId: fy.id } },
      update: {},
      create: { companyId, docType: code, fyId: fy.id, prefix: def.prefix, pattern: DEFAULT_SERIES_PATTERN },
    });
    const series = await tx.docSeries.update({
      where: { companyId_docType_fyId: { companyId, docType: code, fyId: fy.id } },
      data: { lastValue: { increment: 1 } },
    });
    if (!series.isActive) throw new BusinessError(`The ${def.label} number series is switched off for ${fy.code}.`);
    return formatDocNo(series.pattern, {
      company: company.code,
      prefix: series.prefix,
      fy: fy.code,
      seq: series.lastValue,
      padding: series.padding,
    });
  }

  /** What the next number would be, without issuing it (for display). */
  async preview(companyId: string, code: string, date: Date = new Date()): Promise<string> {
    const def = docType(code);
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: companyId }, select: { code: true } });
    const fyc = fyCode(date);
    const fy = await this.prisma.financialYear.findUnique({ where: { companyId_code: { companyId, code: fyc } } });
    const series = fy
      ? await this.prisma.docSeries.findUnique({ where: { companyId_docType_fyId: { companyId, docType: code, fyId: fy.id } } })
      : null;
    return formatDocNo(series?.pattern ?? DEFAULT_SERIES_PATTERN, {
      company: company.code,
      prefix: series?.prefix ?? def.prefix,
      fy: fyc,
      seq: (series?.lastValue ?? 0) + 1,
      padding: series?.padding ?? 4,
    });
  }
}
