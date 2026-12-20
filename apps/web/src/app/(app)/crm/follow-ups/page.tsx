'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DOC_TYPES } from '@sumesh/domain';
import { api } from '@/lib/api';
import { Empty, ErrorNote, PageHeader, dmy, inr } from '@/components/erp/kit';

type Row = { id: string; docType: string; docNo: string; docDate: string; party: string; subject: string; value: string | null; stage: string | null; due: string; overdue: boolean; phone: string | null; lastNote: string | null };

/** Today's follow-ups: leads and enquiries with a due date, quotations waiting for a reply. */
export default function FollowUps() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [mine, setMine] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(() => { api<Row[]>(`/crm/follow-ups?mine=${mine}`).then(setRows).catch((e) => setError(e.message)); }, [mine]);
  useEffect(load, [load]);
  return (
    <div>
      <PageHeader title="Follow-ups due" sub={rows ? `${rows.length} to chase · ${rows.filter((r) => r.overdue).length} overdue` : null}
        actions={<label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />Only mine</label>} />
      <div className="p-4">
        <ErrorNote>{error}</ErrorNote>
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Due</th><th className="px-3 py-2">Document</th><th className="px-3 py-2">Party</th><th className="px-3 py-2">About</th><th className="px-3 py-2">Last note</th><th className="px-3 py-2 text-right">Value</th></tr></thead>
            <tbody>
              {rows && !rows.length ? <tr><td colSpan={6}><Empty>Nothing to chase today.</Empty></td></tr> : null}
              {rows?.map((r) => (
                <tr key={r.id} className="border-t border-[var(--border)]">
                  <td className={`px-3 py-1.5 whitespace-nowrap ${r.overdue ? 'font-medium text-red-700' : ''}`}>{dmy(r.due)}</td>
                  <td className="px-3 py-1.5"><Link href={`${DOC_TYPES[r.docType]!.route}/${r.id}`} className="font-medium text-[var(--navy)] hover:underline">{DOC_TYPES[r.docType]!.label} {r.docNo}</Link></td>
                  <td className="px-3 py-1.5">{r.party}{r.phone ? <a href={`tel:${r.phone}`} className="ml-1 text-xs text-[var(--ink-muted)] hover:underline">{r.phone}</a> : null}</td>
                  <td className="max-w-xs truncate px-3 py-1.5 text-xs">{r.subject}</td>
                  <td className="max-w-xs truncate px-3 py-1.5 text-xs text-[var(--ink-muted)]">{r.lastNote}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{r.value ? inr(r.value, 0) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
