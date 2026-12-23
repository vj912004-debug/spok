import { Injectable, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { dec } from '@sumesh/domain';
import { DocEngineService, type DocInput, type DocWithLines } from '../../core/doc-engine.service.js';
import { StockService } from '../../core/stock.service.js';
import { BusinessError } from '../../core/business-error.js';
import type { Ctx } from '../../core/company-context.js';

type Tx = Prisma.TransactionClient;
const dataOf = (x: { data: Prisma.JsonValue | null }) => ((x.data as Record<string, unknown> | null) ?? {});
const APPROVERS = ['STORE_MANAGER', 'DIRECTOR'];

/**
 * Stock transfer, physical count, approved adjustment and scrap.
 * Counts record differences and do not change stock. Adjustments and scrap
 * change stock only after approval by another authorised user.
 */
@Injectable()
export class InventoryControlService implements OnModuleInit {
  constructor(private readonly engine: DocEngineService, private readonly stock: StockService) {}

  onModuleInit() {
    this.engine.register('STR', {
      onSubmit: (_tx, _ctx, doc) => {
        this.requireLines(doc);
        if (!doc.warehouseId || !doc.toWarehouseId) throw new BusinessError('Choose the source and destination stores.');
        if (doc.warehouseId === doc.toWarehouseId) throw new BusinessError('The source and destination stores must be different.');
      },
      onApproved: async (tx, ctx, doc) => {
        if (!doc.warehouseId || !doc.toWarehouseId || doc.warehouseId === doc.toWarehouseId) throw new BusinessError('Choose different source and destination stores.');
        for (const l of doc.lines) {
          if (!l.itemId || await this.isService(tx, l.itemId)) continue;
          if (dec(l.qty).lte(0)) throw new BusinessError(`Line ${l.lineNo}: transfer quantity must be more than zero.`);
          await this.assertUnreserved(tx, ctx, l.itemId, doc.warehouseId, l.qty.toString(), l.lineNo);
          const base = { companyId: ctx.companyId, itemId: l.itemId, date: doc.docDate, docId: doc.id, docType: 'STR', docNo: doc.docNo, batchNo: l.batchNo, serialNo: l.serialNo };
          const out = await this.stock.move(tx, { ...base, warehouseId: doc.warehouseId, qty: dec(l.qty).neg() });
          await this.stock.move(tx, { ...base, warehouseId: doc.toWarehouseId, qty: l.qty.toString(), rate: out?.rate.toString() ?? '0' });
        }
      },
    });

    this.engine.register('STC', {
      beforeSave: (tx, ctx, type, input, existing) => this.snapshot(tx, ctx, type, input, existing),
      onSubmit: async (tx, ctx, doc) => {
        this.requireLines(doc);
        await this.refreshCount(tx, ctx, doc);
      },
      mapConvert: (_tx, _ctx, src, target, input) => {
        if (src.docType !== 'STC' || target !== 'STA') return;
        const lines = (input.lines ?? []).flatMap((l) => {
          const diff = dec(String(l.data?.difference ?? 0));
          if (diff.isZero()) return [];
          return [{ ...l, qty: diff.abs().toFixed(3), data: { ...(l.data ?? {}), direction: diff.gt(0) ? 'INCREASE' : 'DECREASE', bookQty: l.data?.bookQty ?? '0', fromCount: true } }];
        });
        if (!lines.length) throw new BusinessError('The stock count has no differences to adjust.');
        input.lines = lines;
        input.fields = { ...(input.fields ?? {}), warehouseId: src.warehouseId, refNo: src.docNo, reason: `Difference found in stock count ${src.docNo}` };
      },
    });

    this.engine.register('STA', {
      beforeSave: (tx, ctx, type, input, existing) => this.snapshot(tx, ctx, type, input, existing),
      onSubmit: async (tx, ctx, doc) => {
        this.requireLines(doc);
        for (const l of doc.lines) {
          const d = dataOf(l);
          if (!l.itemId) throw new BusinessError(`Line ${l.lineNo}: choose an item.`);
          if (!['INCREASE', 'DECREASE'].includes(String(d.direction ?? ''))) throw new BusinessError(`Line ${l.lineNo}: choose increase or decrease.`);
          if (dec(l.qty).lte(0)) throw new BusinessError(`Line ${l.lineNo}: adjustment quantity must be more than zero.`);
        }
        await this.checkCountReference(tx, ctx, doc);
        return [{ reason: `Stock adjustment ${doc.docNo}: ${String(dataOf(doc).reason ?? '')}`, roles: APPROVERS }];
      },
      onApproved: async (tx, ctx, doc) => {
        if (!doc.warehouseId) throw new BusinessError('Choose the store.');
        for (const l of doc.lines) {
          if (!l.itemId) continue;
          const d = dataOf(l);
          const current = await this.balance(tx, ctx, l.itemId, doc.warehouseId);
          if (d.bookQty !== undefined && !dec(String(d.bookQty)).eq(current.qty)) {
            throw new BusinessError(`Line ${l.lineNo}: stock changed from ${dec(String(d.bookQty)).toString()} to ${current.qty} after this adjustment was prepared. Edit the draft and submit it again.`);
          }
          const increase = d.direction === 'INCREASE';
          if (!increase) await this.assertUnreserved(tx, ctx, l.itemId, doc.warehouseId, l.qty.toString(), l.lineNo);
          const rate = dec(current.qty).gt(0) ? dec(current.value).div(dec(current.qty)) : await this.purchaseCost(tx, l.itemId);
          await this.stock.move(tx, {
            companyId: ctx.companyId, itemId: l.itemId, warehouseId: doc.warehouseId, date: doc.docDate,
            qty: increase ? l.qty.toString() : dec(l.qty).neg(), rate: increase ? rate.toString() : undefined,
            docId: doc.id, docType: 'STA', docNo: doc.docNo, batchNo: l.batchNo, serialNo: l.serialNo,
          });
        }
      },
    });

    this.engine.register('SCP', {
      onSubmit: (_tx, _ctx, doc) => {
        this.requireLines(doc);
        for (const l of doc.lines) {
          if (!l.itemId) throw new BusinessError(`Line ${l.lineNo}: choose an item.`);
          if (dec(l.qty).lte(0)) throw new BusinessError(`Line ${l.lineNo}: scrap quantity must be more than zero.`);
        }
        return [{ reason: `Scrap ${doc.docNo}: ${String(dataOf(doc).reason ?? '')}`, roles: APPROVERS }];
      },
      onApproved: async (tx, ctx, doc) => {
        if (!doc.warehouseId) throw new BusinessError('Choose the store to scrap from.');
        const scrap = await tx.warehouse.findFirst({ where: { kind: 'SCRAP', isActive: true }, orderBy: { code: 'asc' }, select: { id: true } });
        if (!scrap) throw new BusinessError('Set up a store of type "Scrap" before approving scrap.');
        if (scrap.id === doc.warehouseId) throw new BusinessError('Scrap material from a store other than the scrap store.');
        for (const l of doc.lines) {
          if (!l.itemId) continue;
          await this.assertUnreserved(tx, ctx, l.itemId, doc.warehouseId, l.qty.toString(), l.lineNo);
          const base = { companyId: ctx.companyId, itemId: l.itemId, date: doc.docDate, docId: doc.id, docType: 'SCP', docNo: doc.docNo, batchNo: l.batchNo, serialNo: l.serialNo };
          const out = await this.stock.move(tx, { ...base, warehouseId: doc.warehouseId, qty: dec(l.qty).neg() });
          await this.stock.move(tx, { ...base, warehouseId: scrap.id, qty: l.qty.toString(), rate: out?.rate.toString() ?? '0' });
        }
      },
    });
  }

  private requireLines(doc: DocWithLines) {
    if (!doc.lines.length) throw new BusinessError('Add at least one item line before submitting.');
  }

  private async isService(tx: Tx, itemId: string) {
    const item = await tx.product.findUnique({ where: { id: itemId }, select: { productType: true } });
    return item?.productType === 'SERVICE';
  }

  private async balance(tx: Tx, ctx: Ctx, itemId: string, warehouseId: string) {
    const row = await tx.stockBalance.findUnique({ where: { companyId_itemId_warehouseId: { companyId: ctx.companyId, itemId, warehouseId } } });
    return { qty: row?.qty.toString() ?? '0', value: row?.value.toString() ?? '0', reserved: row?.reservedQty.toString() ?? '0' };
  }

  private async purchaseCost(tx: Tx, itemId: string) {
    const item = await tx.product.findUnique({ where: { id: itemId }, select: { purchaseCost: true } });
    return dec(item?.purchaseCost.toString() ?? 0);
  }

  private async assertUnreserved(tx: Tx, ctx: Ctx, itemId: string, warehouseId: string, qty: string, lineNo: number) {
    const b = await this.balance(tx, ctx, itemId, warehouseId);
    const free = dec(b.qty).sub(dec(b.reserved));
    if (dec(qty).gt(free)) {
      throw new BusinessError(`Line ${lineNo}: only ${free.toString()} is available after reservations (${b.qty} on hand, ${b.reserved} reserved), but ${dec(qty).toString()} was requested.`);
    }
  }

  private warehouseOf(input: DocInput, existing: DocWithLines | null) {
    const v = input.fields?.warehouseId;
    if (v !== undefined) return v ? String(v) : null;
    return existing?.warehouseId ?? null;
  }

  /** Store the book quantity and difference on count and adjustment lines. */
  private async snapshot(tx: Tx, ctx: Ctx, type: string, input: DocInput, existing: DocWithLines | null) {
    const wh = this.warehouseOf(input, existing);
    const lines = input.lines;
    if (!lines || !wh) return;
    const seen = new Set<string>();
    for (const [i, l] of lines.entries()) {
      if (!l.itemId) continue;
      const key = `${l.itemId}|${l.batchNo ?? ''}|${l.serialNo ?? ''}`;
      if (seen.has(key)) throw new BusinessError(`Line ${i + 1}: the same item is listed more than once.`);
      seen.add(key);
      const b = await this.balance(tx, ctx, l.itemId, wh);
      const keepCountBook = type === 'STA' && l.data?.fromCount === true && l.data?.bookQty !== undefined;
      const data: Record<string, unknown> = { ...(l.data ?? {}), bookQty: keepCountBook ? String(l.data!.bookQty) : dec(b.qty).toFixed(3) };
      if (type === 'STC') {
        data.difference = dec(l.qty ?? 0).sub(dec(b.qty)).toFixed(3);
      }
      l.data = data;
    }
  }

  private async refreshCount(tx: Tx, ctx: Ctx, doc: DocWithLines) {
    if (!doc.warehouseId) throw new BusinessError('Choose the store counted.');
    const seen = new Set<string>();
    for (const l of doc.lines) {
      if (!l.itemId) throw new BusinessError(`Line ${l.lineNo}: choose an item.`);
      if (seen.has(l.itemId)) throw new BusinessError(`Line ${l.lineNo}: the same item is listed more than once.`);
      seen.add(l.itemId);
      const b = await this.balance(tx, ctx, l.itemId, doc.warehouseId);
      await tx.docLine.update({
        where: { id: l.id },
        data: { data: { ...dataOf(l), bookQty: dec(b.qty).toFixed(3), difference: dec(l.qty).sub(dec(b.qty)).toFixed(3) } },
      });
    }
  }

  private async checkCountReference(tx: Tx, ctx: Ctx, doc: DocWithLines) {
    if (!doc.refNo) return;
    const count = await tx.doc.findFirst({ where: { companyId: ctx.companyId, docType: 'STC', docNo: doc.refNo }, include: { lines: true } });
    if (!count) throw new BusinessError(`Stock count ${doc.refNo} was not found.`);
    if (!['APPROVED', 'CLOSED'].includes(count.status)) throw new BusinessError(`Approve stock count ${doc.refNo} before adjusting from it.`);
    if (count.warehouseId !== doc.warehouseId) throw new BusinessError(`Stock count ${doc.refNo} belongs to a different store.`);
  }
}
