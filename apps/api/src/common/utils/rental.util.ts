const DAY_MS = 86_400_000;

/** Chargeable days, counting both the first and last calendar date (min 1). */
export function inclusiveDays(start: Date, end: Date): number {
  const s = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const e = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  return Math.max(1, Math.floor((e - s) / DAY_MS) + 1);
}

/** Number of billable rate units for a booking cycle (weeks/months are rounded up). */
export function cycleUnits(cycle: string, days: number): number {
  if (cycle === 'WEEKLY') return Math.ceil(days / 7);
  if (cycle === 'MONTHLY') return Math.ceil(days / 30);
  return days; // DAILY / CUSTOM → per day
}
