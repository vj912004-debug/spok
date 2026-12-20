'use client';

import type { ReactNode } from 'react';

/** Plain report table used by the finance, statutory and HR screens. */
export function RTable({ head, children, foot, right = [] }: { head: ReactNode[]; children: ReactNode; foot?: ReactNode; right?: number[] }) {
  return (
    <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
      <table className="w-full text-[13px]">
        <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]">
          <tr>{head.map((h, i) => <th key={i} className={`px-3 py-2 ${right.includes(i) ? 'text-right' : ''}`}>{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
        {foot ? <tfoot className="border-t-2 border-[var(--border)] font-semibold">{foot}</tfoot> : null}
      </table>
    </div>
  );
}
export const td = 'px-3 py-1.5';
export const tdr = 'px-3 py-1.5 text-right tabular-nums';
