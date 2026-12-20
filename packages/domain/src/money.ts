import Decimal from 'decimal.js';

/**
 * Money and quantity helpers. Amounts are carried as strings or Decimal,
 * never as JS floats. The database stores Decimal(14,2) / Decimal(14,3).
 */
export type Numeric = Decimal.Value | { toString(): string } | null | undefined;

export function dec(v: Numeric): Decimal {
  if (v === null || v === undefined || v === '') return new Decimal(0);
  try {
    return new Decimal(typeof v === 'object' && !(v instanceof Decimal) ? v.toString() : (v as Decimal.Value));
  } catch {
    return new Decimal(0);
  }
}

/** Round half-up to 2 places (paise). */
export const money = (v: Numeric): Decimal => dec(v).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
/** Round half-up to 3 places (quantity). */
export const qty = (v: Numeric): Decimal => dec(v).toDecimalPlaces(3, Decimal.ROUND_HALF_UP);

/** Fixed-2 string for API responses and Prisma Decimal writes. */
export const money2 = (v: Numeric): string => money(v).toFixed(2);

export function sumMoney(values: Numeric[]): Decimal {
  return values.reduce<Decimal>((s, v) => s.add(dec(v)), new Decimal(0)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

/** Integer paise, for places that need an integer (e.g. payment gateways). */
export const toPaise = (v: Numeric): bigint => BigInt(money(v).mul(100).toFixed(0));
export const fromPaise = (p: bigint | number): Decimal => new Decimal(p.toString()).div(100);

export { Decimal };
