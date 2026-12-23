'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, StatusBadge, TextArea, TextIn, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Task = {
  id: string; title: string; description: string | null; status: string; priority: string; dueAt: string | null; href: string | null;
  overdue: boolean; assigneeId: string; createdById: string;
  assignee: { firstName: string; lastName: string; email: string };
  createdBy: { firstName: string; lastName: string };
};
type Person = { id: string; name: string; email: string };

const PRIORITY = ['LOW', 'NORMAL', 'HIGH', 'URGENT'].map((p) => ({ value: p, label: p[0] + p.slice(1).toLowerCase() }));

function TasksInner() {
  const params = useSearchParams();
  const { user } = useAuth();
  const [items, setItems] = useState<Task[] | null>(null);
  const [canSeeAll, setCanSeeAll] = useState(false);
  const [scope, setScope] = useState('mine');
  const [status, setStatus] = useState('');
  const [view, setView] = useState<'list' | 'board'>('list');
  const [people, setPeople] = useState<Person[]>([]);
  const [showForm, setShowForm] = useState(params.get('new') === '1');
  const [form, setForm] = useState({ title: '', description: '', assigneeId: '', priority: 'NORMAL', dueAt: '', href: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    const q = new URLSearchParams();
    if (scope === 'all') q.set('scope', 'all');
    if (status) q.set('status', status);
    api<{ items: Task[]; canSeeAll: boolean }>(`/tasks?${q}`).then((r) => { setItems(r.items); setCanSeeAll(r.canSeeAll); }).catch((e) => setError((e as Error).message));
  }, [scope, status]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api<Person[]>('/tasks/assignees').then(setPeople).catch(() => undefined); }, []);

  const create = async () => {
    setBusy(true); setError('');
    try {
      await api('/tasks', { method: 'POST', body: JSON.stringify({ ...form, dueAt: form.dueAt ? `${form.dueAt}T18:00:00+05:30` : undefined, assigneeId: form.assigneeId || undefined }) });
      toast.ok('Task created');
      setForm({ title: '', description: '', assigneeId: '', priority: 'NORMAL', dueAt: '', href: '' });
      setShowForm(false);
      load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const update = async (id: string, next: string) => {
    try {
      await api(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status: next, evidence: note[id] || undefined }) });
      toast.ok(next === 'COMPLETED' ? 'Task marked completed' : 'Task updated');
      setNote((n) => ({ ...n, [id]: '' }));
      load();
    } catch (e) { toast.error((e as Error).message); }
  };

  const columns = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
  const card = (t: Task) => (
    <div key={t.id} className={`rounded border bg-white p-2.5 text-xs ${t.overdue ? 'border-red-300' : 'border-[var(--border)]'}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-[var(--ink)]">{t.href ? <Link href={t.href} className="hover:underline">{t.title}</Link> : t.title}</div>
          <div className="mt-0.5 text-[var(--ink-muted)]">
            {t.assignee.firstName} {t.assignee.lastName} · {t.priority.toLowerCase()}
            {t.dueAt ? <> · due {dmy(t.dueAt)}{t.overdue ? <span className="ml-1 font-medium text-red-700">overdue</span> : null}</> : null}
          </div>
          {t.description ? <p className="mt-1 whitespace-pre-wrap text-[var(--ink-muted)]">{t.description}</p> : null}
        </div>
        <span className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium ${t.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : t.status === 'CANCELLED' ? 'bg-red-50 text-red-700' : t.status === 'IN_PROGRESS' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>{t.status.replace('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span>
      </div>
      {!['COMPLETED', 'CANCELLED'].includes(t.status) ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <input aria-label="Completion note" placeholder="Completion note" value={note[t.id] ?? ''} onChange={(e) => setNote({ ...note, [t.id]: e.target.value })} className="h-7 min-w-[10rem] flex-1 rounded border border-[var(--border)] bg-white px-2" />
          {t.status === 'PENDING' ? <Btn size="xs" onClick={() => void update(t.id, 'IN_PROGRESS')}>Start</Btn> : null}
          <Btn size="xs" kind="primary" onClick={() => void update(t.id, 'COMPLETED')}>Done</Btn>
          {t.createdById === user?.id || canSeeAll ? <Btn size="xs" kind="danger" onClick={() => void update(t.id, 'CANCELLED')}>Cancel</Btn> : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      <PageHeader
        title="Tasks"
        sub="Assignments stay inside the ERP. Completing a task does not post stock, dispatch or accounting entries."
        actions={<>
          <Link href="/automation/tasks"><Btn kind="secondary">Employee &amp; Worker Workboard →</Btn></Link>
          <Btn kind="primary" onClick={() => setShowForm((v) => !v)}>{showForm ? 'Close form' : 'New task'}</Btn>
        </>}
      />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {showForm ? (
          <Panel title="New task">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Task title" required span={2}><TextIn value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
              <Field label="Assigned employee">
                <SelectIn value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })} placeholder="Myself" options={(canSeeAll ? people : people.filter((p) => p.id === user?.id)).map((p) => ({ value: p.id, label: p.name }))} />
              </Field>
              <Field label="Priority"><SelectIn value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} options={PRIORITY} /></Field>
              <Field label="Deadline"><DateIn value={form.dueAt} onChange={(v) => setForm({ ...form, dueAt: v })} /></Field>
              <Field label="Related ERP link" help="Optional path inside the ERP, for example /sales/sales-orders"><TextIn value={form.href} onChange={(e) => setForm({ ...form, href: e.target.value })} /></Field>
              <Field label="Description" span={2}><TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            </div>
            <div className="mt-3"><Btn kind="primary" disabled={busy || !form.title.trim()} onClick={() => void create()}>Save task</Btn></div>
          </Panel>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {canSeeAll ? (
            <SelectIn aria-label="Scope" value={scope} onChange={(e) => setScope(e.target.value)} options={[{ value: 'mine', label: 'My tasks' }, { value: 'all', label: 'All employees' }]} className="!w-40" />
          ) : null}
          <SelectIn aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={columns.map((c) => ({ value: c, label: c.replace('_', ' ').toLowerCase() }))} className="!w-40" />
          <div className="ml-auto flex rounded border border-[var(--border)] bg-white">
            <button type="button" className={`px-3 py-1.5 ${view === 'list' ? 'bg-[var(--surface-muted)] font-medium' : ''}`} onClick={() => setView('list')}>List</button>
            <button type="button" className={`px-3 py-1.5 ${view === 'board' ? 'bg-[var(--surface-muted)] font-medium' : ''}`} onClick={() => setView('board')}>Board</button>
          </div>
        </div>
        {items === null ? <Empty>Loading tasks…</Empty> : !items.length ? <Empty>No tasks match this view.</Empty> : view === 'list' ? (
          <div className="space-y-2">{items.map(card)}</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {columns.map((c) => (
              <div key={c} className="rounded-md bg-[var(--surface-muted)] p-2">
                <div className="mb-2 text-xs font-semibold uppercase text-[var(--ink-muted)]">{c.replace('_', ' ')} · {items.filter((t) => t.status === c).length}</div>
                <div className="space-y-2">{items.filter((t) => t.status === c).map(card)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function TasksPage() {
  return <Suspense fallback={<Empty>Loading tasks…</Empty>}><TasksInner /></Suspense>;
}
