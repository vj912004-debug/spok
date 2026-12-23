'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Ban, CheckCircle2, Download, Eye, FileSpreadsheet, Plus, QrCode, Upload } from 'lucide-react';
import { MASTERS, type MasterField } from '@sumesh/domain';
import { api, apiDownload, apiUpload, qs } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { Btn, Empty, ErrorNote, PageHeader, SelectIn, TextIn, dmy, inr } from './kit';
import { Modal } from './modal';
import { toast } from './toast';

type Row = Record<string, unknown> & { id: string };

export function cellValue(f: MasterField, r: Row): string {
  const v = r[f.key];
  if (v === null || v === undefined || v === '') return '';
  if (f.kind === 'money') return inr(v, 0);
  if (f.kind === 'date') return dmy(v);
  if (f.kind === 'bool') return v ? 'Yes' : 'No';
  if (f.kind === 'select') return f.options?.find((o) => o.value === v)?.label ?? String(v);
  if (f.kind === 'customer') return String((r.currentCustomer as { companyName?: string } | null)?.companyName ?? '');
  return String(v);
}

/** List screen for any master: search, filters on select fields, Excel export/import, row actions, F3 new. */
export function MasterList({ entity }: { entity: string }) {
  const def = MASTERS[entity]!;
  const router = useRouter();
  const { can } = useCompany();
  const [q, setQ] = useState('');
  const [active, setActive] = useState('true');
  const [filter, setFilter] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: def.nameField, dir: 'asc' });
  const [data, setData] = useState<{ items: Row[]; meta: { total: number; pageCount: number } } | null>(null);
  const [error, setError] = useState('');
  const [sel, setSel] = useState(0);
  const [importing, setImporting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const cols = def.fields.filter((f) => f.list);
  const filters = def.fields.filter((f) => f.kind === 'select' && f.list);
  const base = def.route;
  const canEdit = can(`${def.module}:edit`);

  const load = useCallback(async () => {
    try {
      setError('');
      setData(await api(`/masters/${entity}${qs({ q, active, page, pageSize: 50, sort: sort.key, dir: sort.dir, ...filter })}`));
      setSel(0);
    } catch (e) { setError((e as Error).message); }
  }, [entity, q, active, page, sort, filter]);
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);
  useHotkeys({ F3: () => can(`${def.module}:create`) && router.push(`${base}/new`) });
  const items = data?.items ?? [];

  const toggleActive = async (r: Row) => {
    const inactive = entity === 'machines' ? r.status === 'RETIRED' : r.isActive === false;
    const label = String(r[def.nameField] ?? r[def.codeField] ?? '');
    if (!inactive && !confirm(`${entity === 'machines' ? 'Retire' : 'Deactivate'} ${label}? It stays in history but cannot be picked on new documents.`)) return;
    setBusyId(r.id);
    try {
      await api(`/masters/${entity}/${r.id}/${inactive ? 'activate' : 'deactivate'}`, { method: 'POST', body: '{}' });
      toast.ok(`${label} ${inactive ? 'activated' : entity === 'machines' ? 'retired' : 'deactivated'}`);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div tabIndex={-1} className="outline-none" onKeyDown={(e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'SELECT') return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
      if (e.key === 'Enter' && items[sel]) router.push(`${base}/${items[sel]!.id}`);
    }}>
      <PageHeader title={def.plural} sub={data ? `${data.meta.total} records` : null} actions={<>
        {can(`${def.module}:export`) ? <Btn onClick={() => apiDownload(`/masters/${entity}/export.xlsx${qs({ q, active })}`).catch((e) => toast.error(e.message))}><Download className="h-3.5 w-3.5" />Excel</Btn> : null}
        {can(`${def.module}:create`) ? <Btn onClick={() => setImporting(true)}><Upload className="h-3.5 w-3.5" />Import</Btn> : null}
        {can(`${def.module}:create`) ? <Btn kind="primary" hint="F3" onClick={() => router.push(`${base}/new`)}><Plus className="h-3.5 w-3.5" />New</Btn> : null}
      </>} />
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-white px-4 py-2">
        <TextIn value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={`Search ${def.plural.toLowerCase()}…`} className="w-64" aria-label="Search" autoFocus />
        {filters.map((f) => (
          <SelectIn key={f.key} value={filter[f.key] ?? ''} options={f.options ?? []} placeholder={`All — ${f.label}`} onChange={(e) => { setFilter({ ...filter, [f.key]: e.target.value }); setPage(1); }} className="w-44" aria-label={f.label} />
        ))}
        <SelectIn value={active} options={[{ value: 'true', label: 'Active' }, { value: 'false', label: entity === 'machines' ? 'Retired' : 'Inactive' }, { value: 'all', label: 'All' }]} onChange={(e) => setActive(e.target.value || 'true')} className="ml-auto w-32" aria-label="Active filter" />
      </div>
      <div className="p-4">
        <ErrorNote>{error}</ErrorNote>
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">
              <tr>
                <th className="px-3 py-2"><button type="button" onClick={() => setSort({ key: def.codeField, dir: sort.key === def.codeField && sort.dir === 'asc' ? 'desc' : 'asc' })}>Code</button></th>
                {cols.filter((c) => c.key !== def.codeField).map((c) => (
                  <th key={c.key} className={`px-3 py-2 ${c.kind === 'money' || c.kind === 'int' ? 'text-right' : ''}`}>
                    <button type="button" onClick={() => setSort({ key: c.key, dir: sort.key === c.key && sort.dir === 'asc' ? 'desc' : 'asc' })}>{c.label}{sort.key === c.key ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : ''}</button>
                  </th>
                ))}
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data && !items.length ? <tr><td colSpan={cols.length + 1}><Empty>Nothing here yet.</Empty></td></tr> : null}
              {items.map((r, i) => {
                const inactive = entity === 'machines' ? r.status === 'RETIRED' : r.isActive === false;
                return (
                  <tr key={r.id} onMouseEnter={() => setSel(i)} className={`border-t border-[var(--border)] ${i === sel ? 'bg-[var(--surface-muted)]' : ''} ${inactive ? 'opacity-60' : ''}`}>
                    <td className="whitespace-nowrap px-3 py-1.5"><Link href={`${base}/${r.id}`} className="font-medium text-[var(--navy)] hover:underline">{String(r[def.codeField] ?? '')}</Link></td>
                    {cols.filter((c) => c.key !== def.codeField).map((c) => (
                      <td key={c.key} className={`max-w-[18rem] truncate px-3 py-1.5 ${c.kind === 'money' || c.kind === 'int' ? 'text-right tabular-nums' : ''}`}>{cellValue(c, r)}</td>
                    ))}
                    <td className="whitespace-nowrap px-3 py-1.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Btn size="xs" kind="ghost" onClick={() => router.push(`${base}/${r.id}`)} title="Open / Edit">
                          <Eye className="h-3.5 w-3.5" />
                        </Btn>
                        {entity === 'machines' ? (
                          <Btn size="xs" kind="ghost" onClick={() => router.push(`/machines/${r.id}`)} title="Machine 360 record">
                            <QrCode className="h-3.5 w-3.5" />
                          </Btn>
                        ) : null}
                        {canEdit ? (
                          <Btn
                            size="xs"
                            kind="ghost"
                            disabled={busyId === r.id}
                            onClick={() => void toggleActive(r)}
                            title={inactive ? 'Activate' : entity === 'machines' ? 'Retire' : 'Deactivate'}
                            className={inactive ? 'text-emerald-700 hover:bg-emerald-50' : 'text-red-600 hover:bg-red-50'}
                          >
                            {inactive ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                          </Btn>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {data && data.meta.pageCount > 1 ? (
          <div className="mt-3 flex items-center justify-end gap-2 text-xs text-[var(--ink-muted)]">
            <Btn size="xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn><span>Page {page} of {data.meta.pageCount}</span><Btn size="xs" disabled={page >= data.meta.pageCount} onClick={() => setPage(page + 1)}>Next</Btn>
          </div>
        ) : null}
      </div>
      {importing ? <ImportModal entity={entity} onClose={() => { setImporting(false); void load(); }} /> : null}
    </div>
  );
}

type ImportResult = { total: number; created: number; failed: number; results: { row: number; ok: boolean; errors?: Record<string, string>; message?: string; code?: string }[] };

function ImportModal({ entity, onClose }: { entity: string; onClose: () => void }) {
  const def = MASTERS[entity]!;
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<ImportResult | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (dryRun: boolean) => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await apiUpload<ImportResult>(`/masters/${entity}/import?dryRun=${dryRun}`, fd);
      setRes(r); setChecked(dryRun);
      if (!dryRun) toast.ok(`${r.created} ${def.plural.toLowerCase()} imported`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal title={`Import ${def.plural}`} onClose={onClose} wide footer={<>
      <Btn onClick={onClose}>Close</Btn>
      <Btn disabled={!file || busy} onClick={() => run(true)}>Check file</Btn>
      <Btn kind="primary" disabled={!file || busy || !checked || !res || res.failed === res.total} onClick={() => run(false)}>Import valid rows</Btn>
    </>}>
      <ol className="mb-3 list-decimal space-y-1 pl-4 text-sm text-[var(--ink-muted)]">
        <li><button type="button" className="text-[var(--navy)] underline" onClick={() => apiDownload(`/masters/${entity}/template.xlsx`)}><FileSpreadsheet className="mr-1 inline h-3.5 w-3.5" />Download the template</button> and fill one row per {def.label.toLowerCase()}.</li>
        <li>Choose the file and press <b>Check file</b>. Nothing is saved yet.</li>
        <li>Fix rows with errors or import only the valid ones.</li>
      </ol>
      <input ref={fileRef} type="file" accept=".xlsx" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setRes(null); setChecked(false); }} className="text-sm" />
      {res ? (
        <div className="mt-3">
          <p className="mb-1 text-sm">{res.total} rows · <span className="text-emerald-700">{res.total - res.failed} ok</span> · <span className="text-red-700">{res.failed} with errors</span>{res.created ? ` · ${res.created} created` : ''}</p>
          <ul className="max-h-60 overflow-y-auto rounded border border-[var(--border)] text-xs">
            {res.results.filter((r) => !r.ok || r.message || r.code).map((r) => (
              <li key={r.row} className={`border-b border-[var(--border)] px-2 py-1 ${r.ok ? '' : 'text-red-700'}`}>Row {r.row}: {r.code ? `created ${r.code}` : ''} {r.message ?? ''} {r.errors ? Object.values(r.errors).join('; ') : ''}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </Modal>
  );
}
