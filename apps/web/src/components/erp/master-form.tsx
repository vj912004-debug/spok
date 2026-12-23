'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowLeft, Ban, CheckCircle2, Plus, Save, Search } from 'lucide-react';
import { MASTERS, GST_STATES, validateGstin, type MasterField } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { Btn, DateIn, ErrorNote, Field, PageHeader, Panel, SelectIn, TextArea, TextIn, inr } from './kit';
import { LabelledPicker } from './doc-form';
import { Attachments } from './attachments';
import { Modal } from './modal';
import { toast } from './toast';

const STATE_OPTIONS = Object.entries(GST_STATES).map(([code, name]) => ({ value: name, label: `${name} (${code})` })).sort((a, b) => a.label.localeCompare(b.label));
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
type Rec = Record<string, unknown> & { id?: string };
type Dup = { id: string; code: string; name: string; gstin: string | null; sameGstin: boolean };
export type GstinLookupDto = {
  valid: boolean;
  gstin?: string;
  pan?: string;
  stateCode?: string;
  stateName?: string;
  source?: string;
  legalName?: string;
  tradeName?: string;
  companyName?: string;
  status?: string;
  taxpayerType?: string;
  constitution?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  liveConfigured?: boolean;
  liveError?: string;
  note?: string;
  error?: string;
};

