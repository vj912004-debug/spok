'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, BadgeCheck, CheckCircle2, ChevronRight, FileCheck2, Truck, XCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, ErrorNote, Field, Panel, SelectIn, TextIn, dmy, inr } from './kit';
import { Modal } from './modal';
import { toast } from './toast';
import type { Loaded } from './doc-form';

type Progress = {
  stages: string[]; stage: string | null; stageLog: { stage: string; at: string; by: string }[];
  materialCost: string; budget: string | null; overBudget: boolean;
  issues: { id: string; docType: string; docNo: string; docDate: string; status: string }[];
  fats: { id: string; docNo: string; status: string; stage: string | null; docDate: string }[];
  machine: { id: string; equipmentCode: string; serialNumber: string | null; status: string; name: string } | null;
};
type FatResult = { pass: boolean; summary: string; checks: { key: string; label: string; value: string; limit: string; ok: boolean }[] };
type Einv = {
  mode: 'sandbox' | 'gsp'; applicable: boolean; required: boolean; irn: string | null; ackNo: string | null; ackDate: string | null; canCancel: boolean;
  cancelled: { irn: string; reason: string; remark: string; at: string } | null; ewbNo: string | null; ewbValidUpto: string | null; ewbRequired: boolean;
  ewbThreshold: string; vehicleNo: string | null; preflight: string[]; finalPrint: boolean; status: string;
};
type Notes = { notes: { id: string; docType: string; docNo: string; docDate: string; status: string; grandTotal: string; balanceDue: string }[]; invoiceTotal: string; credited: string; invoiceBalance: string; debitNotesDue: string; netReceivable: string };

const label = (s: string) => s[0] + s.slice(1).toLowerCase();
const dt = (v: string | null) => (v ? `${dmy(v)} ${new Date(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}` : '');

/** Phase 4 panels on the document screen: job card stages, FAT result, e-invoice / e-way bill, notes against an invoice. */
export function BillingExtras({ doc, reload }: { doc: Loaded; reload: () => Promise<void> | void }) {
  const t = doc.docType;
  return (
    <>
      {t === 'JC' && doc.status !== 'DRAFT' ? <JobCardPanel doc={doc} reload={reload} /> : null}
      {t === 'FAT' ? <FatPanel doc={doc} /> : null}
      {['TI', 'CN', 'DN'].includes(t) && ['APPROVED', 'CLOSED'].includes(doc.status) ? <EinvoicePanel doc={doc} reload={reload} /> : null}
      {t === 'TI' && ['APPROVED', 'CLOSED'].includes(doc.status) ? <NotesPanel doc={doc} /> : null}
    </>
  );
}

