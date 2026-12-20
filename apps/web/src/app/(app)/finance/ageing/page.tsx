'use client';

import { useEffect, useState } from 'react';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { DateIn, Empty, ErrorNote, Field, PageHeader, SelectIn, inr } from '@/components/erp/kit';
import { RTable, td, tdr } from '@/components/erp/report';

type Ageing = { asOf: string; buckets: string[]; rows: { partyId: string; party: string; buckets: string[]; total: string; items: number; oldestDays: number }[]; totals: string[]; total: string };

/** Receivables / payables ageing by days past due. */
export default function AgeingReport() {
  const [type, setType] = useState('CUSTOMER');
  const [asOf, setAsOf] = useState(todayIst());
  const [a, setA] = useState<Ageing | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { setError(''); api<Ageing>(`/finance/ageing?type=${type}&asOf=${asOf}`).then(setA).catch((e) => setError(e.message)); }, [type, asOf]);
  const cols = a?.buckets ?? [];
  return (
    <div>
      <PageHeader title={type === 'CUSTOMER' ? 'Receivables ageing' : 'Payables ageing'} sub={a ? `${inr(a.total)} outstanding` : null} />
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Show" className="w-44"><SelectIn value={type} onChange={(e) => setType(e.target.value || 'CUSTOMER')} options={[{ value: 'CUSTOMER', label: 'Receivables (customers)' }, { value: 'VENDOR', label: 'Payables (vendors)' }]} /></Field>
          <Field label="As on"><DateIn value={asOf} onChange={setAsOf} /></Field>
          <p className="pb-2 text-xs text-[var(--ink-muted)]">Days are counted from the due date, or the invoice date when there is none.</p>
        </div>
        <ErrorNote>{error}</ErrorNote>
        <RTable head={['Party', ...cols.map((b) => `${b} days`), 'Total', 'Oldest']} right={[...cols.map((_, i) => i + 1), cols.length + 1, cols.length + 2]}
          foot={a ? <tr><td className={td}>Total</td>{a.totals.map((t, i) => <td key={i} className={tdr}>{inr(t, 0)}</td>)}<td className={tdr}>{inr(a.total, 0)}</td><td /></tr> : null}>
          {a && !a.rows.length ? <tr><td colSpan={cols.length + 3}><Empty>Nothing outstanding.</Empty></td></tr> : null}
          {a?.rows.map((r) => (
            <tr key={r.partyId} className="border-t border-[var(--border)]">
              <td className={td}>{r.party}<span className="ml-1 text-[11px] text-[var(--ink-muted)]">({r.items})</span></td>
              {r.buckets.map((b, i) => <td key={i} className={`${tdr} ${i >= 3 && Number(b) ? 'text-red-700' : ''}`}>{Number(b) ? inr(b, 0) : ''}</td>)}
              <td className={`${tdr} font-medium`}>{inr(r.total, 0)}</td><td className={tdr}>{r.oldestDays} d</td>
            </tr>
          ))}
        </RTable>
      </div>
    </div>
  );
}
