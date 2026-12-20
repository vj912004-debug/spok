import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Decimal, applyStockMove, dec, money2 } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { BusinessError } from './business-error.js';
import { SettingsService } from './settings.service.js';

type Tx = Prisma.TransactionClient;

export type StockMoveInput = {
  companyId: string;
  itemId: string;
  warehouseId: string;
  date: Date;
  qty: Decimal.Value; // positive in, negative out
  rate?: Decimal.Value; // for receipts; issues go out at moving average
  docId?: string;
  docType?: string;
  docNo?: string;
  batchNo?: string | null;
  serialNo?: string | null;
};

/**
 * Stock ledger with weighted average cost. Receipts add value at their rate;
 * issues leave at the current average. Stock cannot go negative unless the
 * `stock.allowNegative` setting is on.
 */
@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService, private readonly settings: SettingsService) {}

  async move(tx: Tx, m: StockMoveInput, allowNegative?: boolean) {
    const qty = dec(m.qty);
    if (qty.isZero()) return null;
    const key = { companyId_itemId_warehouseId: { companyId: m.companyId, itemId: m.itemId, warehouseId: m.warehouseId } };
    // lock the balance row for this item/location
    await tx.stockBalance.upsert({ where: key, update: {}, create: { companyId: m.companyId, itemId: m.itemId, warehouseId: m.warehouseId } });
    await tx.$executeRaw`SELECT 1 FROM "StockBalance" WHERE "companyId" = ${m.companyId} AND "itemId" = ${m.itemId} AND "warehouseId" = ${m.warehouseId} FOR UPDATE`;
    const bal = await tx.stockBalance.findUniqueOrThrow({ where: key });
    const allow = qty.gt(0) ? true : allowNegative ?? (await this.settings.bool('stock.allowNegative'));
    const r = applyStockMove({ qty: bal.qty.toString(), value: bal.value.toString() }, qty, m.rate !== undefined ? dec(m.rate) : undefined, allow);
    if (!r.ok) {
      const item = await tx.product.findUnique({ where: { id: m.itemId }, select: { name: true, productCode: true } });
      const wh = await tx.warehouse.findUnique({ where: { id: m.warehouseId }, select: { name: true } });
      throw new BusinessError(`Not enough stock of ${item?.productCode ?? ''} ${item?.name ?? 'item'} in ${wh?.name ?? 'the store'}: ${r.available} available, ${qty.abs().toString()} needed.`);
    }
    await tx.stockBalance.update({ where: key, data: { qty: r.qty, value: r.value } });
    return tx.stockMove.create({
      data: {
        companyId: m.companyId, itemId: m.itemId, warehouseId: m.warehouseId, moveDate: m.date,
        docId: m.docId, docType: m.docType, docNo: m.docNo,
        qtyIn: qty.gt(0) ? qty.toFixed(3) : '0', qtyOut: qty.lt(0) ? qty.abs().toFixed(3) : '0',
        rate: r.rate, value: money2(dec(r.moveValue).abs()), batchNo: m.batchNo ?? null, serialNo: m.serialNo ?? null,
        balanceQty: r.qty,
      },
    });
  }

  /** Reverse every move of a document (used when it is cancelled). */
  async reverseDoc(tx: Tx, docId: string, date = new Date()) {
    const moves = await tx.stockMove.findMany({ where: { docId }, orderBy: { createdAt: 'asc' } });
    for (const mv of moves) {
      const q = dec(mv.qtyIn).sub(dec(mv.qtyOut)).neg();
      await this.move(tx, {
        companyId: mv.companyId, itemId: mv.itemId, warehouseId: mv.warehouseId, date, qty: q,
        rate: mv.rate.toString(), docId: undefined, docType: mv.docType ? `${mv.docType}-REV` : 'REV', docNo: mv.docNo ?? undefined,
      }, true);
    }
    return moves.length;
  }

  async reserve(tx: Tx, companyId: string, itemId: string, warehouseId: string, qty: Decimal.Value) {
    const key = { companyId_itemId_warehouseId: { companyId, itemId, warehouseId } };
    await tx.stockBalance.upsert({ where: key, update: {}, create: { companyId, itemId, warehouseId } });
    const bal = await tx.stockBalance.findUniqueOrThrow({ where: key });
    const next = Decimal.max(0, dec(bal.reservedQty).add(dec(qty)));
    return tx.stockBalance.update({ where: key, data: { reservedQty: next.toFixed(3) } });
  }
}
