'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Empty, ErrorNote, PageHeader, Panel } from '@/components/erp/kit';

type Row = { name: string; configured: boolean; detail: string };

export default function IntegrationsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<Row[]>('/integrations/status').then(setRows).catch((e) => setError((e as Error).message)); }, []);
  return (
    <>
      <PageHeader title="Integrations" sub="Connection status from server configuration. Credential values are never shown." />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        <Panel>
          {!rows && !error ? <Empty>Loading…</Empty> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Integration</th><th>Status</th><th>Details</th></tr></thead>
              <tbody>
                {(rows ?? []).map((r) => (
                  <tr key={r.name} className="border-b border-[var(--border)]">
                    <td className="py-2 font-medium">{r.name}</td>
                    <td><span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${r.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>{r.configured ? 'Configured' : 'Not connected'}</span></td>
                    <td className="text-[var(--ink-muted)]">{r.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <p className="text-xs text-[var(--ink-muted)]">Approved documents can be shared by email or WhatsApp from the document screen after a person confirms the send. Legacy data is imported from authorised files in <Link href="/settings/import" className="text-[var(--navy)] hover:underline">Data import</Link>.</p>
      </div>
    </>
  );
}
