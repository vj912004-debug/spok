'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Empty, ErrorNote, PageHeader, Panel } from '@/components/erp/kit';

type RecordRow = { id: string; moduleCode: string; moduleSlug: string; title?: string | null; status?: string | null; data?: unknown; createdAt: string };
type Result = { groups: { moduleCode: string; moduleSlug: string; count: number }[]; records: RecordRow[] };

export default function CatalogPage() {
  const [slug, setSlug] = useState('');
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api<Result>(`/catalog/records${slug ? `?slug=${encodeURIComponent(slug)}` : ''}`).then((r) => { setData(r); setError(''); }).catch((e) => setError((e as Error).message));
  }, [slug]);
  return (
    <>
      <PageHeader title="Module catalogue records" sub="Records saved by earlier module screens. They remain available for reference." />
      <div className="grid gap-3 p-4 lg:grid-cols-[18rem_1fr]">
        <Panel title={`Modules${data ? ` · ${data.groups.length}` : ''}`}>
          <button type="button" onClick={() => setSlug('')} className={`block w-full rounded px-2 py-1 text-left text-xs ${!slug ? 'bg-[var(--surface-muted)] font-medium' : 'hover:bg-[var(--surface-muted)]'}`}>All modules</button>
          {data?.groups.map((g) => (
            <button key={`${g.moduleCode}:${g.moduleSlug}`} type="button" onClick={() => setSlug(g.moduleSlug)} className={`flex w-full justify-between rounded px-2 py-1 text-left text-xs ${slug === g.moduleSlug ? 'bg-[var(--surface-muted)] font-medium' : 'hover:bg-[var(--surface-muted)]'}`}>
              <span className="truncate">{g.moduleCode} · {g.moduleSlug}</span><span className="text-[var(--ink-muted)]">{g.count}</span>
            </button>
          ))}
        </Panel>
        <Panel title="Records">
          <ErrorNote>{error}</ErrorNote>
          {!data ? <Empty>Loading…</Empty> : !data.records.length ? <Empty>No catalogue records.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Module</th><th>Title</th><th>Status</th><th>Created</th><th>Details</th></tr></thead>
                <tbody>
                  {data.records.map((r) => (
                    <tr key={r.id} className="border-b border-[var(--border)] align-top">
                      <td className="py-1.5">{r.moduleCode}</td>
                      <td>{r.title ?? ''}</td>
                      <td>{r.status ?? ''}</td>
                      <td>{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                      <td><details><summary className="cursor-pointer text-xs text-[var(--navy)]">View</summary><pre className="mt-1 max-w-xl overflow-auto whitespace-pre-wrap rounded bg-[var(--surface-muted)] p-2 text-[11px]">{JSON.stringify(r.data ?? r, null, 2)}</pre></details></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
