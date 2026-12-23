'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, Mail, MessageCircle, Printer, Receipt } from 'lucide-react';
import { api, apiDownload } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { dec, todayIst } from '@sumesh/domain';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, dmy, inr } from '@/components/erp/kit';
import { SendDocModal } from '@/components/erp/engage';
import { toast } from '@/components/erp/toast';

type Row = { rdcId: string; rdcNo: string; agreementNo: string | null; customer: string | null; start: string; billedUpTo: string | null; returnDate: string | null; onRent: boolean; periods: { from: string; to: string; days: number; final: boolean; amount: string }[] };
type Due = { asOf: string; rows: Row[]; autoSubmit: boolean };
type Run = { made: { rdcNo: string; id: string; docNo: string; periodFrom: string; periodTo: string; total: string }[]; errors: { rdcNo: string; error: string }[]; autoSubmit: boolean };

/** Rent billing: what is due on every machine out on rent, and the run that raises the invoices. */
export default function RentBilling() {
  const { can } = useCompany();
  const [asOf, setAsOf] = useState(todayIst());
  const [due, setDue] = useState<Due | null>(null);
  const [last, setLast] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sendModal, setSendModal] = useState<{ id: string; channel: 'EMAIL' | 'WHATSAPP' } | null>(null);
  const load = useCallback(() => { setError(''); api<Due>(`/rental/billing/due?asOf=${asOf}`).then(setDue).catch((e) => setError(e.message)); }, [asOf]);
  useEffect(load, [load]);
  const pending = due?.rows.reduce((n, r) => n + r.periods.length, 0) ?? 0;
  const total = (due?.rows ?? []).reduce((s, r) => r.periods.reduce((t, p) => t.add(dec(p.amount)), s), dec(0)).toFixed(2);
  const run = async () => {
    setBusy(true);
    try {
      const r = await api<Run>('/rental/billing/run', { method: 'POST', body: JSON.stringify({ asOf }), timeoutMs: 120000 });
      setLast(r);
      toast.ok(`${r.made.length} rent invoice(s) ${r.autoSubmit ? 'raised' : 'drafted'}`);
      load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div>
      <PageHeader title="Rent billing" sub={due ? `${due.rows.filter((r) => r.onRent).length} dispatches on rent · ${pending} period(s) due · ${inr(total)} before GST` : null}
        actions={can('billing:create') ? <Btn kind="primary" disabled={busy || !pending} onClick={run}><Receipt className="h-3.5 w-3.5" />Raise due invoices</Btn> : null} />
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Bill up to"><DateIn value={asOf} onChange={setAsOf} /></Field>
          <p className="max-w-3xl pb-2 text-xs text-[var(--ink-muted)]">
            Rent is billed in arrears, one invoice per period (calendar month, or monthly from the start date as the agreement says), until the return challan is posted. The last invoice runs to the return date and is raised with the return. A job runs every morning; invoices are created as {due?.autoSubmit ? <b>submitted</b> : <b>drafts for accounts to check</b>} (Settings → Business rules → rent.autoSubmit).
          </p>
        </div>
        <ErrorNote>{error}</ErrorNote>
        {last ? (
          <div className="rounded-md border border-[var(--border)] bg-white p-3 text-xs">
            <b>Last run:</b> {last.made.length ? last.made.map((m) => <Link key={m.id} href={`/billing/invoices/${m.id}`} className="mr-3 underline">{m.docNo} ({dmy(m.periodFrom)}–{dmy(m.periodTo)}) {inr(m.total)}</Link>) : 'nothing due.'}
            {last.errors.length ? <div className="mt-1 text-red-700">{last.errors.map((e) => `${e.rdcNo}: ${e.error}`).join(' · ')}</div> : null}
          </div>
        ) : null}
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Dispatch / agreement</th><th className="px-3 py-2">Customer</th><th className="px-3 py-2">On rent from</th><th className="px-3 py-2">Billed up to</th><th className="px-3 py-2">Returned</th><th className="px-3 py-2">Due periods</th><th className="px-3 py-2 text-right">Amount due</th><th className="px-3 py-2 text-right">Actions</th></tr></thead>
            <tbody>
              {due && !due.rows.length ? <tr><td colSpan={8}><Empty>No machines out on rent.</Empty></td></tr> : null}
              {due?.rows.map((r) => (
                <tr key={r.rdcId} className="border-t border-[var(--border)] hover:bg-[var(--surface)]">
                  <td className="px-3 py-1.5"><Link className="underline" href={`/rental/challans/${r.rdcId}`}>{r.rdcNo}</Link><div className="text-[11px] text-[var(--ink-muted)]">{r.agreementNo}</div></td>
                  <td className="px-3 py-1.5">{r.customer}</td>
                  <td className="px-3 py-1.5">{dmy(r.start)}</td>
                  <td className="px-3 py-1.5">{r.billedUpTo ? dmy(r.billedUpTo) : '—'}</td>
                  <td className="px-3 py-1.5">{r.returnDate ? dmy(r.returnDate) : <span className="text-violet-700">on rent</span>}</td>
                  <td className="px-3 py-1.5 text-xs">{r.periods.length ? r.periods.map((p) => <div key={p.from}>{dmy(p.from)} – {dmy(p.to)} ({p.days} d){p.final ? ' · last' : ''}</div>) : <span className="text-[var(--ink-muted)]">none yet</span>}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{r.periods.length ? inr(r.periods.reduce((s, p) => s.add(dec(p.amount)), dec(0)).toFixed(2)) : ''}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Btn size="xs" kind="ghost" onClick={() => apiDownload(`/docs/RDC/${r.rdcId}/pdf`, { open: true }).catch((e) => toast.error(e.message))} title="Print challan PDF"><Printer className="h-3.5 w-3.5" /></Btn>
                      <Btn size="xs" kind="ghost" onClick={() => setSendModal({ id: r.rdcId, channel: 'EMAIL' })} title="Send via E-mail"><Mail className="h-3.5 w-3.5" /></Btn>
                      <Btn size="xs" kind="ghost" onClick={() => setSendModal({ id: r.rdcId, channel: 'WHATSAPP' })} title="Send via WhatsApp" className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"><MessageCircle className="h-3.5 w-3.5" /></Btn>
                      <Link href={`/rental/challans/${r.rdcId}`}><Btn size="xs" kind="secondary"><Eye className="h-3 w-3" />Open</Btn></Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {sendModal ? <SendDocModal type="RDC" id={sendModal.id} initialChannel={sendModal.channel} onClose={() => setSendModal(null)} /> : null}
    </div>
  );
}
