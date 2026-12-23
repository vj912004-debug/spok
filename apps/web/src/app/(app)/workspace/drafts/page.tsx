'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DOC_TYPES } from '@sumesh/domain';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, PageHeader, Panel } from '@/components/erp/kit';

type Draft = { id: string; module: string; formKey: string; entityId: string | null; updatedAt: string; payload?: { docType?: string; missing?: string } };

function continueHref(d: Draft) {
  if (!d.module.startsWith('offline-')) return null;
  const type = d.payload?.docType ?? d.module.slice(8);
  const def = DOC_TYPES[type];
  return def ? `${def.route}/new?serverDraft=${encodeURIComponent(d.id)}` : null;
}

export default function DraftsPage() {
  const [rows, setRows] = useState<Draft[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { api<Draft[]>('/workspace/drafts').then(setRows).catch((e) => setError((e as Error).message)); }, []);
  useEffect(() => { load(); }, [load]);
  const remove = async (d: Draft) => {
    try {
      await api(`/workspace/drafts?module=${encodeURIComponent(d.module)}&formKey=${encodeURIComponent(d.formKey)}`, { method: 'DELETE' });
      load();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <>
      <PageHeader title="Saved server drafts" sub="Unfinished form entries saved to your account. They are not submitted documents." />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        <Panel>
          {rows === null ? <Empty>Loading…</Empty> : !rows.length ? <Empty>No saved server drafts.</Empty> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Module</th><th>Form</th><th>Last saved</th><th>Saved content</th><th /></tr></thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--border)] align-top">
                    <td className="py-1.5">{d.module.startsWith('offline-') ? `Offline ${d.module.slice(8)}` : d.module}</td><td>{d.formKey}{d.payload?.missing ? <div className="text-xs text-amber-700">{d.payload.missing}</div> : null}</td><td>{new Date(d.updatedAt).toLocaleString('en-IN')}</td>
                    <td><details><summary className="cursor-pointer text-xs text-[var(--navy)]">View</summary><pre className="mt-1 max-w-xl overflow-auto whitespace-pre-wrap rounded bg-[var(--surface-muted)] p-2 text-[11px]">{JSON.stringify(d.payload ?? {}, null, 2)}</pre></details></td>
                    <td className="whitespace-nowrap text-right">
                      {continueHref(d) ? <Link href={continueHref(d)!} className="mr-2 text-xs font-medium text-[var(--navy)] underline">Complete</Link> : null}
                      <Btn size="xs" kind="danger" onClick={() => void remove(d)}>Discard</Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </>
  );
}
