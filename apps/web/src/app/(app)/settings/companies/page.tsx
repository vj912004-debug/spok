'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { validateGstin } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, ErrorNote, Field, PageHeader, Panel, TextArea, TextIn, dmy } from '@/components/erp/kit';
import { Modal } from '@/components/erp/modal';
import { toast } from '@/components/erp/toast';

type Company = Record<string, unknown> & { id: string; code: string; legalName: string; gstin: string; pan: string; stateName: string; einvoiceApplicable: boolean; isDefault: boolean;
  financialYears: { id: string; code: string; startDate: string; endDate: string; isCurrent: boolean; isClosed: boolean }[] };
const EDIT: [string, string][] = [['legalName', 'Legal name'], ['tradeName', 'Trade name'], ['cin', 'CIN'], ['addressLine1', 'Address line 1'], ['addressLine2', 'Address line 2'], ['city', 'City'], ['pincode', 'PIN code'], ['phone', 'Phone'], ['email', 'Email'], ['website', 'Website'], ['bankName', 'Bank'], ['bankAccountNo', 'Account no.'], ['bankIfsc', 'IFSC'], ['bankBranch', 'Branch']];

export default function Companies() {
  const { can } = useCompany();
  const [rows, setRows] = useState<Company[]>([]);
  const [edit, setEdit] = useState<Record<string, Record<string, unknown>>>({});
  const [adding, setAdding] = useState(false);
  const [newCo, setNewCo] = useState<Record<string, string>>({ code: '', gstin: '', legalName: '', tradeName: '', addressLine1: '', city: '', pincode: '' });
  const [gstBusy, setGstBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(() => { api<Company[]>('/settings/companies').then(setRows).catch((e) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const canEdit = can('settings:edit');
  const save = async (c: Company) => {
    try { await api(`/settings/companies/${c.id}`, { method: 'PUT', body: JSON.stringify(edit[c.id] ?? {}) }); toast.ok('Saved'); setEdit({ ...edit, [c.id]: {} }); load(); } catch (e) { toast.error((e as Error).message); }
  };
  const fetchNewGst = async () => {
    const g = (newCo.gstin ?? '').trim().toUpperCase();
    if (!validateGstin(g).valid) { toast.error('Enter a valid 15-character GSTIN first.'); return; }
    setGstBusy(true);
    try {
      const r = await api<{ valid: boolean; legalName?: string; tradeName?: string; companyName?: string; address?: string; city?: string; pincode?: string; stateName?: string; error?: string }>(`/gstin/${encodeURIComponent(g)}`);
      if (!r.valid) { toast.error(r.error ?? 'Invalid GSTIN'); return; }
      setNewCo((p) => ({
        ...p,
        gstin: g,
        legalName: r.legalName || p.legalName || '',
        tradeName: r.tradeName || p.tradeName || '',
        addressLine1: r.address || p.addressLine1 || '',
        city: r.city || p.city || '',
        pincode: r.pincode || p.pincode || '',
      }));
      toast.ok(r.legalName ? `Fetched: ${r.legalName}` : `Verified GSTIN (${r.stateName})`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setGstBusy(false);
    }
  };
  const createCompany = async () => {
    try {
      await api('/settings/companies', { method: 'POST', body: JSON.stringify(newCo) });
      toast.ok('Company created');
      setAdding(false);
      setNewCo({ code: '', gstin: '', legalName: '', tradeName: '', addressLine1: '', city: '', pincode: '' });
      load();
    } catch (e) { toast.error((e as Error).message); }
  };
  const fy = async (c: Company) => {
    const y = prompt('Start year of the new financial year (e.g. 2027 for FY 27-28)');
    if (!y) return;
    try { await api(`/settings/companies/${c.id}/fy`, { method: 'POST', body: JSON.stringify({ startYear: y }) }); load(); } catch (e) { toast.error((e as Error).message); }
  };
  const fyAct = async (id: string, action: string) => {
    if (action === 'close' && !confirm('Close this financial year? No documents can then be dated in it.')) return;
    try { await api(`/settings/fy/${id}`, { method: 'POST', body: JSON.stringify({ action }) }); load(); } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <div>
      <PageHeader title="Companies & financial years" sub="Each GSTIN has its own number series, books and returns. Masters are shared."
        actions={canEdit ? <Btn kind="primary" onClick={() => setAdding(true)}><Plus className="h-3.5 w-3.5" />Add company</Btn> : null} />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {rows.map((c) => {
          const e = edit[c.id] ?? {};
          const v = (k: string) => String((k in e ? e[k] : c[k]) ?? '');
          return (
            <Panel key={c.id} title={`${c.code} · GSTIN ${c.gstin} · PAN ${c.pan} · ${c.stateName}${c.isDefault ? ' · default' : ''}`} actions={canEdit && Object.keys(e).length ? <Btn size="xs" kind="primary" onClick={() => save(c)}>Save</Btn> : null}>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {EDIT.map(([k, label]) => <Field key={k} label={label}><TextIn value={v(k)} disabled={!canEdit} onChange={(ev) => setEdit({ ...edit, [c.id]: { ...e, [k]: ev.target.value } })} /></Field>)}
                <Field label="Letterhead footer" span={2}><TextArea value={v('letterheadFooter')} disabled={!canEdit} onChange={(ev) => setEdit({ ...edit, [c.id]: { ...e, letterheadFooter: ev.target.value } })} rows={2} /></Field>
                <Field label="E-invoicing applies"><label className="flex h-8 items-center gap-2 text-sm"><input type="checkbox" disabled={!canEdit} checked={'einvoiceApplicable' in e ? e.einvoiceApplicable === true : c.einvoiceApplicable} onChange={(ev) => setEdit({ ...edit, [c.id]: { ...e, einvoiceApplicable: ev.target.checked } })} />IRN required before final print</label></Field>
              </div>
              <div className="mt-3 border-t border-[var(--border)] pt-2">
                <div className="mb-1 flex items-center text-xs font-semibold uppercase text-[var(--ink-muted)]">Financial years {canEdit ? <Btn size="xs" kind="ghost" className="ml-auto" onClick={() => fy(c)}>+ Year</Btn> : null}</div>
                <ul className="space-y-1 text-[13px]">
                  {c.financialYears.map((f) => (
                    <li key={f.id} className="flex items-center gap-2">
                      <span className="w-14 font-mono">{f.code}</span><span className="text-[var(--ink-muted)]">{dmy(f.startDate)} – {dmy(f.endDate)}</span>
                      {f.isCurrent ? <span className="rounded bg-emerald-50 px-1.5 text-[11px] text-emerald-700">current</span> : null}
                      {f.isClosed ? <span className="rounded bg-slate-100 px-1.5 text-[11px]">closed</span> : null}
                      {can('settings:approve') ? <span className="ml-auto flex gap-1">
                        {!f.isCurrent ? <Btn size="xs" kind="ghost" onClick={() => fyAct(f.id, 'current')}>Make current</Btn> : null}
                        <Btn size="xs" kind="ghost" onClick={() => fyAct(f.id, f.isClosed ? 'reopen' : 'close')}>{f.isClosed ? 'Reopen' : 'Close year'}</Btn>
                      </span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            </Panel>
          );
        })}
      </div>
      {adding ? (
        <Modal title="Add company" onClose={() => setAdding(false)} wide footer={<>
          <Btn kind="ghost" onClick={() => setAdding(false)}>Cancel</Btn>
          <Btn kind="primary" onClick={() => void createCompany()} disabled={!newCo.code || !newCo.gstin}>Create</Btn>
        </>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Short code (2-6 chars)" required><TextIn value={newCo.code ?? ''} maxLength={6} onChange={(e) => setNewCo({ ...newCo, code: e.target.value.toUpperCase() })} placeholder="SP" /></Field>
            <Field label="GSTIN" required>
              <div className="flex gap-1.5">
                <TextIn value={newCo.gstin ?? ''} maxLength={15} className="font-mono uppercase" onChange={(e) => setNewCo({ ...newCo, gstin: e.target.value.toUpperCase().replace(/\s/g, '') })} placeholder="24ABACS2821F1ZT" />
                <Btn type="button" kind="ghost" onClick={() => void fetchNewGst()} disabled={gstBusy}><Search className="h-3.5 w-3.5" />{gstBusy ? '…' : 'Fetch'}</Btn>
              </div>
            </Field>
            <Field label="Legal name"><TextIn value={newCo.legalName ?? ''} onChange={(e) => setNewCo({ ...newCo, legalName: e.target.value })} /></Field>
            <Field label="Trade name"><TextIn value={newCo.tradeName ?? ''} onChange={(e) => setNewCo({ ...newCo, tradeName: e.target.value })} /></Field>
            <Field label="Address line 1"><TextIn value={newCo.addressLine1 ?? ''} onChange={(e) => setNewCo({ ...newCo, addressLine1: e.target.value })} /></Field>
            <Field label="City"><TextIn value={newCo.city ?? ''} onChange={(e) => setNewCo({ ...newCo, city: e.target.value })} /></Field>
            <Field label="PIN code"><TextIn value={newCo.pincode ?? ''} maxLength={6} onChange={(e) => setNewCo({ ...newCo, pincode: e.target.value })} /></Field>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
