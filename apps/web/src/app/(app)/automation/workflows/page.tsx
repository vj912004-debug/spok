'use client';

import { useCallback, useEffect, useState } from 'react';
import { Play, Plus, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextIn, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Rule = {
  id: string;
  name: string;
  description: string | null;
  module: string;
  triggerType: string;
  enabled: boolean;
  requiresApproval: boolean;
  executions: { id: string; status: string; message: string | null; createdAt: string }[];
};

export default function WorkflowAutomationPage() {
  const [rules, setRules] = useState<Rule[] | null>(null);
  const [name, setName] = useState('');
  const [module, setModule] = useState('automation');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<Rule[]>('/automation/workflows').then(setRules).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    if (!name.trim()) return;
    setBusy('new');
    try {
      await api('/automation/workflows', { method: 'POST', body: JSON.stringify({ name, module, requiresApproval: true, enabled: true }) });
      toast.ok('Workflow rule created');
      setName('');
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const toggle = async (r: Rule) => {
    await api(`/automation/workflows/${r.id}/toggle`, { method: 'POST', body: JSON.stringify({ enabled: !r.enabled }) });
    toast.ok(`${!r.enabled ? 'Enabled' : 'Disabled'} ${r.name}`);
    load();
  };

  const runNow = async (r: Rule) => {
    setBusy(r.id);
    try {
      const res = await api<{ execution: { status: string; message: string } }>(`/automation/workflows/${r.id}/run`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      toast.ok(res.execution.message);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <PageHeader
        title="Workflow Automation"
        sub="Background idempotent scheduler + optional n8n/Make webhook orchestration for daily digests, follow-ups, escalations & ERP syncs."
        actions={<Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>
        <Panel title="Add Automation Workflow">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[16rem] flex-1"><Field label="Workflow Name"><TextIn value={name} onChange={(e) => setName(e.target.value)} placeholder="Daily 9 AM Pending Email & Payment Digest" /></Field></div>
            <div className="w-40"><Field label="Module"><SelectIn value={module} onChange={(e) => setModule(e.target.value)} options={['automation', 'gmail', 'whatsapp', 'finance', 'tally', 'shanti', 'tasks'].map((m) => ({ value: m, label: m }))} /></Field></div>
            <Btn size="sm" kind="primary" disabled={busy === 'new' || !name.trim()} onClick={() => void create()}><Plus className="h-3.5 w-3.5" />Add Rule</Btn>
          </div>
        </Panel>

        {!rules ? <Empty>Loading workflows…</Empty> : !rules.length ? <Empty>No custom automation rules added yet. Built-in background jobs (calendar reminders, overdue task escalation, 9 AM pending digest) run automatically.</Empty> : (
          <div className="space-y-3">
            {rules.map((r) => (
              <Panel
                key={r.id}
                title={r.name}
                actions={<div className="flex gap-1.5">
                  <Btn size="xs" kind="secondary" disabled={!!busy} onClick={() => void runNow(r)}><Play className="h-3 w-3" />Run Now</Btn>
                  <Btn size="xs" kind="ghost" onClick={() => void toggle(r)}>{r.enabled ? 'Disable' : 'Enable'}</Btn>
                </div>}
              >
                <div className="text-xs text-[var(--ink-muted)]">Module: {r.module} · Trigger: {r.triggerType} · Status: <b>{r.enabled ? 'Enabled' : 'Disabled'}</b></div>
                {r.executions.length ? (
                  <ul className="mt-2 space-y-0.5 text-[11px] text-[var(--ink-muted)]">
                    {r.executions.map((e) => <li key={e.id}>{dmy(e.createdAt)} · <b>{e.status}</b> · {e.message}</li>)}
                  </ul>
                ) : null}
              </Panel>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
