'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Eye, Mail, MessageCircle, Phone } from 'lucide-react';
import { DOC_TYPES } from '@sumesh/domain';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, PageHeader, dmy, inr } from '@/components/erp/kit';
import { SendDocModal } from '@/components/erp/engage';

type Row = { id: string; docType: string; docNo: string; docDate: string; party: string; subject: string; value: string | null; stage: string | null; due: string; overdue: boolean; phone: string | null; lastNote: string | null };

/** Today's follow-ups: leads and enquiries with a due date, quotations waiting for a reply. */
export default function FollowUps() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [mine, setMine] = useState(true);
  const [error, setError] = useState('');
  const [sendItem, setSendItem] = useState<{ row: Row; channel: 'EMAIL' | 'WHATSAPP' } | null>(null);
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
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Due</th><th className="px-3 py-2">Document</th><th className="px-3 py-2">Party</th><th className="px-3 py-2">About</th><th className="px-3 py-2">Last note</th><th className="px-3 py-2 text-right">Value</th><th className="px-3 py-2 text-right">Actions</th></tr></thead>
            <tbody>
              {rows && !rows.length ? <tr><td colSpan={7}><Empty>Nothing to chase today.</Empty></td></tr> : null}
              {rows?.map((r) => (
                <tr key={r.id} className="border-t border-[var(--border)] hover:bg-[var(--surface)]">
                  <td className={`whitespace-nowrap px-3 py-1.5 ${r.overdue ? 'font-medium text-red-700' : ''}`}>{dmy(r.due)}</td>
                  <td className="px-3 py-1.5"><Link href={`${DOC_TYPES[r.docType]!.route}/${r.id}`} className="font-medium text-[var(--navy)] hover:underline">{DOC_TYPES[r.docType]!.label} {r.docNo}</Link></td>
                  <td className="px-3 py-1.5">{r.party}{r.phone ? <a href={`tel:${r.phone}`} className="ml-1 text-xs text-[var(--ink-muted)] hover:underline">{r.phone}</a> : null}</td>
                  <td className="max-w-xs truncate px-3 py-1.5 text-xs">{r.subject}</td>
                  <td className="max-w-xs truncate px-3 py-1.5 text-xs text-[var(--ink-muted)]">{r.lastNote}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{r.value ? inr(r.value, 0) : ''}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      {r.phone ? <a href={`tel:${r.phone}`} title={`Call ${r.phone}`}><Btn size="xs" kind="ghost"><Phone className="h-3.5 w-3.5" /></Btn></a> : null}
                      {['QTN', 'SQ', 'RQ', 'PI'].includes(r.docType) ? (
                        <>
                          <Btn size="xs" kind="ghost" onClick={() => setSendItem({ row: r, channel: 'EMAIL' })} title="Send via E-mail"><Mail className="h-3.5 w-3.5" /></Btn>
                          <Btn size="xs" kind="ghost" onClick={() => setSendItem({ row: r, channel: 'WHATSAPP' })} title="Send via WhatsApp" className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"><MessageCircle className="h-3.5 w-3.5" /></Btn>
                        </>
                      ) : null}
                      <Link href={`${DOC_TYPES[r.docType]!.route}/${r.id}`}><Btn size="xs" kind="secondary"><Eye className="h-3 w-3" />Open</Btn></Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {sendItem ? <SendDocModal type={sendItem.row.docType} id={sendItem.row.id} initialChannel={sendItem.channel} onClose={() => setSendItem(null)} /> : null}
    </div>
  );
}
