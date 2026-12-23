'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, ArrowRightLeft, Check, Copy, FileText, GitBranch, Plus, Printer, Save, Search, Send, Mail, MessageCircle, Trash2, X, XCircle, Lock, Unlock,
} from 'lucide-react';
import { DOC_FORMS, DOC_TYPES, computeTotals, stateCodeOf, validateGstin, type FieldDef, type DocFormDef } from '@sumesh/domain';
import { api, apiDownload } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { Btn, DateIn, ErrorNote, Field, PageHeader, Panel, SelectIn, StatusBadge, TextArea, TextIn, dmy, inr, num } from './kit';
import { Picker, type LookupHit } from './picker';
import { Attachments } from './attachments';
import { Modal } from './modal';
import { toast } from './toast';
import { SalesExtras } from './sales-extras';
import { PurchaseExtras } from './purchase-extras';
import { BillingExtras } from './billing-extras';
import { RentalExtras } from './rental-extras';
import { ServiceExtras } from './service-extras';
import { SendDocModal } from './engage';
import { PartyContext } from './party-context';
import { ReuseLines } from './reuse-lines';

export type Line = {
  key: string; id?: string; itemId: string | null; itemLabel?: string | null; description: string; hsn: string; uom: string;
  qty: string; rate: string; discountPct: string; taxRatePct: string; machineId: string | null; machineLabel?: string | null;
  warehouseId: string | null; serialNo: string; batchNo: string; sourceLineId?: string | null; data: Record<string, unknown>;
};
export type Loaded = Record<string, unknown> & {
  id: string; docType: string; docNo: string; docNoFull: string; docDate: string; status: string; stage: string | null; revision: number;
  customerId: string | null; vendorId: string | null; partyName: string | null; partyGstin: string | null; placeOfSupply: string | null; isInterState: boolean;
  customer?: { companyName: string; creditLimit: string } | null; vendor?: { companyName: string } | null; site?: { name: string } | null; machine?: { serialNumber: string | null } | null;
  fields: Record<string, unknown>; lines: (Record<string, unknown> & { item?: { name: string } | null; machine?: { serialNumber: string | null } | null })[];
  chain: { nodes: { type: string; label: string; id: string; no: string; status: string; href: string; current: boolean }[] };
  approvals: { id: string; decision: string; reason: string | null; createdAt: string; approverId: string | null }[];
  balances: { lineId: string; qty: string; converted: string; remaining: string }[];
  balancesByLane?: Record<string, { lineId: string; qty: string; converted: string; remaining: string }[]>;
  lanes?: Record<string, string>;
  actions: string[]; conversions: { to: string; label: string }[];
  subtotal: string; discountTotal: string; taxableTotal: string; cgstTotal: string; sgstTotal: string; igstTotal: string; roundOff: string; grandTotal: string;
  adjustedTotal: string; balanceDue: string; cancelReason: string | null; irn: string | null; isAiDrafted: boolean;
};

let seq = 0;
const blankLine = (taxRate = '18'): Line => ({ key: `n${++seq}`, itemId: null, description: '', hsn: '', uom: 'NOS', qty: '1', rate: '0', discountPct: '0', taxRatePct: taxRate, machineId: null, warehouseId: null, serialNo: '', batchNo: '', data: {} });
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));

function fromLoaded(d: Loaded): { header: Header; lines: Line[] } {
  return {
    header: { docDate: s(d.docDate).slice(0, 10), customerId: d.customerId, vendorId: d.vendorId, partyLabel: d.customer?.companyName ?? d.vendor?.companyName ?? (d.customerId || d.vendorId ? d.partyName ?? '' : ''), partyState: d.placeOfSupply, fields: { ...d.fields } },
    lines: d.lines.map((l) => ({
      key: String(l.id), id: String(l.id), itemId: (l.itemId as string) ?? null, itemLabel: l.item?.name ?? null, description: s(l.description), hsn: s(l.hsn), uom: s(l.uom),
      qty: s(l.qty), rate: s(l.rate), discountPct: s(l.discountPct), taxRatePct: s(l.taxRatePct), machineId: (l.machineId as string) ?? null, machineLabel: l.machine?.serialNumber ?? null,
      warehouseId: (l.warehouseId as string) ?? null, serialNo: s(l.serialNo), batchNo: s(l.batchNo), sourceLineId: (l.sourceLineId as string) ?? null, data: (l.data as Record<string, unknown>) ?? {},
    })),
  };
}
type Header = { docDate: string; customerId: string | null; vendorId: string | null; partyLabel: string; partyState: string | null; fields: Record<string, unknown> };

