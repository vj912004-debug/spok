'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, PageHeader, Panel, dmy } from '@/components/erp/kit';

type LogsData = {
  aiLogs: { id: string; action: string; provider: string | null; model: string | null; success: boolean; error: string | null; inputTokens: number | null; outputTokens: number | null; createdAt: string }[];
  auditLogs: { id: string; module: string; action: string; entityType: string; entityId: string; createdAt: string }[];
  syncRuns: { id: string; system: string; mode: string; status: string; recordCount: number; error: string | null; startedAt: string }[];
};

export default function AutomationLogsPage() {
  const [data, setData] = useState<LogsData | null>(null);
  const [tab, setTab] = useState<'ai' | 'audit' | 'sync'>('ai');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<LogsData>('/automation/logs').then(setData).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <PageHeader
        title="AI Activity & Audit Logs"
        sub="Every AI request, token count, approval decision, workflow execution, and external bridge synchronization is recorded."
        actions={<Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>}
      />
      <div className="space-y-3 p-4">
        <div className="flex gap-1.5">
          {([['ai', 'AI Token & Tool Logs'], ['audit', 'Automation Audit Trail'], ['sync', 'External Sync Runs']] as const).map(([k, lbl]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`rounded px-3 py-1.5 text-xs font-medium ${tab === k ? 'bg-[var(--navy)] text-white' : 'border border-[var(--border)] bg-white text-[var(--ink-muted)]'}`}>{lbl}</button>
          ))}
        </div>
        <ErrorNote>{error}</ErrorNote>
        {!data ? <Empty>Loading logs…</Empty> : tab === 'ai' ? (
          <Panel title={`AI Requests (${data.aiLogs.length})`}>
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1.5">Date</th><th>Action</th><th>Provider / Model</th><th>Tokens (In / Out)</th><th>Status</th></tr></thead>
              <tbody>
                {data.aiLogs.map((l) => (
                  <tr key={l.id} className="border-b border-[var(--border)]">
                    <td className="py-1.5">{dmy(l.createdAt)}</td>
                    <td className="font-medium">{l.action}</td>
                    <td>{[l.provider, l.model].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="tabular-nums">{l.inputTokens ?? 0} / {l.outputTokens ?? 0}</td>
                    <td className={l.success ? 'text-emerald-700' : 'text-red-700'}>{l.success ? 'OK' : l.error}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        ) : tab === 'audit' ? (
          <Panel title={`Automation Audit (${data.auditLogs.length})`}>
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1.5">Date</th><th>Module</th><th>Action</th><th>Entity</th></tr></thead>
              <tbody>
                {data.auditLogs.map((a) => (
                  <tr key={a.id} className="border-b border-[var(--border)]">
                    <td className="py-1.5">{dmy(a.createdAt)}</td>
                    <td>{a.module}</td>
                    <td className="font-medium">{a.action}</td>
                    <td>{a.entityType} · {a.entityId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        ) : (
          <Panel title={`Sync Runs (${data.syncRuns.length})`}>
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1.5">Started</th><th>System</th><th>Mode</th><th>Records</th><th>Status</th></tr></thead>
              <tbody>
                {data.syncRuns.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--border)]">
                    <td className="py-1.5">{dmy(s.startedAt)}</td>
                    <td className="font-medium">{s.system}</td>
                    <td>{s.mode}</td>
                    <td className="tabular-nums">{s.recordCount}</td>
                    <td className={s.status === 'SUCCESS' ? 'text-emerald-700' : 'text-red-700'}>{s.status}{s.error ? ` — ${s.error}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </div>
    </div>
  );
}
