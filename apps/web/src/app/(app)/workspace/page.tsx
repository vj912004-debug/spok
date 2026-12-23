'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Empty, PageHeader, Panel, StatusBadge, dmy } from '@/components/erp/kit';
import { readQueue } from '@/lib/offline-queue';

type Task = { id: string; title: string; status: string; dueAt: string | null; overdue: boolean; priority: string };
type Approval = { id: string; docType?: string; docNo?: string; title?: string; href?: string };
type Draft = { id: string; module: string; formKey: string; updatedAt: string };

export default function WorkspacePage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [approvals, setApprovals] = useState<unknown[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [offline, setOffline] = useState(0);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    api<{ items: Task[] }>('/tasks').then((r) => setTasks(r.items.filter((t) => !['COMPLETED', 'CANCELLED'].includes(t.status)))).catch(() => undefined);
    api<unknown>('/approvals/inbox').then((r) => {
      const list = Array.isArray(r) ? r : ((r as { items?: unknown[] }).items ?? []);
      setApprovals(list);
    }).catch(() => undefined);
    api<Draft[]>('/workspace/drafts').then(setDrafts).catch(() => undefined);
    api<{ unread: number }>('/notifications/count').then((r) => setUnread(r.unread)).catch(() => undefined);
    setOffline(readQueue().filter((q) => q.status !== 'SYNCED').length);
  }, []);
  const overdue = tasks.filter((t) => t.overdue).length;
  return (
    <>
      <PageHeader title="My Workspace" sub={`Work waiting for ${[user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'you'}`} />
      <div className="space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Open tasks', value: tasks.length, href: '/tasks', note: overdue ? `${overdue} overdue` : 'None overdue' },
            { label: 'Pending approvals', value: approvals.length, href: '/approvals', note: 'Documents waiting for your decision' },
            { label: 'Unread notifications', value: unread, href: '/notifications', note: 'Open the inbox' },
            { label: 'Offline drafts waiting', value: offline, href: '/sync', note: 'Stored on this device' },
          ].map((c) => (
            <Link key={c.label} href={c.href} className="rounded-md border border-[var(--border)] bg-white p-3 hover:border-teal-500">
              <div className="text-xs text-[var(--ink-muted)]">{c.label}</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--ink)]">{c.value}</div>
              <div className="text-[11px] text-[var(--ink-faint)]">{c.note}</div>
            </Link>
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel title="Open tasks" actions={<Link href="/tasks" className="text-xs text-[var(--navy)] hover:underline">All tasks</Link>}>
            {tasks.length ? (
              <ul className="divide-y divide-[var(--border)] text-sm">
                {tasks.slice(0, 8).map((t) => (
                  <li key={t.id} className="flex items-center gap-2 py-1.5">
                    <span className="flex-1">{t.title}</span>
                    {t.dueAt ? <span className={t.overdue ? 'text-xs text-red-700' : 'text-xs text-[var(--ink-muted)]'}>{dmy(t.dueAt)}</span> : null}
                    <span className="text-xs text-[var(--ink-muted)]">{t.status === 'IN_PROGRESS' ? 'In progress' : 'Pending'}</span>
                  </li>
                ))}
              </ul>
            ) : <Empty>No open tasks.</Empty>}
          </Panel>
          <Panel title="Saved server drafts" actions={<Link href="/workspace/drafts" className="text-xs text-[var(--navy)] hover:underline">View</Link>}>
            {drafts.length ? (
              <ul className="divide-y divide-[var(--border)] text-sm">
                {drafts.slice(0, 8).map((d) => <li key={d.id} className="flex justify-between py-1.5"><span>{d.module} · {d.formKey}</span><span className="text-xs text-[var(--ink-muted)]">{new Date(d.updatedAt).toLocaleString('en-IN')}</span></li>)}
              </ul>
            ) : <Empty>No server drafts saved.</Empty>}
          </Panel>
        </div>
        <Panel title="Quick actions">
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              ['New enquiry', '/crm/enquiries/new'], ['New quotation', '/sales/quotations/new'], ['New service ticket', '/service/tickets/new'],
              ['New rental quotation', '/rental/quotations/new'], ['New task', '/tasks?new=1'], ['Company knowledge', '/knowledge'],
            ].map(([label, href]) => <Link key={href} href={href!} className="rounded border border-[var(--border)] bg-white px-3 py-1.5 hover:bg-[var(--surface-muted)]">{label}</Link>)}
          </div>
        </Panel>
      </div>
    </>
  );
}

export type { Approval };