/** One screen for every document type: header + item grid + totals, status actions, Convert to…, chain, files. */
export function DocForm({ type, id }: { type: string; id: string | null }) {
  const def = DOC_TYPES[type]!;
  const form = DOC_FORMS[type]!;
  const router = useRouter();
  const { ctx, can } = useCompany();
  const [doc, setDoc] = useState<Loaded | null>(null);
  const [header, setHeader] = useState<Header>({ docDate: today(), customerId: null, vendorId: null, partyLabel: '', partyState: null, fields: {} });
  const [lines, setLines] = useState<Line[]>(form.lines ? [blankLine()] : []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [modal, setModal] = useState<null | 'cancel' | 'reject' | 'convert' | 'send-email' | 'send-whatsapp'>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const d = await api<Loaded>(`/docs/${type}/${id}`);
      setDoc(d);
      const v = fromLoaded(d);
      setHeader(v.header);
      setLines(v.lines.length || !form.lines ? v.lines : [blankLine()]);
      setDirty(false);
      setErrors({});
    } catch (e) { setError((e as Error).message); }
  }, [id, type, form.lines]);
  useEffect(() => { void load(); }, [load]);

  // default terms for new documents
  useEffect(() => {
    if (id || !form.fields.some((f) => f.key === 'terms')) return;
    api<LookupHit[]>(`/lookup/terms?q=${type}`).then((r) => {
      const t = r.find((x) => (x.extra as { isDefault?: boolean })?.isDefault) ?? r[0];
      if (t) setHeader((h) => (h.fields.terms ? h : { ...h, fields: { ...h.fields, terms: (t.extra as { body: string }).body } }));
    }).catch(() => undefined);
  }, [id, type, form.fields]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const localKey = `sumesh_local_draft:${type}:${id ?? 'new'}`;
  const [localDraft, setLocalDraft] = useState<{ header: Header; lines: Line[]; savedAt: string } | null>(null);
  const [serverDraftRef, setServerDraftRef] = useState<{ module: string; formKey: string } | null>(null);
  const autoPaymentTerms = useRef<string | null>(null);
  useEffect(() => {
    if (id) return;
    try {
      const raw = localStorage.getItem(localKey);
      if (raw) setLocalDraft(JSON.parse(raw));
    } catch { /* ignore unreadable local draft */ }
  }, [id, localKey]);
  useEffect(() => {
    if (id || typeof window === 'undefined') return;
    const draftId = new URLSearchParams(window.location.search).get('serverDraft');
    if (!draftId) return;
    api<{ id: string; module: string; formKey: string; updatedAt: string; payload?: { docType?: string; input?: { docDate?: string; customerId?: string | null; vendorId?: string | null; fields?: Record<string, unknown>; lines?: Record<string, unknown>[] } } }[]>('/workspace/drafts')
      .then((rows) => {
        const row = rows.find((r) => r.id === draftId);
        const input = row?.payload?.input;
        if (!row || !input || row.payload?.docType !== type) return;
        setLocalDraft({
          savedAt: row.updatedAt,
          header: {
            docDate: input.docDate?.slice(0, 10) || today(),
            customerId: input.customerId ?? null,
            vendorId: input.vendorId ?? null,
            partyLabel: '',
            partyState: null,
            fields: { ...(input.fields ?? {}) },
          },
          lines: (input.lines ?? []).length
            ? (input.lines ?? []).map((l) => ({ ...blankLine(), ...l, key: `off${++seq}`, description: s(l.description) } as Line))
            : form.lines ? [blankLine()] : [],
        });
        setServerDraftRef({ module: row.module, formKey: row.formKey });
      })
      .catch(() => undefined);
  }, [id, type, form.lines]);
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      try { localStorage.setItem(localKey, JSON.stringify({ header, lines, savedAt: new Date().toISOString() })); } catch { /* storage full */ }
    }, 800);
    return () => clearTimeout(t);
  }, [dirty, header, lines, localKey]);

  const isNew = !id;
  const editable = isNew ? can(`${def.module}:create`) : !!doc?.actions.includes('edit');
  const setField = (k: string, v: unknown) => { setHeader((h) => ({ ...h, fields: { ...h.fields, [k]: v } })); setDirty(true); };

  const totals = useMemo(() => {
    if (!form.lines || !form.tax) return null;
    const supplier = ctx?.company.stateCode ?? '24';
    const pos = header.partyState ?? supplier;
    return computeTotals(lines.filter((l) => l.description || l.itemId).map((l) => ({ qty: l.qty || 0, rate: l.rate || 0, discountPct: l.discountPct || 0, taxRatePct: l.taxRatePct || 0 })), { supplierStateCode: supplier, placeOfSupply: pos, reverseCharge: header.fields.reverseCharge === true, roundToRupee: true });
  }, [lines, header.partyState, header.fields.reverseCharge, ctx, form]);

  const payload = () => ({
    docDate: header.docDate,
    customerId: form.party === 'customer' ? header.customerId : undefined,
    vendorId: form.party === 'vendor' ? header.vendorId : undefined,
    fields: header.fields,
    lines: form.lines ? lines.filter((l) => l.description.trim() || l.itemId).map((l) => ({
      id: l.id, itemId: l.itemId, description: l.description, hsn: l.hsn || null, uom: l.uom || null, qty: l.qty || '0', rate: l.rate || '0',
      discountPct: l.discountPct || '0', taxRatePct: l.taxRatePct || '0', machineId: l.machineId, warehouseId: l.warehouseId,
      serialNo: l.serialNo || null, batchNo: l.batchNo || null, sourceLineId: l.sourceLineId ?? null, data: l.data,
    })) : undefined,
  });

  const fail = (e: unknown) => {
    const err = e as Error & { data?: { fieldErrors?: Record<string, string> } };
    setErrors(err.data?.fieldErrors ?? {});
    setError(err.message);
    toast.error(err.message);
  };

  const save = async (exitAfter = true): Promise<string | null> => {
    if (!editable || busy) return null;
    setBusy(true); setError('');
    try {
      const r = isNew
        ? await api<{ id: string; docNo: string }>(`/docs/${type}`, { method: 'POST', body: JSON.stringify(payload()) })
        : await api<{ id: string; docNo: string }>(`/docs/${type}/${id}`, { method: 'PUT', body: JSON.stringify(payload()) });
      setDirty(false); setErrors({});
      try { localStorage.removeItem(localKey); } catch { /* ignore */ }
      setLocalDraft(null);
      if (serverDraftRef) {
        await api(`/workspace/drafts?module=${encodeURIComponent(serverDraftRef.module)}&formKey=${encodeURIComponent(serverDraftRef.formKey)}`, { method: 'DELETE' }).catch(() => undefined);
        setServerDraftRef(null);
      }
      toast.ok(`${def.label} ${r.docNo} saved`);
      if (exitAfter) router.push(def.route);
      else if (isNew) router.replace(`${def.route}/${r.id}`);
      else await load();
      return r.id;
    } catch (e) { fail(e); return null; } finally { setBusy(false); }
  };

  const act = async (action: string, body: Record<string, unknown> = {}) => {
    if (!id || busy) return;
    if (dirty && action === 'submit') { const ok = await save(false); if (!ok) return; }
    setBusy(true); setError('');
    try {
      const r = await api<{ id: string; status: string; docNo: string }>(`/docs/${type}/${id}/${action}`, { method: 'POST', body: JSON.stringify(body) });
      toast.ok(action === 'submit' && r.status === 'APPROVED' ? 'Submitted and approved (no approval needed)' : `${action[0]!.toUpperCase()}${action.slice(1)} done`);
      if (action === 'revise' && r.id !== id) router.push(`${def.route}/${r.id}`);
      else await load();
    } catch (e) { fail(e); } finally { setBusy(false); setModal(null); }
  };

  const duplicate = async () => {
    try {
      const r = await api<{ id: string }>(`/docs/${type}/${id}/duplicate`, { method: 'POST', body: '{}' });
      toast.ok('Copied to a new draft');
      router.push(`${def.route}/${r.id}`);
    } catch (e) { fail(e); }
  };
  const print = () => id && apiDownload(`/docs/${type}/${id}/pdf`, { open: true }).catch((e) => toast.error(e.message));

  useHotkeys({
    F2: () => void save(),
    F3: () => can(`${def.module}:create`) && router.push(`${def.route}/new`),
    F9: () => doc?.conversions.length && setModal('convert'),
    Escape: () => { if (!modal) router.push(def.route); },
    'mod+p': () => print(),
  });

  const a = doc?.actions ?? [];
  const title = isNew ? `New ${def.label}` : doc ? `${def.label} ${doc.docNoFull}` : def.label;

  return (
    <div>
      <PageHeader
        crumbs={[{ label: `${def.label}s`, href: def.route }]}
        title={<span className="flex items-center gap-2">{title}{doc ? <StatusBadge status={doc.status} stage={doc.stage} /> : null}{dirty ? <span className="text-[11px] font-normal text-amber-700">• unsaved</span> : null}</span>}
        sub={doc?.isAiDrafted ? <span className="text-violet-600">Drafted by AI — check before submitting</span> : null}
        actions={<>
          {editable ? <Btn kind="primary" hint="F2" onClick={() => void save()} disabled={busy}><Save className="h-3.5 w-3.5" />Save</Btn> : null}
          {a.includes('submit') ? <Btn onClick={() => act('submit')} disabled={busy}><Send className="h-3.5 w-3.5" />Submit</Btn> : null}
          {a.includes('approve') ? <Btn kind="primary" onClick={() => act('approve')} disabled={busy}><Check className="h-3.5 w-3.5" />Approve</Btn> : null}
          {a.includes('reject') ? <Btn kind="danger" onClick={() => setModal('reject')} disabled={busy}><X className="h-3.5 w-3.5" />Reject</Btn> : null}
          {doc?.conversions.length ? <Btn kind="primary" hint="F9" onClick={() => setModal('convert')}><ArrowRightLeft className="h-3.5 w-3.5" />Convert to…</Btn> : null}
          {a.includes('revise') ? <Btn onClick={() => act('revise')}><GitBranch className="h-3.5 w-3.5" />Revise</Btn> : null}
          {a.includes('close') ? <Btn kind="ghost" onClick={() => act('close')}><Lock className="h-3.5 w-3.5" />Close</Btn> : null}
          {a.includes('reopen') ? <Btn kind="ghost" onClick={() => act('reopen')}><Unlock className="h-3.5 w-3.5" />Reopen</Btn> : null}
          {doc ? <Btn kind="ghost" onClick={print} title="Print / PDF (Ctrl+P)"><Printer className="h-3.5 w-3.5" />Print</Btn> : null}
          {doc && (['APPROVED', 'CLOSED'].includes(doc.status) || (doc.status === 'SUBMITTED' && ['QTN', 'PI', 'SQ', 'RQ'].includes(type))) && form.party !== 'none' && (doc.customerId || doc.vendorId || type === 'LEAD') ? <>
            <Btn kind="ghost" onClick={() => setModal('send-email')} title="Send via E-mail with the PDF"><Mail className="h-3.5 w-3.5" />Email</Btn>
            <Btn kind="ghost" onClick={() => setModal('send-whatsapp')} title="Send via WhatsApp with the PDF" className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"><MessageCircle className="h-3.5 w-3.5" />WhatsApp</Btn>
          </> : null}
          {doc && can(`${def.module}:create`) ? <Btn kind="ghost" onClick={duplicate}><Copy className="h-3.5 w-3.5" />Copy</Btn> : null}
          {a.includes('cancel') ? <Btn kind="danger" onClick={() => setModal('cancel')}><XCircle className="h-3.5 w-3.5" />Cancel doc</Btn> : null}
          <Btn kind="ghost" hint="Esc" onClick={() => router.push(def.route)}><ArrowLeft className="h-3.5 w-3.5" />Exit</Btn>
        </>}
      />
      <div className="space-y-3 p-4">
        {doc?.chain?.nodes && doc.chain.nodes.length > 1 ? <ChainStrip nodes={doc.chain.nodes} /> : null}
        {doc?.status === 'CANCELLED' ? <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">Cancelled: {doc.cancelReason}</div> : null}
        <ErrorNote>{error}</ErrorNote>
        {localDraft && isNew && editable ? (
          <div className="flex flex-wrap items-center gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span>{serverDraftRef ? `A saved offline entry from ${new Date(localDraft.savedAt).toLocaleString('en-IN')} is waiting on the server. Restore it, complete the missing details and save.` : `An unsaved draft of this form from ${new Date(localDraft.savedAt).toLocaleString('en-IN')} is stored on this device.`}</span>
            <Btn size="xs" onClick={() => { setHeader(localDraft.header); setLines(localDraft.lines); setDirty(true); setLocalDraft(null); }}>Restore draft</Btn>
            <Btn size="xs" kind="ghost" onClick={() => { try { localStorage.removeItem(localKey); } catch { /* ignore */ } setLocalDraft(null); }}>Discard</Btn>
          </div>
        ) : null}

        <Panel>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="No."><TextIn value={doc?.docNoFull ?? 'Auto on save'} disabled /></Field>
            <Field label="Date" required error={errors.docDate}><DateIn value={header.docDate} disabled={!editable} onChange={(v) => { setHeader({ ...header, docDate: v }); setDirty(true); }} error={!!errors.docDate} /></Field>
            {form.party !== 'none' ? (
              <Field label={form.party === 'vendor' ? 'Vendor' : 'Customer'} required={form.party === 'vendor' || !['LEAD'].includes(type)} error={errors.customerId ?? errors.vendorId} span={2}>
                <Picker
                  kind={form.party === 'vendor' ? 'vendor' : 'customer'}
                  value={form.party === 'vendor' ? header.vendorId : header.customerId}
                  display={header.partyLabel}
                  disabled={!editable}
                  autoFocus={isNew}
                  onChange={(v, hit) => {
                    const ex = (hit?.extra ?? {}) as { gstin?: string; state?: string };
                    const st = (ex.gstin ? ex.gstin.slice(0, 2) : null) ?? stateCodeOf(ex.state);
                    setHeader((h) => ({ ...h, [form.party === 'vendor' ? 'vendorId' : 'customerId']: v, partyLabel: hit?.label ?? '', partyState: st, fields: { ...h.fields, siteId: null } }));
                    setDirty(true);
                  }}
                />
              </Field>
            ) : null}
            {form.party === 'customer' && header.customerId ? (
              <div className="sm:col-span-2 lg:col-span-4">
                <PartyContext
                  customerId={header.customerId}
                  onLoaded={(c) => {
                    if (!isNew || !form.fields.some((f) => f.key === 'paymentTerms') || !c.paymentTerms) return;
                    const terms = String(c.paymentTerms).replaceAll('_', ' ');
                    const previousAuto = autoPaymentTerms.current;
                    setHeader((h) => {
                      if (h.customerId !== c.id) return h;
                      const current = h.fields.paymentTerms;
                      if (current && current !== previousAuto) return h;
                      autoPaymentTerms.current = terms;
                      return current === terms ? h : { ...h, fields: { ...h.fields, paymentTerms: terms } };
                    });
                  }}
                />
              </div>
            ) : null}
            {form.fields.map((f) => (
              <HeaderField key={f.key} f={f} value={header.fields[f.key]} error={errors[f.key]} disabled={!editable} customerId={header.customerId} doc={doc}
                onGstAutofill={(r) => {
                  setHeader((h) => ({
                    ...h,
                    fields: {
                      ...h.fields,
                      ...(r.companyName || r.legalName ? { companyName: h.fields.companyName || r.companyName || r.legalName } : {}),
                      ...(r.city ? { city: h.fields.city || r.city } : {}),
                    },
                  }));
                  setDirty(true);
                }}
                onChange={(v, hit) => {
                  setField(f.key, v);
                  if (f.kind === 'site') {
                    const st = stateCodeOf((hit?.extra as { state?: string })?.state);
                    if (st) setHeader((h) => ({ ...h, partyState: st }));
                  }
                }} />
            ))}
          </div>
        </Panel>

        {form.lines && editable && isNew && ['QTN', 'SQ', 'RQ'].includes(type) ? (
          <ReuseLines type={type} customerId={header.customerId} lines={lines} onChange={(ls) => { setLines(ls); setDirty(true); }} />
        ) : null}
        {form.lines ? (
          <LineGrid type={type} form={form} lines={lines} editable={editable} errors={errors} balances={doc?.conversions.length ? doc.balances : undefined}
            onChange={(ls) => { setLines(ls); setDirty(true); }} />
        ) : null}

        {totals ? (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
            <div className="flex-1 text-xs text-[var(--ink-muted)]">
              {doc?.partyGstin ? <div>Party GSTIN {doc.partyGstin}</div> : null}
              <div>Place of supply: {header.partyState ?? ctx?.company.stateCode} · {totals.isInterState ? 'Inter-state (IGST)' : 'Intra-state (CGST + SGST)'}</div>
            </div>
            <table className="w-full max-w-xs text-[13px] tabular-nums">
              <tbody>
                <TotalRow label="Gross" v={totals.subtotal} />
                {totals.discountTotal !== '0.00' && totals.discountTotal !== '0' ? <TotalRow label="Discount" v={`-${totals.discountTotal}`} /> : null}
                <TotalRow label="Taxable value" v={totals.taxableTotal} />
                {totals.isInterState ? <TotalRow label="IGST" v={totals.igstTotal} /> : <><TotalRow label="CGST" v={totals.cgstTotal} /><TotalRow label="SGST" v={totals.sgstTotal} /></>}
                {totals.roundOff !== '0.00' && totals.roundOff !== '0' ? <TotalRow label="Round off" v={totals.roundOff} /> : null}
                <TotalRow label="Total" v={totals.grandTotal} bold />
                {doc && doc.adjustedTotal !== '0' && doc.adjustedTotal !== '0.00' ? <><TotalRow label={['RCPT', 'PAY', 'CN'].includes(doc.docType) ? 'Allocated' : 'Less received / adjusted'} v={doc.adjustedTotal} minus /><TotalRow label={['RCPT', 'PAY', 'CN'].includes(doc.docType) ? 'Not yet allocated' : 'Balance payable'} v={doc.balanceDue} bold /></> : null}
              </tbody>
            </table>
          </div>
        ) : null}

        {doc ? <SalesExtras doc={doc} reload={load} /> : null}
        {doc ? <PurchaseExtras doc={doc} reload={load} /> : null}
        {doc ? <BillingExtras doc={doc} reload={load} /> : null}
        {doc ? <RentalExtras doc={doc} /> : null}
        {doc ? <ServiceExtras doc={doc} reload={load} /> : null}

        {doc ? (
          <div className="grid gap-3 lg:grid-cols-2">
            <Attachments entityType={`Doc:${type}`} entityId={doc.id} canEdit={can(`${def.module}:edit`)} />
            <Panel title="Approval history">
              {doc.approvals.length ? (
                <ul className="space-y-1.5 text-xs">
                  {doc.approvals.map((x) => (
                    <li key={x.id} className="flex gap-2">
                      <span className={`font-medium ${x.decision === 'APPROVED' ? 'text-emerald-700' : x.decision === 'REJECTED' ? 'text-red-700' : 'text-amber-700'}`}>{x.decision}</span>
                      <span className="text-[var(--ink-muted)]">{dmy(x.createdAt)}</span>
                      <span className="flex-1 truncate">{(x.reason ?? '').replace(/\[roles:[^\]]*\]\s*/, '')}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-[var(--ink-muted)]">No approvals needed so far.</p>}
            </Panel>
          </div>
        ) : null}
      </div>

      {(modal === 'send-email' || modal === 'send-whatsapp') && id ? <SendDocModal type={type} id={id} initialChannel={modal === 'send-whatsapp' ? 'WHATSAPP' : 'EMAIL'} onClose={() => setModal(null)} /> : null}
      {modal === 'cancel' || modal === 'reject' ? (
        <ReasonModal title={modal === 'cancel' ? `Cancel ${doc?.docNoFull}` : `Reject ${doc?.docNoFull}`} note={modal === 'cancel' ? 'Cancelling reverses stock and accounts posted by this document. It cannot be undone.' : 'The document goes back to draft with your reason.'}
          onClose={() => setModal(null)} onOk={(reason) => act(modal, { reason })} />
      ) : null}
      {modal === 'convert' && doc ? <ConvertModal doc={doc} onClose={() => setModal(null)} /> : null}
    </div>
  );
}

function TotalRow({ label, v, bold, minus }: { label: string; v: string; bold?: boolean; minus?: boolean }) {
  return <tr className={bold ? 'border-t border-[var(--border)] font-semibold' : ''}><td className="py-0.5 text-[var(--ink-muted)]">{label}</td><td className="py-0.5 text-right">{minus ? '− ' : ''}{inr(v)}</td></tr>;
}

function ChainStrip({ nodes }: { nodes: Loaded['chain']['nodes'] }) {
  return (
    <nav aria-label="Document chain" className="flex flex-wrap items-center gap-1 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-xs">
      <FileText className="mr-1 h-3.5 w-3.5 text-[var(--ink-faint)]" />
      {nodes.map((n, i) => (
        <span key={n.type + n.id} className="flex items-center gap-1">
          {i > 0 ? <span className="text-[var(--ink-faint)]">→</span> : null}
          {n.current ? <span className="rounded bg-[var(--navy)] px-1.5 py-0.5 font-medium text-white">{n.no}</span> : (
            <Link href={n.href} className={`rounded px-1.5 py-0.5 hover:bg-[var(--surface-muted)] ${n.status === 'CANCELLED' ? 'text-red-600 line-through' : 'text-[var(--navy)]'}`} title={`${n.label} · ${n.status}`}>{n.no}</Link>
          )}
        </span>
      ))}
    </nav>
  );
}

function HeaderField({ f, value, error, disabled, onChange, onGstAutofill, customerId, doc }: { f: FieldDef; value: unknown; error?: string; disabled: boolean; onChange: (v: unknown, hit?: LookupHit | null) => void; onGstAutofill?: (r: { companyName?: string; legalName?: string; city?: string }) => void; customerId: string | null; doc: Loaded | null }) {
  const common = { label: f.label, required: f.required, error, help: f.help, span: f.span ?? (f.kind === 'textarea' ? 4 : 1) };
  if (f.key === 'gstin') {
    const v = s(value).toUpperCase();
    const chk = v.length === 15 ? validateGstin(v) : null;
    const fetchGst = async () => {
      if (!chk?.valid) return;
      try {
        const res = await api<{ valid: boolean; companyName?: string; legalName?: string; city?: string; stateName?: string }>(`/gstin/${encodeURIComponent(v)}`);
        if (res.valid) {
          onGstAutofill?.(res);
          toast.ok(res.companyName ? `Fetched: ${res.companyName}` : `Verified GSTIN (${res.stateName})`);
        }
      } catch (e) {
        toast.error((e as Error).message);
      }
    };
    return (
      <Field {...common} help={chk ? (chk.valid ? `✓ ${chk.stateName}` : chk.error) : f.help}>
        <div className="flex gap-1.5">
          <TextIn value={v} maxLength={15} disabled={disabled} onChange={(e) => onChange(e.target.value.toUpperCase().replace(/\s/g, ''))} className="font-mono uppercase" error={!!error || (chk ? !chk.valid : false)} />
          {!disabled ? (
            <Btn type="button" kind="ghost" onClick={() => void fetchGst()} disabled={!chk?.valid} title="Fetch details from GSTIN">
              <Search className="h-3.5 w-3.5" />Fetch
            </Btn>
          ) : null}
        </div>
      </Field>
    );
  }
  switch (f.kind) {
    case 'textarea': return <Field {...common}><TextArea value={s(value)} disabled={disabled} onChange={(e) => onChange(e.target.value)} rows={f.key === 'terms' ? 5 : 3} /></Field>;
    case 'select': return <Field {...common}><SelectIn value={s(value)} disabled={disabled} options={f.options ?? []} onChange={(e) => onChange(e.target.value || null)} error={!!error} /></Field>;
    case 'checkbox': return <Field {...common}><label className="flex h-8 items-center gap-2 text-[13px]"><input type="checkbox" checked={value === true} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />Yes</label></Field>;
    case 'date': return <Field {...common}><DateIn value={s(value)} disabled={disabled} onChange={(v) => onChange(v || null)} error={!!error} /></Field>;
    case 'number': case 'money': return <Field {...common}><TextIn inputMode="decimal" value={s(value)} disabled={disabled} onChange={(e) => onChange(e.target.value.replace(/[^0-9.\-]/g, ''))} className="text-right tabular-nums" error={!!error} /></Field>;
    case 'machine': return <Field {...common}><Picker kind="machine" value={value as string} display={f.key === 'machineId' ? doc?.machine?.serialNumber : undefined} params={{ customerId: customerId ?? undefined }} disabled={disabled} error={!!error} onChange={(v, h) => onChange(v, h)} placeholder="Serial no." /></Field>;
    case 'site': return <Field {...common}><Picker kind="site" value={value as string} display={doc?.site?.name} params={{ customerId: customerId ?? undefined }} disabled={disabled || !customerId} error={!!error} onChange={(v, h) => onChange(v, h)} placeholder={customerId ? 'Site' : 'Pick customer first'} /></Field>;
    case 'warehouse': return <Field {...common}><LabelledPicker kind="warehouse" value={value as string} disabled={disabled} error={!!error} onChange={onChange} /></Field>;
    case 'user': return <Field {...common}><LabelledPicker kind="user" value={value as string} disabled={disabled} error={!!error} onChange={onChange} /></Field>;
    case 'item': return <Field {...common}><LabelledPicker kind="product" value={value as string} disabled={disabled} error={!!error} onChange={onChange} /></Field>;
    default: return <Field {...common}><TextIn value={s(value)} disabled={disabled} onChange={(e) => onChange(e.target.value)} error={!!error} /></Field>;
  }
}

/** Picker that fetches the label of a saved id. */
export function LabelledPicker({ kind, value, ...p }: { kind: string; value: string | null | undefined; disabled?: boolean; error?: boolean; compact?: boolean; params?: Record<string, string | undefined>; onChange: (v: string | null, h: LookupHit | null) => void; placeholder?: string }) {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    if (!value) { setLabel(null); return; }
    let live = true;
    api<{ label: string | null }>(`/lookup/${kind}/label/${value}`).then((r) => live && setLabel(r.label)).catch(() => undefined);
    return () => { live = false; };
  }, [kind, value]);
  return <Picker kind={kind} value={value} display={label} {...p} onChange={(v, h) => { setLabel(h?.label ?? null); p.onChange(v, h); }} />;
}

/** Documents whose lines carry a machine serial. */
const SERIAL_LINE_TYPES = new Set(['GRN', 'STR', 'MIS', 'FAT', 'TC', 'PL', 'DC', 'ICR', 'TI', 'CN', 'RA', 'RDC', 'RRC', 'RIN', 'RWK', 'AMC']);

function LineGrid({ type, form, lines, editable, errors, balances, onChange }: { type: string; form: DocFormDef; lines: Line[]; editable: boolean; errors: Record<string, string>; balances?: Loaded['balances']; onChange: (l: Line[]) => void }) {
  const set = (i: number, patch: Partial<Line>) => onChange(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const add = () => onChange([...lines, blankLine(form.tax ? '18' : '0')]);
  const del = (i: number) => onChange(lines.length === 1 ? [blankLine()] : lines.filter((_, j) => j !== i));
  const showMachine = SERIAL_LINE_TYPES.has(type) || !!form.lineFields?.some((f) => f.kind === 'machine');
  const showStore = form.stock === 1 || form.stock === -1;
  const lineTotal = (l: Line) => {
    const g = Number(l.qty || 0) * Number(l.rate || 0);
    return g - (g * Number(l.discountPct || 0)) / 100;
  };
  const extra = form.lineFields ?? [];
  const bal = (id?: string) => balances?.find((b) => b.lineId === id);
  const cell = 'border-t border-[var(--border)] px-1 py-1 align-top';
  const numIn = (i: number, k: 'qty' | 'rate' | 'discountPct' | 'taxRatePct', w = 'w-20') => (
    <TextIn inputMode="decimal" value={lines[i]![k]} disabled={!editable} onChange={(e) => set(i, { [k]: e.target.value.replace(/[^0-9.]/g, '') })} className={`${w} h-7 text-right text-xs tabular-nums`} error={!!errors[`lines.${i}.${k}`]}
      onKeyDown={(e) => { if (e.key === 'Enter' && i === lines.length - 1 && k === (form.tax ? 'taxRatePct' : 'qty')) { e.preventDefault(); add(); } }} />
  );
  return (
    <Panel title={form.linesLabel ?? 'Items'} actions={editable ? <Btn size="xs" onClick={add}><Plus className="h-3 w-3" />Add line</Btn> : null}>
      <div className="-m-3 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[var(--surface-muted)] text-left text-[10px] uppercase tracking-wide text-[var(--ink-muted)]">
            <tr>
              <th className="w-8 px-2 py-1.5">#</th>
              <th className="min-w-[14rem] px-1 py-1.5">Item / description</th>
              {showMachine ? <th className="min-w-[9rem] px-1 py-1.5">Serial</th> : null}
              {showStore ? <th className="min-w-[9rem] px-1 py-1.5">Store</th> : null}
              {form.tax || type === 'RDC' ? <th className="px-1 py-1.5">HSN</th> : null}
              <th className="px-1 py-1.5 text-right">Qty</th>
              <th className="px-1 py-1.5">UOM</th>
              {extra.map((f) => <th key={f.key} className="px-1 py-1.5">{f.label}</th>)}
              {form.tax ? <><th className="px-1 py-1.5 text-right">Rate</th><th className="px-1 py-1.5 text-right">Disc %</th><th className="px-1 py-1.5 text-right">GST %</th><th className="px-2 py-1.5 text-right">Amount</th></> : null}
              {balances?.length ? <th className="px-2 py-1.5 text-right">Pending</th> : null}
              {editable ? <th className="w-8" /> : null}
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={l.key}>
                <td className={`${cell} px-2 pt-2 text-[var(--ink-faint)]`}>{i + 1}</td>
                <td className={cell}>
                  <div className="space-y-1">
                    <Picker compact kind="product" value={l.itemId} display={l.itemLabel} disabled={!editable} placeholder="Item (optional)"
                      onChange={(v, h) => {
                        const ex = (h?.extra ?? {}) as { name?: string; uom?: string; hsnCode?: string; gstRate?: string; sellingPrice?: string; purchaseCost?: string };
                        set(i, { itemId: v, itemLabel: h?.label, description: ex.name ?? l.description, uom: ex.uom ?? l.uom, hsn: ex.hsnCode ?? l.hsn, taxRatePct: form.tax && ex.gstRate ? String(ex.gstRate) : l.taxRatePct, rate: String((form.party === 'vendor' ? ex.purchaseCost : ex.sellingPrice) ?? l.rate) });
                      }} />
                    {type === 'RDC' || type === 'PO' ? (
                      <textarea value={l.description} disabled={!editable} onChange={(e) => set(i, { description: e.target.value })} placeholder="Item details (one line per row, as printed)" rows={Math.min(12, Math.max(2, l.description.split('\n').length))} aria-label={`Item details for line ${i + 1}`}
                        className={`w-full rounded border bg-white px-2 py-1 text-xs outline-none focus:border-[var(--navy)] disabled:bg-[var(--surface-muted)] ${errors[`lines.${i}.description`] ? 'border-red-500' : 'border-[var(--border)]'}`} />
                    ) : (
                      <TextIn value={l.description} disabled={!editable} onChange={(e) => set(i, { description: e.target.value })} placeholder="Description" className="h-7 text-xs" error={!!errors[`lines.${i}.description`]} />
                    )}
                  </div>
                </td>
                {showMachine ? <td className={cell}><LabelledPicker compact kind="machine" value={l.machineId} disabled={!editable} onChange={(v) => set(i, { machineId: v })} placeholder="Serial" /></td> : null}
                {showStore ? <td className={cell}><LabelledPicker compact kind="warehouse" value={l.warehouseId} disabled={!editable} onChange={(v) => set(i, { warehouseId: v })} placeholder="Header store" /></td> : null}
                {form.tax || type === 'RDC' ? <td className={cell}><TextIn value={l.hsn} disabled={!editable} onChange={(e) => set(i, { hsn: e.target.value.replace(/\D/g, '').slice(0, 8) })} className="h-7 w-20 text-xs" aria-label={`HSN for line ${i + 1}`} /></td> : null}
                <td className={cell}>{numIn(i, 'qty')}</td>
                <td className={cell}><TextIn value={l.uom} disabled={!editable} onChange={(e) => set(i, { uom: e.target.value.toUpperCase().slice(0, 10) })} className="h-7 w-14 text-xs" /></td>
                {extra.map((f) => (
                  <td key={f.key} className={cell}>
                    {f.kind === 'select'
                      ? <SelectIn value={s(l.data[f.key])} disabled={!editable} options={f.options ?? []} onChange={(e) => set(i, { data: { ...l.data, [f.key]: e.target.value } })} className="h-7 w-28 text-xs" />
                      : f.kind === 'date' ? <DateIn value={s(l.data[f.key])} disabled={!editable} onChange={(v) => set(i, { data: { ...l.data, [f.key]: v } })} className="w-32" />
                      : <TextIn value={s(l.data[f.key])} disabled={!editable || !!f.readOnly} onChange={(e) => set(i, { data: { ...l.data, [f.key]: e.target.value } })} className={`h-7 text-xs ${f.kind === 'number' || f.kind === 'money' ? 'w-20 text-right' : 'w-28'}`} />}
                  </td>
                ))}
                {form.tax ? <>
                  <td className={cell}>{numIn(i, 'rate', 'w-24')}</td>
                  <td className={cell}>{numIn(i, 'discountPct', 'w-14')}</td>
                  <td className={cell}>{numIn(i, 'taxRatePct', 'w-14')}</td>
                  <td className={`${cell} whitespace-nowrap px-2 pt-2 text-right tabular-nums`}>{num(lineTotal(l).toFixed(2))}</td>
                </> : null}
                {balances?.length ? <td className={`${cell} px-2 pt-2 text-right tabular-nums text-[var(--ink-muted)]`}>{bal(l.id) ? num(bal(l.id)!.remaining, 2) : ''}</td> : null}
                {editable ? <td className={cell}><button type="button" onClick={() => del(i)} className="mt-1 rounded p-1 text-[var(--ink-faint)] hover:bg-red-50 hover:text-red-600" aria-label={`Remove line ${i + 1}`}><Trash2 className="h-3.5 w-3.5" /></button></td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ReasonModal({ title, note, onClose, onOk }: { title: string; note: string; onClose: () => void; onOk: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <Modal title={title} onClose={onClose} footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="danger" disabled={reason.trim().length < 5} onClick={() => onOk(reason.trim())}>Confirm</Btn></>}>
      <p className="mb-2 text-sm text-[var(--ink-muted)]">{note}</p>
      <Field label="Reason (at least 5 characters)" required><TextArea autoFocus value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
    </Modal>
  );
}

function ConvertModal({ doc, onClose }: { doc: Loaded; onClose: () => void }) {
  const router = useRouter();
  const [target, setTarget] = useState(doc.conversions[0]!.to);
  const laneBal = (t: string) => doc.balancesByLane?.[doc.lanes?.[t] ?? 'MAIN'] ?? doc.balances;
  const balances = laneBal(target);
  const [qty, setQty] = useState<Record<string, string>>(() => Object.fromEntries(laneBal(doc.conversions[0]!.to).map((b) => [b.lineId, b.remaining])));
  const needsCustomer = doc.docType === 'LEAD' && !doc.customerId && DOC_FORMS[target]?.party === 'customer';
  const needsVendor = DOC_FORMS[target]?.party === 'vendor' && !doc.vendorId;
  const [fields, setFields] = useState<Record<string, unknown>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const tForm = DOC_FORMS[target]!;
  const srcKeys = new Set(Object.keys(doc.fields).filter((k) => doc.fields[k] !== null && doc.fields[k] !== ''));
  const missing = tForm.fields.filter((f) => f.required && !srcKeys.has(f.key));
  useHotkeys({ Escape: onClose });

  const go = async () => {
    setBusy(true); setError('');
    try {
      const lines = tForm.lines && balances.length ? balances.filter((b) => Number(qty[b.lineId] || 0) > 0).map((b) => ({ lineId: b.lineId, qty: qty[b.lineId] || '0' })) : undefined;
      const r = await api<{ id: string; docNo: string }>(`/docs/${doc.docType}/${doc.id}/convert`, { method: 'POST', body: JSON.stringify({ target, fields, lines }) });
      toast.ok(`${DOC_TYPES[target]!.label} ${r.docNo} created as draft`);
      router.push(`${DOC_TYPES[target]!.route}/${r.id}`);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };

  return (
    <Modal title={`Convert ${doc.docNoFull} to…`} onClose={onClose} wide footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="primary" disabled={busy} onClick={go}><ArrowRightLeft className="h-3.5 w-3.5" />Create {DOC_TYPES[target]!.label}</Btn></>}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {doc.conversions.map((c) => (
            <button key={c.to} type="button" onClick={() => { setTarget(c.to); setFields({}); setQty(Object.fromEntries(laneBal(c.to).map((b) => [b.lineId, b.remaining]))); }} className={`rounded border px-3 py-1.5 text-xs font-medium ${target === c.to ? 'border-[var(--navy)] bg-[var(--navy)] text-white' : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'}`}>{c.label}</button>
          ))}
        </div>
        {missing.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {missing.map((f) => <HeaderField key={f.key} f={{ ...f, span: 1 }} value={fields[f.key]} disabled={false} customerId={doc.customerId} doc={null} onChange={(v) => setFields({ ...fields, [f.key]: v })} />)}
          </div>
        ) : null}
        {needsCustomer ? (
          <Field label="Customer for this lead" required help="The lead has no customer yet. Pick one, or use “Create customer” on the lead.">
            <Picker kind="customer" value={(fields.customerId as string) ?? null} onChange={(v) => setFields({ ...fields, customerId: v })} />
          </Field>
        ) : null}
        {needsVendor ? (
          <Field label="Vendor" required help={doc.docType === 'RFQ' ? 'Rates are taken from this vendor’s quote on the RFQ.' : 'Rates are taken from the last PO to this vendor when the line has none.'}>
            <Picker kind="vendor" value={(fields.vendorId as string) ?? null} onChange={(v) => setFields({ ...fields, vendorId: v })} />
          </Field>
        ) : null}
        {tForm.lines && balances.length ? (
          <table className="w-full text-xs">
            <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Line</th><th className="text-right">Ordered</th><th className="text-right">Done</th><th className="text-right">Take now</th></tr></thead>
            <tbody>
              {balances.map((b, i) => {
                const l = doc.lines.find((x) => x.id === b.lineId);
                return (
                  <tr key={b.lineId} className="border-t border-[var(--border)]">
                    <td className="py-1">{i + 1}. {s(l?.description)}</td>
                    <td className="text-right tabular-nums">{num(b.qty)}</td>
                    <td className="text-right tabular-nums">{num(b.converted)}</td>
                    <td className="py-1 text-right"><TextIn value={qty[b.lineId] ?? ''} onChange={(e) => setQty({ ...qty, [b.lineId]: e.target.value.replace(/[^0-9.]/g, '') })} className="ml-auto h-7 w-20 text-right text-xs" disabled={Number(b.remaining) <= 0} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : null}
        <p className="text-xs text-[var(--ink-muted)]">The new document opens as a draft. Nothing is posted until it is approved.</p>
        <ErrorNote>{error}</ErrorNote>
      </div>
    </Modal>
  );
}

