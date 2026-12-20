'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, ErrorNote, PageHeader, TextIn } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Row = { id: string; docType: string; prefix: string; pattern: string; padding: number; lastValue: number; fy: { code: string } };
type Data = { fy: string | null; rows: Row[]; previews: { docType: string; label: string; next: string | null }[] };

export default function Series() {
  const { ctx, can } = useCompany();
  const [d, setD] = useState<Data | null>(null);
  const [edit, setEdit] = useState<Record<string, Partial<Row>>>({});
  const [error, setError] = useState('');
  const load = useCallback(() => { api<Data>('/settings/series').then(setD).catch((e) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const save = async (r: Row) => {
    const e = edit[r.id] ?? {};
    try {
      await api(`/settings/series/${r.id}`, { method: 'PUT', body: JSON.stringify({ ...e, padding: e.padding !== undefined ? Number(e.padding) : undefined, lastValue: e.lastValue !== undefined ? Number(e.lastValue) : undefined }) });
      toast.ok('Saved'); setEdit({ ...edit, [r.id]: {} }); load();
    } catch (err) { toast.error((err as Error).message); }
  };
  return (
    <div>
      <PageHeader title="Number series" sub={`${ctx?.company.code} · FY ${d?.fy ?? ''} · pattern tokens {CO} {PREFIX} {FY} {SEQ}`} />
      <div className="p-4">
        <ErrorNote>{error}</ErrorNote>
        <p className="mb-2 text-xs text-[var(--ink-muted)]">A series is created the first time a document type is saved in a year. The counter can only move forward.</p>
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Document</th><th className="px-3 py-2">Next number</th><th className="px-3 py-2">Prefix</th><th className="px-3 py-2">Pattern</th><th className="px-3 py-2">Digits</th><th className="px-3 py-2">Last used</th><th /></tr></thead>
            <tbody>
              {d?.previews.map((p) => {
                const r = d.rows.find((x) => x.docType === p.docType && x.fy.code === d.fy);
                const e = r ? edit[r.id] ?? {} : {};
                return (
                  <tr key={p.docType} className="border-t border-[var(--border)]">
                    <td className="px-3 py-1">{p.label}</td>
                    <td className="px-3 py-1 font-mono text-xs">{p.next}</td>
                    {r ? <>
                      <td className="px-3 py-1"><TextIn className="h-7 w-20 font-mono text-xs" disabled={!can('settings:edit')} value={e.prefix ?? r.prefix} onChange={(ev) => setEdit({ ...edit, [r.id]: { ...e, prefix: ev.target.value.toUpperCase() } })} /></td>
                      <td className="px-3 py-1"><TextIn className="h-7 w-52 font-mono text-xs" disabled={!can('settings:edit')} value={e.pattern ?? r.pattern} onChange={(ev) => setEdit({ ...edit, [r.id]: { ...e, pattern: ev.target.value } })} /></td>
                      <td className="px-3 py-1"><TextIn className="h-7 w-14 text-xs" disabled={!can('settings:edit')} value={String(e.padding ?? r.padding)} onChange={(ev) => setEdit({ ...edit, [r.id]: { ...e, padding: Number(ev.target.value) || 4 } })} /></td>
                      <td className="px-3 py-1"><TextIn className="h-7 w-20 text-xs" disabled={!can('settings:edit')} value={String(e.lastValue ?? r.lastValue)} onChange={(ev) => setEdit({ ...edit, [r.id]: { ...e, lastValue: Number(ev.target.value) || 0 } })} /></td>
                      <td className="px-3 py-1">{Object.keys(e).length ? <Btn size="xs" kind="primary" onClick={() => save(r)}>Save</Btn> : null}</td>
                    </> : <td colSpan={5} className="px-3 py-1 text-xs text-[var(--ink-faint)]">Not used yet this year</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
