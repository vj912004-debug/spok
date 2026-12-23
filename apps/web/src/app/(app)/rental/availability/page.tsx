'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { todayIst } from '@sumesh/domain';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, dmy, inr } from '@/components/erp/kit';

type Row = {
  id: string; code: string; serial: string | null; name: string; capacityLph: number | null; status: string; monthlyRate: string; location: string | null; customer: string | null;
  bookings: { id: string; docNo: string; customer: string | null; from: string; to: string | null; stage: string | null }[]; free: boolean; reason: string | null;
};
const STATUS_CLS: Record<string, string> = { AVAILABLE: 'bg-emerald-50 text-emerald-700', RESERVED: 'bg-sky-50 text-sky-700', RENTED: 'bg-violet-50 text-violet-700', RETURNED: 'bg-amber-50 text-amber-800', DAMAGED: 'bg-red-50 text-red-700', UNDER_MAINTENANCE: 'bg-red-50 text-red-700' };

/** Rental fleet: where each machine is, its bookings, and whether it is free for the dates asked. */
export default function RentalAvailability() {
  const { can } = useCompany();
  const [from, setFrom] = useState(todayIst());
  const [to, setTo] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { setError(''); api<Row[]>(`/rental/availability?from=${from}${to ? `&to=${to}` : ''}`).then(setRows).catch((e) => setError(e.message)); }, [from, to]);
  useEffect(load, [load]);
  const free = rows?.filter((r) => r.free).length ?? 0;
  return (
    <div>
      <PageHeader title="Rental fleet availability" sub={rows ? `${free} of ${rows.length} machines free for the dates chosen` : null} />
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From"><DateIn value={from} onChange={setFrom} /></Field>
          <Field label="To (optional)"><DateIn value={to} onChange={setTo} /></Field>
          <p className="pb-2 text-xs text-[var(--ink-muted)]">A machine goes out on rent only from the rental yard, when it is not booked or under repair.</p>
        </div>
        <ErrorNote>{error}</ErrorNote>
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Machine</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Where</th><th className="px-3 py-2 text-right">Rent / month</th><th className="px-3 py-2">Bookings</th><th className="px-3 py-2">For these dates</th><th className="px-3 py-2 text-right">Actions</th></tr></thead>
            <tbody>
              {rows && !rows.length ? <tr><td colSpan={7}><Empty>No machines in the rental fleet.</Empty></td></tr> : null}
              {rows?.map((r) => (
                <tr key={r.id} className="border-t border-[var(--border)] hover:bg-[var(--surface)]">
                  <td className="px-3 py-1.5"><Link className="text-[var(--accent)] underline" href={`/machines/${r.id}`}>{r.serial ?? r.code}</Link><div className="text-[11px] text-[var(--ink-muted)]">{r.name}{r.capacityLph ? ` · ${r.capacityLph} LPH` : ''}</div></td>
                  <td className="px-3 py-1.5"><span className={`rounded px-1.5 py-0.5 text-[11px] ${STATUS_CLS[r.status] ?? 'bg-[var(--surface-2)]'}`}>{r.status.replace(/_/g, ' ').toLowerCase()}</span></td>
                  <td className="px-3 py-1.5 text-xs">{r.location ?? '—'}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{Number(r.monthlyRate) ? inr(r.monthlyRate, 0) : '—'}</td>
                  <td className="px-3 py-1.5 text-xs">{r.bookings.length ? r.bookings.map((b) => <div key={b.id}><Link className="underline" href={`/rental/agreements/${b.id}`}>{b.docNo}</Link> {b.customer} · {dmy(b.from)} – {b.to ? dmy(b.to) : 'open'}{b.stage ? ` · ${b.stage.toLowerCase().replace(/_/g, ' ')}` : ''}</div>) : '—'}</td>
                  <td className={`px-3 py-1.5 text-xs ${r.free ? 'font-medium text-emerald-700' : 'text-red-700'}`}>{r.free ? 'Free' : r.reason}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Link href={`/machines/${r.id}`}><Btn size="xs" kind="ghost" title="Machine record"><Eye className="h-3.5 w-3.5" /></Btn></Link>
                      {r.free && can('rental:create') ? <Link href="/rental/quotations/new"><Btn size="xs" kind="secondary"><Plus className="h-3 w-3" />Quote</Btn></Link> : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
