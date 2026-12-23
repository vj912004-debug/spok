'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Empty, ErrorNote, PageHeader, Panel, TextIn } from '@/components/erp/kit';

type Entry = { id: string; module?: string | null; action: string; entityType?: string | null; entityId?: string | null; createdAt: string; actor?: { firstName?: string; lastName?: string; email?: string } | null; user?: { firstName?: string; lastName?: string; email?: string } | null };
type Result = Entry[] | { items?: Entry[]; data?: Entry[]; total?: number };

export default function AuditPage() {
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [module, setModule] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const t = setTimeout(() => {
      api<Result>(`/audit?pageSize=100${module ? `&module=${encodeURIComponent(module)}` : ''}`).then((r) => {
        setRows(Array.isArray(r) ? r : r.items ?? r.data ?? []);
        setError('');
      }).catch((e) => setError((e as Error).message));
    }, 250);
    return () => clearTimeout(t);
  }, [module]);
  return (
    <>
      <PageHeader title="Audit trail" sub="Recorded changes and actions. Entries are read-only." />
      <div className="space-y-3 p-4">
        <TextIn aria-label="Filter by module" placeholder="Filter by module, for example tasks" value={module} onChange={(e) => setModule(e.target.value)} className="max-w-sm" />
        <ErrorNote>{error}</ErrorNote>
        <Panel>
          {rows === null && !error ? <Empty>Loading…</Empty> : !rows?.length ? <Empty>No audit entries.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Time</th><th>User</th><th>Module</th><th>Action</th><th>Record</th></tr></thead>
                <tbody>{rows.map((r) => {
                  const who = r.actor ?? r.user;
                  return <tr key={r.id} className="border-b border-[var(--border)]"><td className="py-1.5 whitespace-nowrap">{new Date(r.createdAt).toLocaleString('en-IN')}</td><td>{who ? [who.firstName, who.lastName].filter(Boolean).join(' ') || who.email : ''}</td><td>{r.module}</td><td>{r.action}</td><td className="font-mono text-xs">{r.entityType} {r.entityId}</td></tr>;
                })}</tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
