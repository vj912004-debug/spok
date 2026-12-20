import Decimal from 'decimal.js';

export type StockBal = { qty: Decimal.Value; value: Decimal.Value };
export type StockResult =
  | { ok: true; qty: string; value: string; rate: string; moveValue: string }
  | { ok: false; error: string; available: string };

/**
 * Weighted-average stock. Receipts (qty > 0) add value at their rate (or the
 * current average when no rate is given); issues (qty < 0) leave at the average.
 * An issue that would take stock below zero is refused unless allowed.
 */
export function applyStockMove(bal: StockBal, qtyIn: Decimal.Value, rateIn: Decimal.Value | undefined, allowNegative: boolean): StockResult {
  const qty = new Decimal(qtyIn);
  const curQty = new Decimal(bal.qty);
  const curVal = new Decimal(bal.value);
  const avg = curQty.gt(0) ? curVal.div(curQty) : new Decimal(rateIn ?? 0);
  if (qty.lt(0) && !allowNegative && curQty.add(qty).lt(0)) {
    return { ok: false, error: `Not enough stock: ${curQty.toString()} available, ${qty.abs().toString()} needed.`, available: curQty.toFixed(3) };
  }
  const rate = qty.gt(0) && rateIn !== undefined ? new Decimal(rateIn) : avg;
  const moveValue = qty.mul(rate).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const newQty = curQty.add(qty);
  const newVal = newQty.isZero() ? new Decimal(0) : curVal.add(moveValue);
  return { ok: true, qty: newQty.toFixed(3), value: newVal.toFixed(2), rate: rate.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2), moveValue: moveValue.toFixed(2) };
}

/** Free stock = on hand − reserved (never below zero). */
export function freeStock(onHand: Decimal.Value, reserved: Decimal.Value): string {
  return Decimal.max(0, new Decimal(onHand).sub(new Decimal(reserved))).toFixed(3);
}