function JobCardPanel({ doc, reload }: { doc: Loaded; reload: () => Promise<void> | void }) {
  const { can } = useCompany();
  const [p, setP] = useState<Progress | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<Progress>(`/production/job-cards/${doc.id}/progress`).then(setP).catch(() => setP(null)), [doc.id]);
  useEffect(() => { void load(); }, [load, doc.stage, doc.status]);
  if (!p) return null;
  const at = p.stages.indexOf(p.stage ?? 'PLANNED');
  const next = at >= 0 && at < p.stages.length - 1 ? p.stages[at + 1] : null;
  const move = async (stage: string) => {
    setBusy(true);
    try {
      await api(`/production/job-cards/${doc.id}/stage`, { method: 'POST', body: JSON.stringify({ stage }) });
      toast.ok(stage === 'COMPLETED' ? 'Job card completed: machine received into finished goods' : `Moved to ${label(stage)}`);
      await load(); await reload();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const editable = doc.status === 'APPROVED' && can('production:edit');
  return (
    <Panel title="Production progress" actions={editable && next ? <Btn size="xs" kind="primary" disabled={busy} onClick={() => move(next)}>{next === 'COMPLETED' ? <><BadgeCheck className="h-3 w-3" />Complete job card</> : <>Move to {label(next)}<ChevronRight className="h-3 w-3" /></>}</Btn> : null}>
      <ol className="mb-3 flex flex-wrap items-center gap-1 text-xs">
        {p.stages.map((s, i) => (
          <li key={s} className="flex items-center gap-1">
            <span className={`rounded px-2 py-0.5 ${i < at ? 'bg-emerald-50 text-emerald-700' : i === at ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface-2)] text-[var(--ink-muted)]'}`}>{label(s)}</span>
            {i < p.stages.length - 1 ? <ChevronRight className="h-3 w-3 text-[var(--ink-muted)]" /> : null}
          </li>
        ))}
      </ol>
      {editable && at > 1 && p.stage !== 'COMPLETED' ? <p className="mb-2 text-xs text-[var(--ink-muted)]">Found a defect? <button className="underline" disabled={busy} onClick={() => move(p.stages[at - 1]!)}>Send back to {label(p.stages[at - 1]!)}</button></p> : null}
      <div className="grid gap-3 text-xs md:grid-cols-3">
        <div>
          <div className="text-[10px] uppercase text-[var(--ink-muted)]">Machine</div>
          {p.machine ? <Link className="text-[var(--accent)] underline" href={`/machines/${p.machine.id}`}>{p.machine.serialNumber ?? p.machine.equipmentCode}</Link> : '—'}
          {p.machine ? <span className="ml-1 text-[var(--ink-muted)]">({p.machine.status.replace(/_/g, ' ').toLowerCase()})</span> : null}
        </div>
        <div>
          <div className="text-[10px] uppercase text-[var(--ink-muted)]">Material issued (cost)</div>
          <span className={`tabular-nums ${p.overBudget ? 'font-semibold text-red-700' : ''}`}>{inr(p.materialCost)}</span>
          {p.budget ? <span className="ml-1 text-[var(--ink-muted)]">of budget {inr(p.budget)}{p.overBudget ? ' — over budget' : ''}</span> : null}
        </div>
        <div>
          <div className="text-[10px] uppercase text-[var(--ink-muted)]">FAT</div>
          {p.fats.length ? p.fats.map((f) => (
            <Link key={f.id} href={`/qc/fat/${f.id}`} className={`mr-2 underline ${f.stage === 'PASS' ? 'text-emerald-700' : f.stage === 'FAIL' ? 'text-red-700' : ''}`}>{f.docNo} {f.stage ?? f.status.toLowerCase()}</Link>
          )) : <span className="text-[var(--ink-muted)]">{p.stage === 'COMPLETED' ? 'Convert → FAT report' : 'after completion'}</span>}
        </div>
      </div>
      {p.issues.length ? (
        <div className="mt-3 text-xs">
          <div className="text-[10px] uppercase text-[var(--ink-muted)]">Material issues / returns</div>
          {p.issues.map((i) => <Link key={i.id} href={`/stores/${i.docType === 'MIS' ? 'issues' : 'returns'}/${i.id}`} className="mr-3 underline">{i.docNo} · {dmy(i.docDate)} · {i.status.toLowerCase()}</Link>)}
        </div>
      ) : null}
      {p.stageLog.length ? <p className="mt-2 text-[11px] text-[var(--ink-muted)]">{p.stageLog.map((s) => `${label(s.stage)} ${dt(s.at)}`).join(' · ')}</p> : null}
    </Panel>
  );
}

function FatPanel({ doc }: { doc: Loaded }) {
  const r = (doc.data as { result?: FatResult } | null)?.result;
  if (!r) return doc.status === 'DRAFT' ? <Panel title="FAT result"><p className="text-xs text-[var(--ink-muted)]">Pass / fail is worked out on submit against the limits in Settings → Business rules (oil BDV, moisture, vacuum, flow % of rated capacity).</p></Panel> : null;
  return (
    <Panel title="FAT result">
      <div className={`mb-2 flex items-center gap-2 text-sm font-medium ${r.pass ? 'text-emerald-700' : 'text-red-700'}`}>
        {r.pass ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}{r.pass ? 'PASSED — a test certificate can be issued' : 'FAILED — raise a rework note, then a fresh FAT from the job card'}
      </div>
      <table className="w-full text-xs">
        <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Check</th><th>Reading</th><th>Limit</th><th>Result</th></tr></thead>
        <tbody>
          {r.checks.map((c) => (
            <tr key={c.key} className="border-t border-[var(--border)]">
              <td className="py-1">{c.label}</td><td className="tabular-nums">{c.value}</td><td className="text-[var(--ink-muted)]">{c.limit}</td>
              <td className={c.ok ? 'text-emerald-700' : 'font-semibold text-red-700'}>{c.ok ? 'OK' : 'Fail'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function EinvoicePanel({ doc, reload }: { doc: Loaded; reload: () => Promise<void> | void }) {
  const { can } = useCompany();
  const [e, setE] = useState<Einv | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [ewb, setEwb] = useState(false);
  const load = useCallback(() => api<Einv>(`/billing/${doc.docType}/${doc.id}/einvoice`).then(setE).catch(() => setE(null)), [doc.docType, doc.id]);
  useEffect(() => { void load(); }, [load, doc.status]);
  if (!e) return null;
  if (!e.required && !e.irn && doc.docType !== 'TI') return null;
  const allowed = can('billing:approve');
  const gen = async () => {
    setBusy(true);
    try {
      const r = await api<{ irn: string; ackNo: string }>(`/billing/${doc.docType}/${doc.id}/irn`, { method: 'POST', timeoutMs: 45000 });
      toast.ok(`IRN generated · Ack ${r.ackNo}`);
      await load(); await reload();
    } catch (err) { toast.error((err as Error).message); } finally { setBusy(false); }
  };
  return (
    <Panel title={<span className="flex items-center gap-2">E-invoice &amp; e-way bill {e.mode === 'sandbox' ? <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">SANDBOX</span> : null}</span>}
      actions={allowed ? (
        <div className="flex gap-1">
          {e.required && !e.irn ? <Btn size="xs" kind="primary" disabled={busy || !!e.preflight.length || !!e.cancelled} onClick={gen}><FileCheck2 className="h-3 w-3" />Generate IRN</Btn> : null}
          {e.irn && e.canCancel ? <Btn size="xs" kind="danger" onClick={() => setCancel(true)}>Cancel IRN</Btn> : null}
          {doc.docType === 'TI' && !e.ewbNo && (e.irn || !e.required) ? <Btn size="xs" onClick={() => setEwb(true)}><Truck className="h-3 w-3" />E-way bill</Btn> : null}
        </div>
      ) : null}>
      {!e.applicable ? <p className="text-xs text-[var(--ink-muted)]">E-invoicing is off for this company (Settings → Companies). The invoice prints as final.</p> : null}
      {e.applicable && !e.required ? <p className="text-xs text-[var(--ink-muted)]">No IRN needed: the customer has no GSTIN (B2C).</p> : null}
      {e.required && !e.irn ? (
        <div className="mb-2 flex items-start gap-2 rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>The IRN is not generated yet: printouts are marked <b>IRN PENDING</b> and are not valid as a final tax invoice.{e.cancelled ? <> The IRN of this number was cancelled on {dmy(e.cancelled.at)} ({e.cancelled.reason}); the IRP does not allow it again — cancel this document and raise a new one.</> : null}</div>
        </div>
      ) : null}
      {e.preflight.length && !e.irn ? (
        <div className="mb-2 text-xs"><div className="font-medium text-red-700">Fix before generating the IRN:</div><ul className="ml-4 list-disc">{e.preflight.map((p) => <li key={p}>{p}</li>)}</ul></div>
      ) : null}
      {e.irn ? (
        <dl className="grid gap-x-4 gap-y-1 text-xs md:grid-cols-[auto_1fr]">
          <dt className="text-[var(--ink-muted)]">IRN</dt><dd className="break-all font-mono text-[11px]">{e.irn}</dd>
          <dt className="text-[var(--ink-muted)]">Ack no. / date</dt><dd>{e.ackNo} · {dt(e.ackDate)}{e.canCancel ? <span className="ml-2 text-[var(--ink-muted)]">(can be cancelled for 24 hours)</span> : null}</dd>
        </dl>
      ) : null}
      {doc.docType === 'TI' ? (
        <p className="mt-2 text-xs">
          {e.ewbNo ? <>E-way bill <b>{e.ewbNo}</b> valid up to {dt(e.ewbValidUpto)}{e.vehicleNo ? ` · vehicle ${e.vehicleNo}` : ''}</>
            : e.ewbRequired ? <span className="text-amber-800">E-way bill needed: goods value is above {inr(e.ewbThreshold, 0)}.</span>
              : <span className="text-[var(--ink-muted)]">No e-way bill needed (services, or goods up to {inr(e.ewbThreshold, 0)}).</span>}
        </p>
      ) : null}
      {cancel ? <CancelIrnModal doc={doc} onClose={() => setCancel(false)} onDone={async () => { await load(); await reload(); }} /> : null}
      {ewb ? <EwbModal doc={doc} vehicleNo={e.vehicleNo} onClose={() => setEwb(false)} onDone={async () => { await load(); await reload(); }} /> : null}
    </Panel>
  );
}

function CancelIrnModal({ doc, onClose, onDone }: { doc: Loaded; onClose: () => void; onDone: () => Promise<void> }) {
  const [reasonCode, setReason] = useState('2');
  const [remark, setRemark] = useState('');
  const [error, setError] = useState('');
  const go = async () => {
    try {
      await api(`/billing/${doc.docType}/${doc.id}/irn/cancel`, { method: 'POST', body: JSON.stringify({ reasonCode, remark }) });
      toast.ok('IRN cancelled. You can now cancel the document.');
      onClose(); await onDone();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <Modal title={`Cancel IRN of ${doc.docNo}`} onClose={onClose} footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="danger" onClick={go}>Cancel IRN</Btn></>}>
      <p className="mb-3 text-xs text-[var(--ink-muted)]">The IRP allows cancellation within 24 hours. The same document number cannot get an IRN again, and the e-way bill made from it is cancelled too.</p>
      <div className="grid gap-3">
        <Field label="Reason" required><SelectIn value={reasonCode} onChange={(e) => setReason(e.target.value)} options={[{ value: '1', label: 'Duplicate' }, { value: '2', label: 'Data entry mistake' }, { value: '3', label: 'Order cancelled' }, { value: '4', label: 'Others' }]} /></Field>
        <Field label="Remark" required><TextIn value={remark} maxLength={100} onChange={(e) => setRemark(e.target.value)} /></Field>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </Modal>
  );
}

function EwbModal({ doc, vehicleNo, onClose, onDone }: { doc: Loaded; vehicleNo: string | null; onClose: () => void; onDone: () => Promise<void> }) {
  const [veh, setVeh] = useState(vehicleNo ?? '');
  const [km, setKm] = useState('');
  const [trans, setTrans] = useState('');
  const [error, setError] = useState('');
  const go = async () => {
    try {
      const r = await api<{ ewbNo: string }>(`/billing/invoices/${doc.id}/ewb`, { method: 'POST', body: JSON.stringify({ distanceKm: Number(km), vehicleNo: veh, ...(trans ? { transporterId: trans.toUpperCase() } : {}) }) });
      toast.ok(`E-way bill ${r.ewbNo} generated`);
      onClose(); await onDone();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <Modal title={`E-way bill for ${doc.docNo}`} onClose={onClose} footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="primary" onClick={go}>Generate</Btn></>}>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Vehicle no." required><TextIn value={veh} placeholder="GJ06AB1234" onChange={(e) => setVeh(e.target.value.toUpperCase())} /></Field>
        <Field label="Distance (km)" required help="Validity: 1 day per 200 km"><TextIn value={km} inputMode="numeric" onChange={(e) => setKm(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label="Transporter ID (optional)" span={2}><TextIn value={trans} maxLength={15} onChange={(e) => setTrans(e.target.value)} /></Field>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </Modal>
  );
}

function NotesPanel({ doc }: { doc: Loaded }) {
  const [n, setN] = useState<Notes | null>(null);
  useEffect(() => { api<Notes>(`/billing/invoices/${doc.id}/notes`).then(setN).catch(() => setN(null)); }, [doc.id, doc.balanceDue]);
  if (!n || !n.notes.length) return null;
  const route = (t: string) => (t === 'CN' ? '/billing/credit-notes' : '/billing/debit-notes');
  return (
    <Panel title="Credit / debit notes against this invoice">
      <table className="w-full text-xs">
        <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Note</th><th>Date</th><th>Status</th><th className="text-right">Amount</th></tr></thead>
        <tbody>
          {n.notes.map((x) => (
            <tr key={x.id} className="border-t border-[var(--border)]">
              <td className="py-1"><Link className="underline" href={`${route(x.docType)}/${x.id}`}>{x.docType === 'CN' ? 'Credit' : 'Debit'} note {x.docNo}</Link></td>
              <td>{dmy(x.docDate)}</td><td>{x.status.toLowerCase()}</td>
              <td className={`text-right tabular-nums ${x.docType === 'CN' ? 'text-emerald-700' : 'text-red-700'}`}>{x.docType === 'CN' ? '−' : '+'}{inr(x.grandTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex flex-wrap justify-end gap-x-6 text-xs">
        <span>Invoice {inr(n.invoiceTotal)}</span><span>Credited {inr(n.credited)}</span><span>Invoice balance {inr(n.invoiceBalance)}</span>
        <span>Debit notes due {inr(n.debitNotesDue)}</span><b>Net receivable {inr(n.netReceivable)}</b>
      </div>
    </Panel>
  );
}
