'use client';

import { useCallback, useEffect, useState } from 'react';
import { useCompany } from '@/lib/company';
import { api } from '@/lib/api';
import { Empty, ErrorNote, Field, PageHeader, SelectIn, dmy, inr, num } from '@/components/erp/kit';

type Row = { challanNo: string; challanDate: string; jobWorker: string; jobWorkerGstin: string | null; item: string; hsn: string | null; uom: string | null; qtySent: string; value: string; returnedTotal: string; pending: string; ageDays: number; daysLeft: number; state: 'OPEN' | 'DUE_SOON' | 'DEEMED_SUPPLY' | 'RETURNED'; receivedInPeriod: { docNo: string; date: string; qty: string }[] };
type Report = { from: string; to: string; rows: Row[]; deemedSupply: number; dueSoon: number };
const STATE: Record<Row['state'], { label: string; cls: string }> = {
  OPEN: { label: 'Open', cls: 'text-[var(--ink-muted)]' }, DUE_SOON: { label: 'Due within 30 days', cls: 'text-amber-700 font-medium' },
  DEEMED_SUPPLY: { label: 'Over 1 year — deemed supply', cls: 'text-red-700 font-medium' }, RETURNED: { label: 'Returned', cls: 'text-emerald-700' },
};
const PERIODS = ['Q1', 'Q2', 'Q3', 'Q4', 'H1', 'H2'].map((p) => ({ value: p, label: p }));

/** ITC-04: goods sent to job workers and received back, per quarter / half-year. */
export default function Itc04() {
  const { ctx } = useCompany();
  const fyStart = (() => { const d = new Date(); return d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; })();
  const fyOpts = [0, 1, 2].map((k) => { const y = fyStart - k; return { value: `${y}-${String((y + 1) % 100).padStart(2, '0')}`, label: `FY ${y}-${String((y + 1) % 100).padStart(2, '0')}` }; });
  const [fy, setFy] = useState(fyOpts[0]!.value);
  const [period, setPeriod] = useState(['Q4', 'Q4', 'Q4', 'Q1', 'Q1', 'Q1', 'Q2', 'Q2', 'Q2', 'Q3', 'Q3', 'Q3'][new Date().getMonth()]!);
  const [r, setR] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { setError(''); api<Report>(`/stores/job-work/itc04?fy=${fy}&period=${period}`).then(setR).catch((e) => setError(e.message)); }, [fy, period]);
  useEffect(load, [load]);
  return (
    <div>
      <PageHeader title="ITC-04 — job work" sub={r ? `${dmy(r.from)} to ${dmy(r.to)} · ${ctx?.company.gstin ?? ''}` : null} />
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Financial year"><SelectIn value={fy} options={fyOpts} onChange={(e) => setFy(e.target.value)} /></Field>
          <Field label="Period"><SelectIn value={period} options={PERIODS} onChange={(e) => setPeriod(e.target.value)} /></Field>
          {r && (r.deemedSupply || r.dueSoon) ? <p className="text-sm text-red-700">{r.deemedSupply} line(s) past the 1-year limit, {r.dueSoon} due within 30 days.</p> : null}
        </div>
        <ErrorNote>{error}</ErrorNote>
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Challan</th><th className="px-3 py-2">Job worker</th><th className="px-3 py-2">Item / HSN</th><th className="px-3 py-2 text-right">Sent</th><th className="px-3 py-2 text-right">Value</th><th className="px-3 py-2">Received back (this period)</th><th className="px-3 py-2 text-right">Pending</th><th className="px-3 py-2">Status</th></tr></thead>
            <tbody>
              {r && !r.rows.length ? <tr><td colSpan={8}><Empty>No job-work movements in this period.</Empty></td></tr> : null}
              {r?.rows.map((x, i) => (
                <tr key={x.challanNo + i} className="border-t border-[var(--border)]">
                  <td className="px-3 py-1.5">{x.challanNo}<div className="text-[11px] text-[var(--ink-muted)]">{dmy(x.challanDate)}</div></td>
                  <td className="px-3 py-1.5">{x.jobWorker}<div className="text-[11px] text-[var(--ink-muted)]">{x.jobWorkerGstin ?? 'Unregistered'}</div></td>
                  <td className="px-3 py-1.5">{x.item}<div className="text-[11px] text-[var(--ink-muted)]">{x.hsn}</div></td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{num(x.qtySent, 3)} {x.uom}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{inr(x.value)}</td>
                  <td className="px-3 py-1.5 text-xs">{x.receivedInPeriod.map((b) => `${b.docNo} (${dmy(b.date)}): ${num(b.qty, 3)}`).join('; ')}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{num(x.pending, 3)}</td>
                  <td className={`px-3 py-1.5 text-xs ${STATE[x.state].cls}`}>{STATE[x.state].label}{x.state !== 'RETURNED' ? ` · ${x.ageDays} d` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
