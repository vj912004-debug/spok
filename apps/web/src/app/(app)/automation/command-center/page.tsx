'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Bot, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, PageHeader, Panel, dmy, inr } from '@/components/erp/kit';

type CmdData = {
  company: { code: string; name: string };
  widgets: {
    pendingEmails: number;
    urgentEmails: number;
    pendingReplies24h: number;
    todaysMeetingsCount: number;
    todaysTasksCount: number;
    overdueTasks: number;
    pendingPOs: number;
    pendingSOs: number;
    pendingDispatches: number;
    outstandingReceivableCount: number;
    upcomingFollowUps: number;
    whatsappNotifications24h: number;
    pendingApprovals: number;
    erpApprovals: number;
    aiApprovals: number;
  };
  todaysMeetings: { id: string; title: string; startAt: string }[];
  todaysTasks: { id: string; title: string; priority: string; status: string; dueAt: string | null; assignee?: { firstName: string; lastName: string } }[];
  outstandingCustomers: { id: string; docNo: string; partyName: string | null; dueDate: string | null; balanceDue: string; href: string }[];
  alerts: { key: string; title: string; detail: string; href: string; level: string }[];
  aiUsage: { requests30d: number; inputTokens: number; outputTokens: number; estimatedCostUsd: number };
  integrations: { key: string; name: string; connected: boolean; enabled: boolean; detail: string }[];
  recentAutomations: { id: string; status: string; message: string | null; createdAt: string; rule?: { name: string } }[];
  dailySummary: string;
};

export default function AiCommandCenterPage() {
  const [data, setData] = useState<CmdData | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<CmdData>('/automation/command-center').then(setData).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const w = data?.widgets;
  const kpi = (label: string, val: number | string, href: string, tone = '') => (
    <Link href={href} className="block rounded-md border border-[var(--border)] bg-white p-3 transition hover:border-[var(--navy)]">
      <div className="text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">{label}</div>
      <div className={`mt-1 text-xl font-semibold tabular-nums ${tone}`}>{val}</div>
    </Link>
  );

  return (
    <div>
      <PageHeader
        title={<span className="flex items-center gap-2"><Bot className="h-5 w-5 text-[var(--navy)]" />AI Command Center</span>}
        sub={data ? `${data.company.name} · ${data.dailySummary}` : 'Live ERP operational & automation intelligence'}
        actions={<Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" />Refresh</Btn>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>
        {!data ? <Empty>Loading command center…</Empty> : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {kpi('Pending Emails', w!.pendingEmails, '/automation/gmail')}
              {kpi('Urgent / 24h Reply Due', `${w!.urgentEmails} / ${w!.pendingReplies24h}`, '/automation/gmail?pendingReply=true', w!.urgentEmails ? 'text-red-700' : '')}
              {kpi("Today's Meetings", w!.todaysMeetingsCount, '/automation/calendar')}
              {kpi('Active / Overdue Tasks', `${w!.todaysTasksCount} / ${w!.overdueTasks}`, '/automation/tasks', w!.overdueTasks ? 'text-amber-700' : '')}
              {kpi('Pending PO / SO', `${w!.pendingPOs} / ${w!.pendingSOs}`, '/purchase/purchase-orders')}
              {kpi('Pending Dispatches', w!.pendingDispatches, '/dispatch/challans')}
              {kpi('Overdue Invoices', w!.outstandingReceivableCount, '/billing/invoices', w!.outstandingReceivableCount ? 'text-amber-700' : '')}
              {kpi('Open Follow-ups', w!.upcomingFollowUps, '/crm/follow-ups')}
              {kpi('WhatsApp (24h)', w!.whatsappNotifications24h, '/automation/whatsapp')}
              {kpi('Approvals (ERP / AI)', `${w!.erpApprovals} / ${w!.aiApprovals}`, '/automation/approvals', w!.pendingApprovals ? 'text-amber-700' : '')}
              {kpi('AI Calls (30d)', data.aiUsage.requests30d, '/automation/logs')}
              {kpi('Est. AI Cost (30d)', `$${data.aiUsage.estimatedCostUsd}`, '/automation/logs')}
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Panel title="AI-Recommended Actions" actions={<Link href="/assistant" className="text-xs text-[var(--navy)] hover:underline">Ask Claude →</Link>}>
                {!data.alerts.length ? <Empty>No urgent recommendations.</Empty> : (
                  <ul className="divide-y divide-[var(--border)] text-xs">
                    {data.alerts.map((a) => (
                      <li key={a.key} className="py-2">
                        <Link href={a.href} className="font-medium text-[var(--navy)] hover:underline">{a.title}</Link>
                        <div className="text-[var(--ink-muted)]">{a.detail}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <Panel title="Today's Employee Tasks" actions={<Link href="/automation/tasks" className="text-xs text-[var(--navy)] hover:underline">Manage →</Link>}>
                {!data.todaysTasks.length ? <Empty>No open tasks.</Empty> : (
                  <ul className="divide-y divide-[var(--border)] text-xs">
                    {data.todaysTasks.slice(0, 7).map((t) => (
                      <li key={t.id} className="py-1.5">
                        <Link href="/automation/tasks" className="font-medium hover:underline">{t.title}</Link>
                        <div className="text-[var(--ink-muted)]">{t.assignee ? `${t.assignee.firstName} ${t.assignee.lastName}` : ''} · {t.priority}{t.dueAt ? ` · Due ${dmy(t.dueAt)}` : ''}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <Panel title="Integration Connection Status" actions={<Link href="/automation/settings" className="text-xs text-[var(--navy)] hover:underline">Configure →</Link>}>
                <ul className="divide-y divide-[var(--border)] text-xs">
                  {data.integrations.map((i) => (
                    <li key={i.key} className="flex items-center justify-between gap-2 py-1.5">
                      <span className="truncate font-medium">{i.name}</span>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${i.connected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {i.connected ? 'Connected' : 'Pending'}
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Outstanding Customer Invoices" actions={<Link href="/automation/finance-ai" className="text-xs text-[var(--navy)] hover:underline">AI Financial Analysis →</Link>}>
                {!data.outstandingCustomers.length ? <Empty>No overdue invoices.</Empty> : (
                  <table className="w-full text-xs">
                    <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1">Invoice</th><th>Customer</th><th>Due</th><th className="text-right">Balance</th></tr></thead>
                    <tbody>
                      {data.outstandingCustomers.map((o) => (
                        <tr key={o.id} className="border-b border-[var(--border)]">
                          <td className="py-1.5"><Link href={o.href} className="font-medium text-[var(--navy)] hover:underline">{o.docNo}</Link></td>
                          <td className="truncate">{o.partyName}</td>
                          <td>{o.dueDate ? dmy(o.dueDate) : '—'}</td>
                          <td className="text-right tabular-nums">{inr(o.balanceDue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Panel>

              <Panel title="Recent Workflow Executions" actions={<Link href="/automation/workflows" className="text-xs text-[var(--navy)] hover:underline">All Workflows →</Link>}>
                {!data.recentAutomations.length ? <Empty>No workflow runs recorded yet.</Empty> : (
                  <ul className="divide-y divide-[var(--border)] text-xs">
                    {data.recentAutomations.map((r) => (
                      <li key={r.id} className="flex items-center justify-between gap-2 py-1.5">
                        <div>
                          <div className="font-medium">{r.rule?.name ?? 'Workflow'}</div>
                          <div className="text-[var(--ink-muted)]">{r.message}</div>
                        </div>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${r.status === 'SUCCESS' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{r.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
