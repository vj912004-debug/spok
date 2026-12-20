'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, ShieldCheck, ShieldOff, UserPlus } from 'lucide-react';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, DateIn, ErrorNote, Field, Panel, dmy, inr } from './kit';
import { Modal } from './modal';
import { toast } from './toast';
import { LabelledPicker, type Loaded } from './doc-form';

type Coverage = { kind: 'WARRANTY' | 'AMC' | 'NONE'; until: string | null; ref: string | null; label: string };
type Verdict = { pass: boolean | null; summary: string; checks: { key: string; label: string; before: string | null; after: string | null; limit: string; ok: boolean | null; change: string | null }[] };
type Plan = {
  visits: { no: number; due: string; ticket: { id: string; docNo: string; stage: string | null; status: string } | null }[];
  instalments: { no: number; from: string; to: string; amount: string; invoice: { id: string; docNo: string; status: string; grandTotal: string } | null }[];
  renewal: { daysLeft: number; due: boolean; expired: boolean };
};

export function CoverageBanner({ cover, chargeable }: { cover: Coverage; chargeable?: boolean }) {
  const covered = cover.kind !== 'NONE';
  const Icon = covered ? (chargeable ? ShieldAlert : ShieldCheck) : ShieldOff;
  const cls = covered ? (chargeable ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-emerald-300 bg-emerald-50 text-emerald-900') : 'border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink-muted)]';
  return (
    <div className={`flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${cls}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <div className="font-medium">{cover.label}</div>
        {covered && chargeable ? <div>A chargeable invoice for this machine goes to the service manager or a director for approval.</div> : null}
        {!covered ? <div>Work is chargeable.</div> : null}
      </div>
    </div>
  );
}

/** Phase 6 panels: warranty / AMC cover, engineer assignment, oil test verdict, AMC visit and billing plan. */
export function ServiceExtras({ doc, reload }: { doc: Loaded; reload: () => void }) {
  const t = doc.docType;
  const f = doc.fields ?? {};
  const [liveCover, setLiveCover] = useState<Coverage | null>(null);
  const machineId = (doc.machineId as string | null) ?? null;
  useEffect(() => {
    if (t !== 'TI' || doc.kind !== 'SERVICE' || !machineId) return;
    api<{ coverage: Coverage }>(`/service/coverage/${machineId}?date=${String(doc.docDate).slice(0, 10)}`).then((r) => setLiveCover(r.coverage)).catch(() => setLiveCover(null));
  }, [t, doc.kind, machineId, doc.docDate]);

  if (t === 'ST' || t === 'SVR') {
    const cover = f.coverage as Coverage | undefined;
    return (
      <>
        {cover ? <CoverageBanner cover={cover} /> : null}
        {t === 'ST' ? <TicketPanel doc={doc} reload={reload} /> : null}
      </>
    );
  }
  if (t === 'TI' && doc.kind === 'SERVICE' && liveCover) return <CoverageBanner cover={liveCover} chargeable={Number(doc.grandTotal) > 0} />;
  if (t === 'OTR' && f.verdict) return <VerdictPanel v={f.verdict as Verdict} />;
  if (t === 'AMC' && doc.status !== 'DRAFT') return <AmcPlan doc={doc} />;
  return null;
}

function TicketPanel({ doc, reload }: { doc: Loaded; reload: () => void }) {
  const { can } = useCompany();
  const [open, setOpen] = useState(false);
  const [eng, setEng] = useState<string | null>((doc.fields.engineerId as string) ?? null);
  const [date, setDate] = useState<string>((doc.fields.visitDate as string) ?? todayIst());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const assignable = doc.status === 'APPROVED' && ['OPEN', 'ASSIGNED', null].includes(doc.stage) && can('service:edit');
  if (doc.status !== 'APPROVED') return null;
  const save = async () => {
    if (!eng) { setError('Choose the engineer.'); return; }
    setBusy(true); setError('');
    try {
      const r = await api<{ engineer: string }>(`/service/tickets/${doc.id}/assign`, { method: 'POST', body: JSON.stringify({ engineerId: eng, visitDate: date || undefined }) });
      toast.ok(`Assigned to ${r.engineer}; they have been notified.`);
      setOpen(false); reload();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Panel title="Service job">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span>Stage: <b>{(doc.stage ?? 'open').toLowerCase()}</b></span>
        {doc.fields.visitDate ? <span>Visit: <b>{dmy(doc.fields.visitDate as string)}</b></span> : null}
        {doc.fields.lastVisit ? <span>Last visit report: <b>{String(doc.fields.lastVisit)}</b></span> : null}
        {assignable ? <Btn size="xs" onClick={() => setOpen(true)}><UserPlus className="h-3.5 w-3.5" />{doc.fields.engineerId ? 'Re-assign engineer' : 'Assign engineer'}</Btn> : null}
        <span className="text-[var(--ink-muted)]">Engineers report from their phone at <Link className="underline" href="/m/jobs">/m/jobs</Link>, or use Convert → Visit report.</span>
      </div>
      {open ? (
        <Modal title={`Assign ${doc.docNo}`} onClose={() => setOpen(false)} footer={<><Btn onClick={() => setOpen(false)}>Cancel</Btn><Btn kind="primary" disabled={busy} onClick={save}>Assign</Btn></>}>
          <div className="space-y-3">
            <Field label="Engineer" required><LabelledPicker kind="user" value={eng} onChange={(v) => setEng(v)} /></Field>
            <Field label="Visit date"><DateIn value={date} onChange={setDate} /></Field>
            <ErrorNote>{error}</ErrorNote>
          </div>
        </Modal>
      ) : null}
    </Panel>
  );
}

function VerdictPanel({ v }: { v: Verdict }) {
  return (
    <Panel title="Oil test result">
      <div className={`mb-2 text-sm font-semibold ${v.pass === null ? '' : v.pass ? 'text-emerald-700' : 'text-red-700'}`}>{v.pass === null ? 'Readings recorded' : v.pass ? 'Within limits' : 'Not within limits'}<span className="ml-2 text-xs font-normal text-[var(--ink-muted)]">{v.summary}</span></div>
      <table className="w-full max-w-2xl text-[13px]">
        <thead className="text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Test</th><th className="py-1 text-right">Before</th><th className="py-1 text-right">After</th><th className="py-1 text-right">Limit</th><th className="py-1 text-right">Result</th></tr></thead>
        <tbody>
          {v.checks.map((c) => (
            <tr key={c.key} className="border-t border-[var(--border)]">
              <td className="py-1">{c.label}</td><td className="py-1 text-right tabular-nums">{c.before ?? '—'}</td><td className="py-1 text-right tabular-nums">{c.after ?? '—'}</td>
              <td className="py-1 text-right text-[var(--ink-muted)]">{c.limit}</td>
              <td className={`py-1 text-right ${c.ok === null ? 'text-[var(--ink-muted)]' : c.ok ? 'text-emerald-700' : 'font-medium text-red-700'}`}>{c.ok === null ? '—' : c.ok ? 'OK' : 'Fail'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function AmcPlan({ doc }: { doc: Loaded }) {
  const [p, setP] = useState<Plan | null>(null);
  useEffect(() => { api<Plan>(`/service/amc/${doc.id}/plan`).then(setP).catch(() => setP(null)); }, [doc.id, doc.status, doc.stage]);
  if (!p) return null;
  const today = todayIst();
  return (
    <Panel title="AMC plan">
      {p.renewal.due || p.renewal.expired ? <div className="mb-2 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-900">{p.renewal.expired ? 'This AMC has expired.' : `Renewal due: ${p.renewal.daysLeft} day(s) left.`} Make a new AMC for the next year.</div> : null}
      <div className="grid gap-4 text-xs md:grid-cols-2">
        <div>
          <div className="mb-1 text-[10px] uppercase text-[var(--ink-muted)]">Preventive visits (Convert → Schedule AMC visit)</div>
          {p.visits.map((v) => (
            <div key={v.no} className={!v.ticket && v.due < today ? 'text-red-700' : ''}>
              Visit {v.no} · due {dmy(v.due)} · {v.ticket ? <><Link className="underline" href={`/service/tickets/${v.ticket.id}`}>{v.ticket.docNo}</Link> {(v.ticket.stage ?? v.ticket.status).toLowerCase()}</> : v.due < today ? 'overdue' : 'not scheduled'}
            </div>
          ))}
        </div>
        <div>
          <div className="mb-1 text-[10px] uppercase text-[var(--ink-muted)]">Billing (Convert → Create AMC invoice)</div>
          {p.instalments.map((i) => (
            <div key={i.no}>
              {p.instalments.length > 1 ? `Instalment ${i.no}` : 'Contract value'} · {dmy(i.from)}–{dmy(i.to)} · {inr(i.amount)} + GST · {i.invoice ? <><Link className="underline" href={`/billing/invoices/${i.invoice.id}`}>{i.invoice.docNo}</Link> {i.invoice.status.toLowerCase()}</> : 'not invoiced'}
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}
