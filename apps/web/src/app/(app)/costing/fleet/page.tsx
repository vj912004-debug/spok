'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Empty, ErrorNote, PageHeader, inr } from '@/components/erp/kit';
import { RTable, td, tdr } from '@/components/erp/report';

type Row = { id: string; serial: string; name: string; status: string; buildCost: string; income: string; expense: string; margin: string; paybackPct: string | null };

/** Rental fleet profitability: rent and other income against direct costs, and how much of each machine's cost is recovered. */
export default function FleetCosting() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<Row[]>('/costing/machines').then(setRows).catch((e) => setError(e.message)); }, []);
  const tot = (k: keyof Row) => (rows ?? []).reduce((s, r) => s + Number(r[k] ?? 0), 0);
  return (
    <div>
      <PageHeader title="Rental fleet costing" sub={rows ? `${rows.length} machines · margin ${inr(tot('margin'), 0)}` : null} />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        <RTable head={['Machine', 'Status', 'Cost of machine', 'Income', 'Direct costs', 'Margin', 'Cost recovered']} right={[2, 3, 4, 5, 6]}
          foot={rows ? <tr><td className={td} colSpan={2}>Fleet</td><td className={tdr}>{inr(tot('buildCost'), 0)}</td><td className={tdr}>{inr(tot('income'), 0)}</td><td className={tdr}>{inr(tot('expense'), 0)}</td><td className={tdr}>{inr(tot('margin'), 0)}</td><td /></tr> : null}>
          {rows && !rows.length ? <tr><td colSpan={7}><Empty>No rental fleet machines.</Empty></td></tr> : null}
          {rows?.map((r) => (
            <tr key={r.id} className="border-t border-[var(--border)]">
              <td className={td}><Link className="text-[var(--accent)] underline" href={`/machines/${r.id}`}>{r.serial}</Link><div className="text-[11px] text-[var(--ink-muted)]">{r.name}</div></td>
              <td className={`${td} text-xs`}>{r.status.replace(/_/g, ' ').toLowerCase()}</td>
              <td className={tdr}>{inr(r.buildCost, 0)}</td><td className={tdr}>{inr(r.income, 0)}</td><td className={tdr}>{inr(r.expense, 0)}</td>
              <td className={`${tdr} ${Number(r.margin) < 0 ? 'text-red-700' : 'text-emerald-700'}`}>{inr(r.margin, 0)}</td>
              <td className={tdr}>{r.paybackPct != null ? `${r.paybackPct}%` : '—'}</td>
            </tr>
          ))}
        </RTable>
        <p className="text-xs text-[var(--ink-muted)]">Income and costs come from ledger lines tagged with the machine (rent, damage and service invoices, expenses booked to it) plus spares used on its service visits. Cost of machine is the job-card material cost, else the original cost on the machine master.</p>
      </div>
    </div>
  );
}
