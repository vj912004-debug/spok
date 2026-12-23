'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Empty, ErrorNote, PageHeader, Panel, TextIn, dmy, inr } from '@/components/erp/kit';

const TITLES: Record<string, string> = {
  quotations: 'Earlier quotations',
  'sales-orders': 'Earlier sales orders',
  proforma: 'Earlier proforma invoices',
  invoices: 'Earlier invoices',
  'purchase-orders': 'Earlier purchase orders',
  leads: 'Earlier lead records',
  'service-requests': 'Earlier service requests',
  'rental-agreements': 'Earlier rental agreements',
};

type Row = { id: string; number: string; date: string; party?: string | null; status: string; amount: string; paid?: string; note?: string; kind?: string };

export default function HistoryPage({ params }: { params: Promise<{ table: string }> }) {
  const { table } = use(params);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    setRows(null); setError('');
    api<Row[]>(`/legacy/${table}`).then(setRows).catch((e) => { setError((e as Error).message); setRows([]); });
  }, [table]);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => !term || [r.number, r.party, r.status].some((v) => String(v ?? '').toLowerCase().includes(term)));
  }, [rows, q]);
  return (
    <>
      <PageHeader title={TITLES[table] ?? 'Earlier records'} sub="Read-only records from the earlier tables of this application. They are kept unchanged for history." crumbs={[{ label: 'Reports' }, { label: TITLES[table] ?? table }]} />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {table === 'proforma' ? <p className="rounded border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">A proforma invoice is a commercial payment request. It does not post sales revenue and it is not a tax invoice.</p> : null}
        <TextIn aria-label="Search" placeholder="Search number, party or status" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" />
        <Panel>
          {rows === null ? <Empty>Loading…</Empty> : !shown.length ? <Empty>No records found.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Number</th><th>Date</th><th>Party</th><th>Status</th><th className="text-right">Amount</th>{table === 'invoices' ? <th className="text-right">Paid</th> : null}</tr></thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} className="border-b border-[var(--border)]">
                      <td className="py-1.5 font-medium">{r.number}</td>
                      <td>{dmy(r.date)}</td>
                      <td>{r.party ?? ''}</td>
                      <td>{String(r.status).replaceAll('_', ' ').toLowerCase()}</td>
                      <td className="text-right tabular-nums">{r.amount === '' ? '' : inr(r.amount)}</td>
                      {table === 'invoices' ? <td className="text-right tabular-nums">{inr(r.paid)}</td> : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <p className="text-xs text-[var(--ink-muted)]">New transactions are entered in the current screens. <Link href="/settings/import" className="text-[var(--navy)] hover:underline">Data import</Link> can copy eligible earlier records into a read-only archive.</p>
      </div>
    </>
  );
}
