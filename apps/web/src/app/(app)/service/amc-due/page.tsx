'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, Mail, MessageCircle, Printer } from 'lucide-react';
import { api, apiDownload } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, SelectIn, dmy } from '@/components/erp/kit';
import { SendDocModal } from '@/components/erp/engage';
import { toast } from '@/components/erp/toast';

type Due = {
  visits: { amcId: string; amcNo: string; customer: string | null; no: number; due: string; overdue: boolean }[];
  renewals: { amcId: string; amcNo: string; customer: string | null; endDate: string; daysLeft: number; expired: boolean }[];
};

/** AMC preventive visits coming up (or overdue) and contracts due for renewal. */
export default function AmcDue() {
  const [days, setDays] = useState('30');
  const [d, setD] = useState<Due | null>(null);
  const [error, setError] = useState('');
  const [sendModal, setSendModal] = useState<{ id: string; channel: 'EMAIL' | 'WHATSAPP' } | null>(null);
  useEffect(() => { setError(''); api<Due>(`/service/amc/due?days=${days}`).then(setD).catch((e) => setError(e.message)); }, [days]);
  const th = 'px-3 py-2';
  return (
    <div>
      <PageHeader title="AMC visits & renewals" sub={d ? `${d.visits.length} visit(s) to schedule · ${d.renewals.length} renewal(s)` : null} />
      <div className="space-y-4 p-4">
        <Field label="Visits due within" className="w-48"><SelectIn value={days} onChange={(e) => setDays(e.target.value || '30')} options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} /></Field>
        <ErrorNote>{error}</ErrorNote>
        <section className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <h2 className="border-b border-[var(--border)] px-3 py-2 text-sm font-semibold">Preventive visits to schedule</h2>
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className={th}>AMC</th><th className={th}>Customer</th><th className={th}>Visit</th><th className={th}>Due</th><th className={`${th} text-right`}>Actions</th></tr></thead>
            <tbody>
              {d && !d.visits.length ? <tr><td colSpan={5}><Empty>No visits due.</Empty></td></tr> : null}
              {d?.visits.map((v) => (
                <tr key={`${v.amcId}-${v.no}`} className="border-t border-[var(--border)] hover:bg-[var(--surface)]">
                  <td className="px-3 py-1.5"><Link className="text-[var(--accent)] underline" href={`/service/amc/${v.amcId}`}>{v.amcNo}</Link></td>
                  <td className="px-3 py-1.5">{v.customer}</td><td className="px-3 py-1.5">Visit {v.no}</td>
                  <td className={`px-3 py-1.5 ${v.overdue ? 'font-medium text-red-700' : ''}`}>{dmy(v.due)}{v.overdue ? ' · overdue' : ''}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Btn size="xs" kind="ghost" onClick={() => apiDownload(`/docs/AMC/${v.amcId}/pdf`, { open: true }).catch((e) => toast.error(e.message))} title="Print / PDF"><Printer className="h-3.5 w-3.5" /></Btn>
                      <Btn size="xs" kind="ghost" onClick={() => setSendModal({ id: v.amcId, channel: 'EMAIL' })} title="Send via E-mail"><Mail className="h-3.5 w-3.5" /></Btn>
                      <Btn size="xs" kind="ghost" onClick={() => setSendModal({ id: v.amcId, channel: 'WHATSAPP' })} title="Send via WhatsApp" className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"><MessageCircle className="h-3.5 w-3.5" /></Btn>
                      <Link href={`/service/amc/${v.amcId}`}><Btn size="xs" kind="secondary"><Eye className="h-3 w-3" />Open AMC</Btn></Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-3 py-2 text-xs text-[var(--ink-muted)]">Open the AMC and use Convert → Schedule AMC visit to raise the ticket.</p>
        </section>
        <section className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <h2 className="border-b border-[var(--border)] px-3 py-2 text-sm font-semibold">Renewals</h2>
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className={th}>AMC</th><th className={th}>Customer</th><th className={th}>Ends</th><th className={th}>Status</th><th className={`${th} text-right`}>Actions</th></tr></thead>
            <tbody>
              {d && !d.renewals.length ? <tr><td colSpan={5}><Empty>Nothing to renew in the notice period.</Empty></td></tr> : null}
              {d?.renewals.map((r) => (
                <tr key={r.amcId} className="border-t border-[var(--border)] hover:bg-[var(--surface)]">
                  <td className="px-3 py-1.5"><Link className="text-[var(--accent)] underline" href={`/service/amc/${r.amcId}`}>{r.amcNo}</Link></td>
                  <td className="px-3 py-1.5">{r.customer}</td><td className="px-3 py-1.5">{dmy(r.endDate)}</td>
                  <td className={`px-3 py-1.5 ${r.expired ? 'text-red-700' : 'text-amber-800'}`}>{r.expired ? `Expired ${-r.daysLeft} day(s) ago` : `${r.daysLeft} day(s) left`}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Btn size="xs" kind="ghost" onClick={() => apiDownload(`/docs/AMC/${r.amcId}/pdf`, { open: true }).catch((e) => toast.error(e.message))} title="Print / PDF"><Printer className="h-3.5 w-3.5" /></Btn>
                      <Btn size="xs" kind="ghost" onClick={() => setSendModal({ id: r.amcId, channel: 'EMAIL' })} title="Send via E-mail"><Mail className="h-3.5 w-3.5" /></Btn>
                      <Btn size="xs" kind="ghost" onClick={() => setSendModal({ id: r.amcId, channel: 'WHATSAPP' })} title="Send via WhatsApp" className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"><MessageCircle className="h-3.5 w-3.5" /></Btn>
                      <Link href={`/service/amc/${r.amcId}`}><Btn size="xs" kind="secondary"><Eye className="h-3 w-3" />Open AMC</Btn></Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      {sendModal ? <SendDocModal type="AMC" id={sendModal.id} initialChannel={sendModal.channel} onClose={() => setSendModal(null)} /> : null}
    </div>
  );
}
