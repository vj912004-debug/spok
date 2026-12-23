'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, MessageSquarePlus, ThumbsDown, UserPlus, Wallet } from 'lucide-react';
import { DOC_TYPES, LOST_REASONS } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, DateIn, ErrorNote, Field, Panel, SelectIn, TextArea, TextIn, dmy, inr } from './kit';
import { Modal } from './modal';
import { toast } from './toast';
import type { Loaded } from './doc-form';

const LOSABLE = new Set(['LEAD', 'ENQ', 'QTN', 'RQ', 'SQ']);
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
type FollowUp = { on: string; by: string; note: string; outcome: string | null; next: string | null };
type Alloc = { id: string; kind: string; amount: string; reversed: boolean; from: { id: string; docNo: string; docType: string }; to: { id: string; docNo: string; docType: string } };
type Credit = { action: 'NONE' | 'APPROVAL' | 'BLOCK'; limit: string; exposure: string; available: string; message: string | null; overdue: string; overdueCount: number };

/** Sales & CRM panels on the document screen: credit, lost, follow-ups, lead → customer, receipts allocation. */
export function SalesExtras({ doc, reload }: { doc: Loaded; reload: () => Promise<void> | void }) {
  const t = doc.docType;
  const data = (doc.fields ?? {}) as Record<string, unknown>;
  const showCredit = t === 'SO' && doc.customerId && ['DRAFT', 'SUBMITTED'].includes(doc.status);
  const showCrm = LOSABLE.has(t) && doc.status !== 'CANCELLED';
  const showAlloc = ['RCPT', 'TI', 'CN', 'DN', 'PAY', 'PB', 'PDN'].includes(t) && ['APPROVED', 'CLOSED'].includes(doc.status);
  const comparison = t === 'CPO' ? (data.poComparison as PoComparison | null | undefined) : undefined;
  if (!showCredit && !showCrm && !showAlloc && !comparison) return null;
  return (
    <div className="space-y-3">
      {comparison ? <PoComparisonPanel comparison={comparison} /> : null}
      {showCredit ? <CreditBanner customerId={doc.customerId!} value={doc.grandTotal} /> : null}
      {doc.stage === 'LOST' ? (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          Lost — {LOST_REASONS.find((r) => r.value === data.lostReason)?.label ?? String(data.lostReason ?? '')}
          {data.competitor ? ` to ${String(data.competitor)}` : ''}{data.competitorPrice ? ` at ${inr(data.competitorPrice)}` : ''}
          {data.lostRemarks ? ` · ${String(data.lostRemarks)}` : ''}{data.lostOn ? ` · ${dmy(data.lostOn)}` : ''}
        </div>
      ) : null}
      {showCrm ? <CrmPanel doc={doc} reload={reload} /> : null}
      {showAlloc ? <AllocPanel doc={doc} reload={reload} /> : null}
    </div>
  );
}

type PoComparison = { quotationNo: string; matched: boolean; differences: { line: string; field: string; quotation: string; po: string }[] };

