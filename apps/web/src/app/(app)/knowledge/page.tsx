'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Empty, ErrorNote, PageHeader, Panel, TextIn } from '@/components/erp/kit';

type Result = {
  articles: { id: string; title: string; module: string | null; body: string; source: string; updatedAt: string }[];
  files: { id: string; title: string | null; originalName: string; category: string; module: string | null; version: number; updatedAt: string }[];
};

export default function KnowledgePage() {
  const [q, setQ] = useState('');
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const t = setTimeout(() => {
      api<Result>(`/knowledge?q=${encodeURIComponent(q)}`).then((r) => { setData(r); setError(''); }).catch((e) => setError((e as Error).message));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <>
      <PageHeader title="Company knowledge" sub="Active help articles and approved knowledge documents that your role is allowed to read. Each result names its source." />
      <div className="space-y-3 p-4">
        <TextIn aria-label="Search knowledge" placeholder="Search SOPs, policies, manuals and product knowledge" value={q} onChange={(e) => setQ(e.target.value)} />
        <ErrorNote>{error}</ErrorNote>
        <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
          <Panel title={`Articles${data ? ` · ${data.articles.length}` : ''}`}>
            {!data ? <Empty>Loading…</Empty> : !data.articles.length ? <Empty>No matching articles.</Empty> : (
              <div className="space-y-3">
                {data.articles.map((a) => (
                  <article key={a.id} className="border-b border-[var(--border)] pb-3 last:border-0">
                    <h3 className="text-sm font-semibold">{a.title}</h3>
                    <div className="text-[11px] text-[var(--ink-faint)]">Source: {a.source}{a.module ? ` · ${a.module}` : ''}</div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--ink)]">{a.body}</p>
                  </article>
                ))}
              </div>
            )}
          </Panel>
          <div className="space-y-3">
            <Panel title="Knowledge documents">
              {!data?.files.length ? <Empty>No knowledge documents are available to you.</Empty> : (
                <ul className="space-y-2 text-sm">
                  {data.files.map((f) => <li key={f.id}><div className="font-medium">{f.title || f.originalName}</div><div className="text-[11px] text-[var(--ink-muted)]">{f.category} · version {f.version}{f.module ? ` · ${f.module}` : ''}</div></li>)}
                </ul>
              )}
            </Panel>
            <Panel title="Ask about ERP records">
              <p className="text-sm text-[var(--ink-muted)]">The AI assistant answers from records your permissions allow. It can prepare drafts, and a person confirms them before anything is saved.</p>
              <Link href="/assistant" className="mt-2 inline-block text-sm text-[var(--navy)] hover:underline">Open AI assistant</Link>
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}