/** Create / edit any master, with GSTIN check, duplicate warning, and customer sites + contacts. */
export function MasterForm({ entity, id }: { entity: string; id: string | null }) {
  const def = MASTERS[entity]!;
  const router = useRouter();
  const { can } = useCompany();
  const [rec, setRec] = useState<Rec>({ isActive: true });
  const [orig, setOrig] = useState<Rec | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [dups, setDups] = useState<Dup[]>([]);
  const [gstInfo, setGstInfo] = useState<GstinLookupDto | null>(null);
  const [gstBusy, setGstBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const isNew = !id;
  const editable = isNew ? can(`${def.module}:create`) : can(`${def.module}:edit`);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const r = await api<Rec>(`/masters/${entity}/${id}`);
      setRec(r); setOrig(r);
    } catch (e) { setError((e as Error).message); }
  }, [entity, id]);
  useEffect(() => { void load(); }, [load]);

  const fetchGstDetails = useCallback(async (rawGstin: string, overwrite = false) => {
    const up = rawGstin.trim().toUpperCase();
    if (up.length !== 15 || !validateGstin(up).valid) return;
    setGstBusy(true);
    try {
      const res = await api<GstinLookupDto>(`/gstin/${encodeURIComponent(up)}`);
      setGstInfo(res);
      if (!res.valid) return;
      setRec((r) => {
        if (s(r.gstin).toUpperCase() !== up) return r;
        const n = { ...r };
        const fill = (key: string, val?: string) => {
          if (!val) return;
          if (overwrite || !s(n[key]).trim()) n[key] = val;
        };
        const st = res.state || res.stateName;
        fill('companyName', res.companyName || res.legalName);
        if (entity === 'customers') {
          fill('pan', res.pan);
          fill('billingAddress', res.address);
          fill('billingCity', res.city);
          fill('billingState', st);
          fill('billingPincode', res.pincode);
        } else if (entity === 'vendors') {
          fill('address', res.address);
          fill('city', res.city);
          fill('state', st);
          fill('pincode', res.pincode);
        }
        return n;
      });
      if (overwrite) {
        toast.ok(res.companyName ? `Fetched: ${res.companyName}` : `Verified GSTIN (${res.stateName})`);
      }
    } catch (e) {
      if (overwrite) toast.error((e as Error).message);
    } finally {
      setGstBusy(false);
    }
  }, [entity]);

  // duplicate warning while typing a new customer / vendor
  useEffect(() => {
    if (!isNew || !['customers', 'vendors'].includes(entity)) return;
    const t = setTimeout(() => {
      if (!rec.companyName && !rec.gstin && !rec.phone) { setDups([]); return; }
      api<Dup[]>(`/masters/${entity}/check-duplicates`, { method: 'POST', body: JSON.stringify({ companyName: rec.companyName, gstin: rec.gstin, phone: rec.phone }) }).then(setDups).catch(() => undefined);
    }, 400);
    return () => clearTimeout(t);
  }, [isNew, entity, rec.companyName, rec.gstin, rec.phone]);

  const set = (k: string, v: unknown) => {
    setRec((r) => {
      const n = { ...r, [k]: v };
      if (k === 'gstin' && typeof v === 'string') {
        const up = v.trim().toUpperCase();
        if (up.length !== 15) setGstInfo(null);
        if (up.length === 15 && validateGstin(up).valid) {
          const st = GST_STATES[up.slice(0, 2)];
          if (entity === 'customers') { if (!n.pan) n.pan = up.slice(2, 12); if (!n.billingState && st) n.billingState = st; }
          if (entity === 'vendors' && !n.state && st) n.state = st;
        }
      }
      return n;
    });
    if (k === 'gstin' && typeof v === 'string') {
      const up = v.trim().toUpperCase();
      if (up.length === 15 && validateGstin(up).valid && isNew) {
        void fetchGstDetails(up, false);
      }
    }
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const save = async () => {
    if (!editable || busy) return;
    setBusy(true); setError('');
    try {
      const body: Rec = {};
      for (const f of def.fields) if (!f.readOnly && (isNew || s(rec[f.key]) !== s(orig?.[f.key]))) body[f.key] = rec[f.key] instanceof Date ? rec[f.key] : rec[f.key] ?? null;
      for (const f of def.fields) if (f.kind === 'date' && typeof body[f.key] === 'string') body[f.key] = String(body[f.key]).slice(0, 10);
      const r = isNew
        ? await api<Rec>(`/masters/${entity}${dups.length && !dups.some((d) => d.sameGstin) ? '?allowDuplicate=true' : ''}`, { method: 'POST', body: JSON.stringify(body) })
        : await api<Rec>(`/masters/${entity}/${id}`, { method: 'PUT', body: JSON.stringify(body) });
      toast.ok(`${def.label} ${s(r[def.codeField])} saved`);
      router.push(def.route);
    } catch (e) {
      const err = e as Error & { data?: { fieldErrors?: Record<string, string> } };
      setErrors(err.data?.fieldErrors ?? {}); setError(err.message);
    } finally { setBusy(false); }
  };

  const toggleActive = async () => {
    const deactivate = entity === 'machines' ? rec.status !== 'RETIRED' : rec.isActive !== false;
    if (deactivate && !confirm(`${entity === 'machines' ? 'Retire' : 'Deactivate'} ${s(rec[def.nameField])}? It stays in history but cannot be picked on new documents.`)) return;
    try { await api(`/masters/${entity}/${id}/${deactivate ? 'deactivate' : 'activate'}`, { method: 'POST', body: '{}' }); await load(); } catch (e) { toast.error((e as Error).message); }
  };

  useHotkeys({ F2: () => void save(), F3: () => router.push(`${def.route}/new`), Escape: () => router.push(def.route) });

  const groups = [...new Set(def.fields.map((f) => f.group ?? 'Details'))];
  const inactive = entity === 'machines' ? rec.status === 'RETIRED' : rec.isActive === false;

  return (
    <div>
      <PageHeader crumbs={[{ label: def.plural, href: def.route }]} title={isNew ? `New ${def.label.toLowerCase()}` : `${s(rec[def.codeField])} · ${s(rec[def.nameField])}`}
        sub={inactive ? <span className="text-red-600">{entity === 'machines' ? 'Retired' : 'Inactive'}</span> : null}
        actions={<>
          {entity === 'machines' && id ? <Link href={`/machines/${id}`} className="text-xs text-[var(--navy)] hover:underline">Machine record →</Link> : null}
          {!isNew && editable ? <Btn kind="ghost" onClick={toggleActive}>{inactive ? <><CheckCircle2 className="h-3.5 w-3.5" />Activate</> : <><Ban className="h-3.5 w-3.5" />{entity === 'machines' ? 'Retire' : 'Deactivate'}</>}</Btn> : null}
          {editable ? <Btn kind="primary" hint="F2" disabled={busy} onClick={() => void save()}><Save className="h-3.5 w-3.5" />Save</Btn> : null}
          <Btn kind="ghost" hint="Esc" onClick={() => router.push(def.route)}><ArrowLeft className="h-3.5 w-3.5" />Exit</Btn>
        </>} />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {dups.length ? (
          <div className={`rounded border px-3 py-2 text-sm ${dups.some((d) => d.sameGstin) ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
            <AlertTriangle className="mr-1 inline h-4 w-4" />{dups.some((d) => d.sameGstin) ? 'This GSTIN is already registered:' : 'Possible duplicates:'}{' '}
            {dups.map((d, i) => <span key={d.id}>{i ? ', ' : ''}<Link className="underline" href={`${def.route}/${d.id}`}>{d.code} {d.name}</Link></span>)}
          </div>
        ) : null}
        {groups.map((g) => (
          <Panel key={g} title={g}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {def.fields.filter((f) => (f.group ?? 'Details') === g).map((f) => (
                <MasterInput
                  key={f.key}
                  f={f}
                  value={rec[f.key]}
                  error={errors[f.key]}
                  disabled={!editable || !!f.readOnly}
                  onChange={(v) => set(f.key, v)}
                  isNew={isNew}
                  gstInfo={f.kind === 'gstin' ? gstInfo : undefined}
                  gstBusy={f.kind === 'gstin' ? gstBusy : undefined}
                  onFetchGst={f.kind === 'gstin' ? () => void fetchGstDetails(s(rec.gstin), true) : undefined}
                />
              ))}
            </div>
          </Panel>
        ))}
        {entity === 'customers' && id ? <CustomerExtras id={id} rec={rec} canEdit={editable} reload={load} /> : null}
        {id ? <Attachments entityType={def.label === 'Item' ? 'Product' : def.label === 'Store' ? 'Warehouse' : def.label} entityId={id} canEdit={editable} /> : null}
      </div>
    </div>
  );
}

function MasterInput({ f, value, error, disabled, onChange, isNew, gstInfo, gstBusy, onFetchGst }: { f: MasterField; value: unknown; error?: string; disabled: boolean; onChange: (v: unknown) => void; isNew: boolean; gstInfo?: GstinLookupDto | null; gstBusy?: boolean; onFetchGst?: () => void }) {
  const span = f.kind === 'textarea' ? 2 : 1;
  const p = { label: f.label, required: f.required, error, help: f.help, span };
  switch (f.kind) {
    case 'textarea': return <Field {...p}><TextArea value={s(value)} disabled={disabled} onChange={(e) => onChange(e.target.value)} /></Field>;
    case 'select': return <Field {...p}><SelectIn value={s(value)} options={f.options ?? []} disabled={disabled} onChange={(e) => onChange(e.target.value || null)} error={!!error} /></Field>;
    case 'state': return <Field {...p}><SelectIn value={s(value)} options={STATE_OPTIONS} disabled={disabled} onChange={(e) => onChange(e.target.value || null)} /></Field>;
    case 'bool': return <Field {...p}><label className="flex h-8 items-center gap-2 text-[13px]"><input type="checkbox" checked={value === true || (value === undefined && f.key === 'isActive')} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />Yes</label></Field>;
    case 'date': return <Field {...p}><DateIn value={s(value)} disabled={disabled} onChange={(v) => onChange(v || null)} error={!!error} /></Field>;
    case 'int': case 'money': case 'qty': case 'pct':
      return <Field {...p}><TextIn inputMode="decimal" value={s(value)} disabled={disabled} onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ''))} className="text-right tabular-nums" error={!!error} /></Field>;
    case 'gstin': {
      const v = s(value).toUpperCase();
      const chk = v.length === 15 ? validateGstin(v) : null;
      const statusText = gstInfo?.valid
        ? [gstInfo.status, gstInfo.constitution, gstInfo.stateName].filter(Boolean).join(' · ')
        : chk
          ? (chk.valid ? `✓ ${GST_STATES[v.slice(0, 2)]}` : chk.error)
          : f.help;
      return <Field {...p} help={statusText} error={error}>
        <div className="flex gap-1.5">
          <TextIn value={v} maxLength={15} disabled={disabled} onChange={(e) => onChange(e.target.value.toUpperCase().replace(/\s/g, ''))} className="font-mono uppercase" error={!!error || (chk ? !chk.valid : false)} />
          {!disabled && onFetchGst ? (
            <Btn type="button" kind="ghost" onClick={onFetchGst} disabled={gstBusy || v.length !== 15 || !chk?.valid} title="Fetch taxpayer details from GSTIN">
              <Search className="h-3.5 w-3.5" />{gstBusy ? '…' : 'Fetch'}
            </Btn>
          ) : null}
        </div>
      </Field>;
    }
    case 'pan': return <Field {...p}><TextIn value={s(value).toUpperCase()} maxLength={10} disabled={disabled} onChange={(e) => onChange(e.target.value.toUpperCase())} className="font-mono uppercase" error={!!error} /></Field>;
    case 'customer': return <Field {...p}><LabelledPicker kind="customer" value={value as string} disabled={disabled} onChange={(v) => onChange(v)} /></Field>;
    case 'product': return <Field {...p}><LabelledPicker kind="product" value={value as string} disabled={disabled} onChange={(v) => onChange(v)} /></Field>;
    case 'warehouse': return <Field {...p}><LabelledPicker kind="warehouse" value={value as string} disabled={disabled} onChange={(v) => onChange(v)} /></Field>;
    case 'category': return <Field {...p}><LabelledPicker kind="category" value={value as string} disabled={disabled} onChange={(v) => onChange(v)} /></Field>;
    case 'user': return <Field {...p}><LabelledPicker kind="user" value={value as string} disabled={disabled} onChange={(v) => onChange(v)} /></Field>;
    default:
      return <Field {...p}><TextIn value={s(value)} disabled={disabled} placeholder={f.readOnly && isNew ? 'Auto' : undefined} onChange={(e) => onChange(e.target.value)} error={!!error} type={f.kind === 'email' ? 'email' : f.kind === 'phone' ? 'tel' : 'text'} /></Field>;
  }
}

type Site = { id: string; name: string; address: string | null; city: string | null; state: string | null; pincode: string | null; contactName: string | null; contactPhone: string | null; isPrimary: boolean };
type Contact = { id: string; name: string; designation: string | null; email: string | null; phone: string | null; mobile: string | null; isPrimary: boolean };
type Summary = { open: { docType: string; count: number }[]; outstanding: string; creditLimit: string; machines: { id: string; serialNumber: string | null; name: string; status: string; currentSiteName: string | null }[] };

function CustomerExtras({ id, rec, canEdit, reload }: { id: string; rec: Rec; canEdit: boolean; reload: () => Promise<void> }) {
  const [sum, setSum] = useState<Summary | null>(null);
  const [edit, setEdit] = useState<null | { kind: 'site'; v: Partial<Site> } | { kind: 'contact'; v: Partial<Contact> }>(null);
  useEffect(() => { api<Summary>(`/masters/customers/${id}/summary`).then(setSum).catch(() => undefined); }, [id]);
  const sites = (rec.sites as Site[] | undefined) ?? [];
  const contacts = (rec.contacts as Contact[] | undefined) ?? [];
  const over = sum && Number(sum.creditLimit) > 0 && Number(sum.outstanding) > Number(sum.creditLimit);

  const saveEdit = async () => {
    if (!edit) return;
    const { id: subId, ...body } = edit.v as Record<string, unknown> & { id?: string };
    delete body.customerId; delete body.createdAt; delete body.updatedAt; delete body.code;
    for (const k of Object.keys(body)) if (body[k] === null || body[k] === '') delete body[k];
    const path = `/masters/customers/${id}/${edit.kind === 'site' ? 'sites' : 'contacts'}${subId ? `/${subId}` : ''}`;
    try { await api(path, { method: subId ? 'PUT' : 'POST', body: JSON.stringify(body) }); setEdit(null); await reload(); toast.ok('Saved'); } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <>
      {sum ? (
        <Panel title="Account">
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div><div className="text-xs text-[var(--ink-muted)]">Outstanding</div><div className={`font-semibold tabular-nums ${over ? 'text-red-700' : ''}`}>{inr(sum.outstanding)}</div>{over ? <div className="text-xs text-red-700">Over credit limit</div> : null}</div>
            <div><div className="text-xs text-[var(--ink-muted)]">Credit limit</div><div className="font-semibold tabular-nums">{Number(sum.creditLimit) ? inr(sum.creditLimit, 0) : 'No limit'}</div></div>
            <div><div className="text-xs text-[var(--ink-muted)]">Open documents</div><div>{sum.open.length ? sum.open.map((o) => `${o.count} ${o.docType}`).join(' · ') : 'None'}</div></div>
          </div>
          {sum.machines.length ? <div className="mt-3 text-xs"><span className="text-[var(--ink-muted)]">Machines: </span>{sum.machines.map((m, i) => <span key={m.id}>{i ? ', ' : ''}<Link href={`/machines/${m.id}`} className="text-[var(--navy)] hover:underline">{m.serialNumber}</Link></span>)}</div> : null}
        </Panel>
      ) : null}
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title={`Sites (${sites.length})`} actions={canEdit ? <Btn size="xs" onClick={() => setEdit({ kind: 'site', v: {} })}><Plus className="h-3 w-3" />Site</Btn> : null}>
          {sites.length ? <ul className="space-y-1.5 text-xs">{sites.map((x) => (
            <li key={x.id}><button type="button" disabled={!canEdit} onClick={() => setEdit({ kind: 'site', v: x })} className="text-left hover:text-[var(--navy)]"><b>{x.name}</b>{x.isPrimary ? ' (primary)' : ''} — {[x.address, x.city, x.state, x.pincode].filter(Boolean).join(', ')}{x.contactName ? ` · ${x.contactName} ${x.contactPhone ?? ''}` : ''}</button></li>
          ))}</ul> : <p className="text-xs text-[var(--ink-muted)]">Add the substations / plants where machines go. The site state decides the place of supply.</p>}
        </Panel>
        <Panel title={`Contacts (${contacts.length})`} actions={canEdit ? <Btn size="xs" onClick={() => setEdit({ kind: 'contact', v: {} })}><Plus className="h-3 w-3" />Contact</Btn> : null}>
          {contacts.length ? <ul className="space-y-1.5 text-xs">{contacts.map((x) => (
            <li key={x.id}><button type="button" disabled={!canEdit} onClick={() => setEdit({ kind: 'contact', v: x })} className="text-left hover:text-[var(--navy)]"><b>{x.name}</b>{x.designation ? `, ${x.designation}` : ''}{x.isPrimary ? ' (primary)' : ''} · {[x.mobile, x.phone, x.email].filter(Boolean).join(' · ')}</button></li>
          ))}</ul> : <p className="text-xs text-[var(--ink-muted)]">No contacts yet.</p>}
        </Panel>
      </div>
      {edit ? (
        <Modal title={`${edit.v.id ? 'Edit' : 'New'} ${edit.kind}`} onClose={() => setEdit(null)} footer={<><Btn onClick={() => setEdit(null)}>Back</Btn><Btn kind="primary" onClick={saveEdit}>Save</Btn></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            {(edit.kind === 'site'
              ? [['name', 'Site name'], ['address', 'Address'], ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code'], ['contactName', 'Contact'], ['contactPhone', 'Contact phone']]
              : [['name', 'Name'], ['designation', 'Designation'], ['mobile', 'Mobile'], ['phone', 'Phone'], ['email', 'Email']]
            ).map(([k, label]) => (
              <Field key={k} label={label!} required={k === 'name'}>
                {k === 'state'
                  ? <SelectIn value={s((edit.v as Record<string, unknown>)[k!])} options={STATE_OPTIONS} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, [k!]: e.target.value } } as typeof edit)} />
                  : <TextIn value={s((edit.v as Record<string, unknown>)[k!])} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, [k!]: e.target.value } } as typeof edit)} />}
              </Field>
            ))}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!edit.v.isPrimary} onChange={(e) => setEdit({ ...edit, v: { ...edit.v, isPrimary: e.target.checked } } as typeof edit)} />Primary</label>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
