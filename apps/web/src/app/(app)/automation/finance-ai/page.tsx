'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, TextIn, inr } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type WeeklyOutstanding = {
  totalOutstanding: number;
  customerCount: number;
  customers: { name: string; email: string | null; phone: string | null; count: number; totalDue: number; oldestDue: string | null; invoices: string[] }[];
};

export default function AiFinancialAssistantPage() {
  const [weekly, setWeekly] = useState<WeeklyOutstanding | null>(null);
  const [question, setQuestion] = useState('Summarize overdue customer payments and top follow-ups.');
  const [explanation, setExplanation] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<WeeklyOutstanding>('/automation/finance-ai/weekly-outstanding').then(setWeekly).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const ask = async () => {
    if (!question.trim()) return;
    setBusy('ask');
    try {
      const r = await api<{ explanation: string }>('/automation/finance-ai/explain', { method: 'POST', body: JSON.stringify({ question }) });
      setExplanation(r.explanation);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const queueWeeklyReminders = async () => {
    setBusy('queue');
    try {
      const r = await api<{ remindersQueuedForApproval: number }>('/automation/finance-ai/weekly-outstanding?queue=true');
      toast.ok(`Queued ${r.remindersQueuedForApproval} payment reminder draft(s) in AI Approval Center`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Financial Assistant"
        sub="Deterministic ERP + Tally financial analysis, weekly Monday outstanding report & approval-gated payment reminders."
        actions={<>
          <Btn size="sm" kind="primary" disabled={busy === 'queue'} onClick={() => void queueWeeklyReminders()}><Send className="h-3.5 w-3.5" />Queue Payment Reminders</Btn>
          <Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>

        <Panel title="Ask Claude About Verified Financials (Read-Only Analysis)">
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1"><Field label="Financial Question"><TextIn value={question} onChange={(e) => setQuestion(e.target.value)} /></Field></div>
            <Btn size="sm" kind="primary" disabled={busy === 'ask'} onClick={() => void ask()}><Sparkles className="h-3.5 w-3.5" />{busy === 'ask' ? 'Analyzing…' : 'Analyze'}</Btn>
          </div>
          {explanation ? <div className="mt-3 whitespace-pre-wrap rounded border border-[var(--border)] bg-[var(--surface)] p-3 text-xs leading-relaxed">{explanation}</div> : null}
        </Panel>

        <Panel title={weekly ? `Weekly Outstanding Summary — ${inr(weekly.totalOutstanding)} across ${weekly.customerCount} customer(s)` : 'Weekly Outstanding Summary'}>
          {!weekly ? <Empty>Loading outstanding receivables…</Empty> : !weekly.customers.length ? <Empty>No overdue customer receivables.</Empty> : (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1.5">Customer</th><th>Invoices</th><th>Oldest Due</th><th className="text-right">Outstanding</th></tr></thead>
              <tbody>
                {weekly.customers.map((c) => (
                  <tr key={c.name} className="border-b border-[var(--border)]">
                    <td className="py-1.5 font-medium">{c.name}</td>
                    <td>{c.invoices.slice(0, 4).join(', ')}{c.count > 4 ? ` (+${c.count - 4})` : ''}</td>
                    <td>{c.oldestDue || '—'}</td>
                    <td className="text-right font-semibold tabular-nums">{inr(c.totalDue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}