function PoComparisonPanel({ comparison }: { comparison: PoComparison }) {
  if (comparison.matched) {
    return (
      <div role="status" className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
        Customer PO matches quotation {comparison.quotationNo} on quantity, rate, tax and description.
      </div>
    );
  }
  return (
    <Panel title={`Differences from quotation ${comparison.quotationNo}`}>
      <p className="mb-2 text-xs text-[var(--ink-muted)]">Resolve these differences with the customer or obtain approval before creating the sales order.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[var(--surface-muted)] text-left text-[10px] uppercase text-[var(--ink-muted)]">
            <tr><th className="px-2 py-1">Line</th><th className="px-2 py-1">Difference</th><th className="px-2 py-1">Quotation</th><th className="px-2 py-1">Customer PO</th></tr>
          </thead>
          <tbody>
            {comparison.differences.map((d, i) => (
              <tr key={i} className="border-t border-[var(--border)]">
                <td className="px-2 py-1">{d.line}</td>
                <td className="px-2 py-1 font-medium text-amber-800">{d.field}</td>
                <td className="px-2 py-1">{d.quotation}</td>
                <td className="px-2 py-1">{d.po}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function CreditBanner({ customerId, value }: { customerId: string; value: string }) {
  const [c, setC] = useState<Credit | null>(null);
  useEffect(() => {
    api<Credit>(`/sales/customers/${customerId}/credit?orderValue=${encodeURIComponent(Number(value || 0).toFixed(2))}`).then(setC).catch(() => setC(null));
  }, [customerId, value]);
  if (!c || (c.action === 'NONE' && Number(c.overdue) <= 0)) return null;
  const block = c.action === 'BLOCK';
  return (
    <div role="status" className={`flex items-start gap-2 rounded border px-3 py-2 text-sm ${block ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        {c.message ? <div>{c.message} {block ? 'Submitting will be refused.' : 'Submitting will send it for approval.'}</div> : null}
        {Number(c.overdue) > 0 ? <div>{c.overdueCount} overdue invoice(s) for {inr(c.overdue)}.</div> : null}
      </div>
    </div>
  );
}

function CrmPanel({ doc, reload }: { doc: Loaded; reload: () => Promise<void> | void }) {
  const { can } = useCompany();
  const mod = DOC_TYPES[doc.docType]!.module;
  const data = (doc.fields ?? {}) as Record<string, unknown>;
  const log = (Array.isArray(data.followUps) ? data.followUps : []) as FollowUp[];
  const [modal, setModal] = useState<null | 'lost' | 'follow'>(null);
  const canLose = can(`${mod}:edit`) && doc.stage !== 'LOST' && doc.stage !== 'WON' && ['DRAFT', 'APPROVED'].includes(doc.status) && (doc.convertState ?? 'NONE') === 'NONE';
  const makeCustomer = async () => {
    try {
      const r = await api<{ code: string; name: string }>(`/crm/leads/${doc.id}/customer`, { method: 'POST', body: '{}' });
      toast.ok(`Customer ${r.code} ${r.name} created and linked`);
      await reload();
    } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <Panel title="Follow-ups" actions={<>
      {doc.docType === 'LEAD' && !doc.customerId && can('customers:create') ? <Btn size="xs" onClick={makeCustomer}><UserPlus className="h-3 w-3" />Create customer</Btn> : null}
      {doc.stage !== 'LOST' ? <Btn size="xs" onClick={() => setModal('follow')}><MessageSquarePlus className="h-3 w-3" />Log follow-up</Btn> : null}
      {canLose ? <Btn size="xs" kind="danger" onClick={() => setModal('lost')}><ThumbsDown className="h-3 w-3" />Mark lost</Btn> : null}
    </>}>
      {data.nextFollowUp ? <p className={`mb-2 text-xs ${String(data.nextFollowUp) <= today() ? 'font-medium text-amber-700' : 'text-[var(--ink-muted)]'}`}>Next follow-up: {dmy(data.nextFollowUp)}</p> : null}
      {log.length ? (
        <ol className="space-y-1.5 text-xs">
          {[...log].reverse().map((f, i) => (
            <li key={i} className="border-l-2 border-[var(--border)] pl-2">
              <div className="text-[var(--ink-muted)]">{dmy(f.on)} · {f.by}{f.outcome ? ` · ${f.outcome}` : ''}{f.next ? ` · next ${dmy(f.next)}` : ''}</div>
              <div>{f.note}</div>
            </li>
          ))}
        </ol>
      ) : <p className="text-xs text-[var(--ink-muted)]">No follow-ups logged yet.</p>}
      {modal === 'lost' ? <LostModal doc={doc} onClose={() => setModal(null)} onDone={reload} /> : null}
      {modal === 'follow' ? <FollowModal doc={doc} onClose={() => setModal(null)} onDone={reload} /> : null}
    </Panel>
  );
}

function LostModal({ doc, onClose, onDone }: { doc: Loaded; onClose: () => void; onDone: () => Promise<void> | void }) {
  const [f, setF] = useState({ reason: '', remarks: '', competitor: '', competitorPrice: '' });
  const [error, setError] = useState('');
  const go = async () => {
    try {
      const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
      await api(`/sales/${doc.docType}/${doc.id}/lost`, { method: 'POST', body: JSON.stringify(body) });
      toast.ok(`${doc.docNo} marked lost`);
      onClose();
      await onDone();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <Modal title={`Mark ${doc.docNo} lost`} onClose={onClose} footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="danger" onClick={go}>Mark lost</Btn></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Reason" required span={2}><SelectIn autoFocus value={f.reason} options={LOST_REASONS} placeholder="Choose…" onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
        <Field label="Competitor"><TextIn value={f.competitor} onChange={(e) => setF({ ...f, competitor: e.target.value })} /></Field>
        <Field label="Their price (₹)"><TextIn inputMode="decimal" className="text-right" value={f.competitorPrice} onChange={(e) => setF({ ...f, competitorPrice: e.target.value.replace(/[^0-9.]/g, '') })} /></Field>
        <Field label="Remarks" required={f.reason === 'OTHER'} span={2}><TextArea value={f.remarks} onChange={(e) => setF({ ...f, remarks: e.target.value })} /></Field>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </Modal>
  );
}

const OUTCOMES = [{ value: 'CALLED', label: 'Called' }, { value: 'NO_ANSWER', label: 'No answer' }, { value: 'MET', label: 'Met' }, { value: 'EMAILED', label: 'E-mailed' }, { value: 'WHATSAPP', label: 'WhatsApp' }, { value: 'NEGOTIATING', label: 'Negotiating' }];

function FollowModal({ doc, onClose, onDone }: { doc: Loaded; onClose: () => void; onDone: () => Promise<void> | void }) {
  const [f, setF] = useState({ note: '', outcome: 'CALLED', nextFollowUp: '' });
  const [error, setError] = useState('');
  const go = async () => {
    try {
      await api(`/crm/${doc.docType}/${doc.id}/follow-up`, { method: 'POST', body: JSON.stringify({ note: f.note, outcome: f.outcome, nextFollowUp: f.nextFollowUp || undefined }) });
      toast.ok('Follow-up logged');
      onClose();
      await onDone();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <Modal title={`Follow-up on ${doc.docNo}`} onClose={onClose} footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="primary" onClick={go}>Save</Btn></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Outcome"><SelectIn value={f.outcome} options={OUTCOMES} onChange={(e) => setF({ ...f, outcome: e.target.value })} /></Field>
        <Field label="Next follow-up"><DateIn value={f.nextFollowUp} onChange={(v) => setF({ ...f, nextFollowUp: v })} /></Field>
        <Field label="What was discussed" required span={2}><TextArea autoFocus value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </Modal>
  );
}

const KIND_LABEL: Record<string, string> = { CREDIT_NOTE: 'Credit note', ADVANCE: 'Advance against', ADJUST: 'Advance adjusted', SETTLE: 'Settled', DEBIT_NOTE: 'Debit note' };
const PAYER = new Set(['RCPT', 'PAY']);

function AllocPanel({ doc, reload }: { doc: Loaded; reload: () => Promise<void> | void }) {
  const { can } = useCompany();
  const [rows, setRows] = useState<Alloc[]>([]);
  const [open, setOpen] = useState(false);
  const load = useCallback(() => { api<Alloc[]>(`/sales/docs/${doc.id}/allocations`).then(setRows).catch(() => setRows([])); }, [doc.id]);
  useEffect(load, [load, doc.balanceDue]);
  const isDeposit = doc.fields?.isDeposit === true;
  const canAllocate = PAYER.has(doc.docType) && !isDeposit && Number(doc.balanceDue) > 0 && can('finance:edit');
  const title = doc.docType === 'RCPT' ? 'Set against invoices' : doc.docType === 'PAY' ? 'Set against bills' : doc.docType === 'PB' ? 'Payments and debit notes' : doc.docType === 'PDN' ? 'Set against bill' : 'Receipts and advances';
  return (
    <Panel title={title} actions={canAllocate ? <Btn size="xs" kind="primary" onClick={() => setOpen(true)}><Wallet className="h-3 w-3" />Allocate {inr(doc.balanceDue)}</Btn> : null}>
      {rows.length ? (
        <table className="w-full text-xs">
          <tbody>
            {rows.map((r) => {
              const other = r.from.id === doc.id ? r.to : r.from;
              return (
                <tr key={r.id} className={`border-t border-[var(--border)] ${r.reversed ? 'text-[var(--ink-faint)] line-through' : ''}`}>
                  <td className="py-1">{KIND_LABEL[r.kind] ?? r.kind}</td>
                  <td><Link className="text-[var(--navy)] hover:underline" href={`${DOC_TYPES[other.docType]?.route}/${other.id}`}>{DOC_TYPES[other.docType]?.prefix ?? other.docType} {other.docNo}</Link></td>
                  <td className="text-right tabular-nums">{inr(r.amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="text-xs text-[var(--ink-muted)]">{PAYER.has(doc.docType) ? (isDeposit ? 'Security deposit — held as a liability.' : 'Not set against anything yet (on account).') : 'Nothing set against this yet.'}</p>}
      {PAYER.has(doc.docType) && !isDeposit ? <p className="mt-2 text-xs text-[var(--ink-muted)]">Unallocated: {inr(doc.balanceDue)}</p> : null}
      {open ? <AllocateModal doc={doc} onClose={() => setOpen(false)} onDone={async () => { load(); await reload(); }} /> : null}
    </Panel>
  );
}

type OpenInv = { id: string; docNo: string; docDate: string; grandTotal: string; balanceDue: string; dueDate: string | null };

function AllocateModal({ doc, onClose, onDone }: { doc: Loaded; onClose: () => void; onDone: () => Promise<void> }) {
  const [inv, setInv] = useState<OpenInv[]>([]);
  const [amt, setAmt] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  useEffect(() => {
    const url = doc.docType === 'PAY' ? `/bills/vendors/${doc.vendorId}/open-bills` : `/sales/customers/${doc.customerId}/open-invoices`;
    api<OpenInv[]>(url).then((r) => {
      setInv(r);
      // fill oldest first
      let left = Number(doc.balanceDue);
      const pre: Record<string, string> = {};
      for (const i of r) { if (left <= 0) break; const take = Math.min(left, Number(i.balanceDue)); pre[i.id] = take.toFixed(2); left = Math.round((left - take) * 100) / 100; }
      setAmt(pre);
    }).catch((e) => setError((e as Error).message));
  }, [doc.customerId, doc.vendorId, doc.docType, doc.balanceDue]);
  const go = async () => {
    try {
      const allocations = Object.entries(amt).filter(([, v]) => Number(v) > 0).map(([invoiceId, amount]) => ({ invoiceId, amount: Number(amount).toFixed(2) }));
      await api(doc.docType === 'PAY' ? `/bills/payments/${doc.id}/allocate` : `/sales/receipts/${doc.id}/allocate`, { method: 'POST', body: JSON.stringify({ allocations }) });
      toast.ok('Receipt allocated');
      onClose();
      await onDone();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <Modal title={`Allocate ${doc.docNo} — ${inr(doc.balanceDue)} available`} wide onClose={onClose} footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="primary" onClick={go}>Allocate</Btn></>}>
      {inv.length ? (
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Invoice</th><th>Date</th><th>Due</th><th className="text-right">Total</th><th className="text-right">Balance</th><th className="text-right">Allocate</th></tr></thead>
          <tbody>
            {inv.map((i) => (
              <tr key={i.id} className="border-t border-[var(--border)]">
                <td className="py-1">{i.docNo}</td><td>{dmy(i.docDate)}</td><td>{dmy(i.dueDate)}</td>
                <td className="text-right tabular-nums">{inr(i.grandTotal)}</td><td className="text-right tabular-nums">{inr(i.balanceDue)}</td>
                <td className="py-1 text-right"><TextIn value={amt[i.id] ?? ''} onChange={(e) => setAmt({ ...amt, [i.id]: e.target.value.replace(/[^0-9.]/g, '') })} className="ml-auto h-7 w-28 text-right text-xs" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="text-sm text-[var(--ink-muted)]">No open {doc.docType === 'PAY' ? 'bills for this vendor' : 'invoices for this customer'} in this company.</p>}
      <ErrorNote>{error}</ErrorNote>
    </Modal>
  );
}
