'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Briefcase, HardHat, Plus, RefreshCw, UserCheck, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextArea, TextIn, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  department: string | null;
  priority: string;
  recurrence: string | null;
  status: string;
  delayReason: string | null;
  sourceType: string | null;
  sourceRef?: string | null;
  subtasks: { title: string; done: boolean }[] | null;
  dueAt: string | null;
  overdue: boolean;
  assignee: { firstName: string; lastName: string };
};

type WorkPerson = {
  key: string;
  employeeId: string | null;
  userId: string | null;
  name: string;
  code: string | null;
  designation: string | null;
  department: string | null;
  phone: string | null;
  workGroup: 'EMPLOYEE' | 'WORKER';
  hasLogin: boolean;
  attendanceToday: string;
  counts: { pending: number; inProgress: number; completed: number; overdue: number; erpJobs: number };
  tasks: Array<{ id: string; title: string; status: string; priority: string; dueAt: string | null; overdue: boolean; delayReason: string | null; department: string | null; sourceType: string | null }>;
  erpJobs: Array<{ id: string; docType: string; docNo: string; subject: string | null; partyName: string | null; status: string; href: string }>;
};

type WorkboardData = {
  date: string;
  canSeeAll: boolean;
  summary: {
    totalPeople: number;
    officeEmployees: number;
    workers: number;
    presentToday: number;
    openEmployeeTasks: number;
    openWorkerWork: number;
    overdueTasks: number;
  };
  people: WorkPerson[];
};

const ATT_STYLE: Record<string, string> = {
  PRESENT: 'bg-emerald-50 text-emerald-700',
  ON_DUTY: 'bg-blue-50 text-blue-700',
  HALF_DAY: 'bg-amber-50 text-amber-800',
  LEAVE: 'bg-purple-50 text-purple-700',
  ABSENT: 'bg-red-50 text-red-700',
  UNMARKED: 'bg-slate-100 text-slate-600',
};

export default function SmartTasksPage() {
  const [items, setItems] = useState<TaskRow[] | null>(null);
  const [workboard, setWorkboard] = useState<WorkboardData | null>(null);
  const [view, setView] = useState<'workboard' | 'kanban' | 'list' | 'calendar'>('workboard');
  const [groupFilter, setGroupFilter] = useState<'ALL' | 'EMPLOYEE' | 'WORKER' | 'OVERDUE'>('ALL');
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', department: 'Production', priority: 'NORMAL', recurrence: 'NONE', dueAt: '', personKey: '' });
  const [delayNote, setDelayNote] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    Promise.all([
      api<TaskRow[]>('/automation/tasks'),
      api<WorkboardData>('/automation/tasks/workboard'),
    ])
      .then(([t, wb]) => { setItems(t); setWorkboard(wb); })
      .catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    if (!form.title.trim()) return;
    const selectedPerson = workboard?.people.find((p) => p.key === form.personKey);
    try {
      await api('/automation/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          department: selectedPerson?.department || form.department,
          priority: form.priority,
          recurrence: form.recurrence,
          dueAt: form.dueAt ? `${form.dueAt}T18:00:00+05:30` : undefined,
          ...(selectedPerson?.userId
            ? { assigneeId: selectedPerson.userId }
            : selectedPerson?.employeeId
              ? { workerEmployeeId: selectedPerson.employeeId }
              : {}),
        }),
      });
      toast.ok(selectedPerson ? `Assigned work to ${selectedPerson.name}` : 'Task created');
      setForm({ title: '', description: '', department: 'Production', priority: 'NORMAL', recurrence: 'NONE', dueAt: '', personKey: '' });
      setShowNew(false);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const update = async (id: string, status: string) => {
    try {
      await api(`/automation/tasks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, delayReason: delayNote[id] || undefined }),
      });
      toast.ok('Task updated');
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const assignForPerson = (p: WorkPerson) => {
    setForm((f) => ({
      ...f,
      personKey: p.key,
      department: p.department || (p.workGroup === 'WORKER' ? 'Production' : 'Sales'),
    }));
    setShowNew(true);
  };

  const q = search.trim().toLowerCase();
  const visiblePeople = (workboard?.people ?? []).filter((p) => {
    if (groupFilter === 'EMPLOYEE' && p.workGroup !== 'EMPLOYEE') return false;
    if (groupFilter === 'WORKER' && p.workGroup !== 'WORKER') return false;
    if (groupFilter === 'OVERDUE' && p.counts.overdue === 0 && !p.tasks.some((t) => t.delayReason)) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.department ?? '').toLowerCase().includes(q) ||
      (p.designation ?? '').toLowerCase().includes(q) ||
      p.tasks.some((t) => t.title.toLowerCase().includes(q)) ||
      p.erpJobs.some((j) => j.docNo.toLowerCase().includes(q))
    );
  });

  const cols = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

  return (
    <div>
      <PageHeader
        title="Task Management — Employee & Worker Workboard"
        sub="Monitor daily work across both Office Employees and Factory / Field Workers (assigned tasks, job cards, service tickets & attendance)."
        actions={<>
          <Btn size="sm" kind="primary" onClick={() => setShowNew((v) => !v)}><Plus className="h-3.5 w-3.5" />{showNew ? 'Close' : 'Assign Work'}</Btn>
          <Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>

        {workboard ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-md border border-[var(--border)] bg-white p-3">
              <div className="flex items-center gap-1.5 text-[11px] uppercase text-[var(--ink-muted)]"><Users className="h-3.5 w-3.5" />Total Team</div>
              <div className="mt-1 text-xl font-semibold tabular-nums">{workboard.summary.totalPeople}</div>
              <div className="text-[11px] text-[var(--ink-muted)]">{workboard.summary.officeEmployees} staff · {workboard.summary.workers} workers</div>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-white p-3">
              <div className="flex items-center gap-1.5 text-[11px] uppercase text-[var(--ink-muted)]"><UserCheck className="h-3.5 w-3.5 text-emerald-700" />Present Today</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-emerald-700">{workboard.summary.presentToday}</div>
              <div className="text-[11px] text-[var(--ink-muted)]">{dmy(workboard.date)}</div>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-white p-3">
              <div className="flex items-center gap-1.5 text-[11px] uppercase text-[var(--ink-muted)]"><Briefcase className="h-3.5 w-3.5 text-blue-700" />Employee Tasks</div>
              <div className="mt-1 text-xl font-semibold tabular-nums">{workboard.summary.openEmployeeTasks}</div>
              <div className="text-[11px] text-[var(--ink-muted)]">Open office work</div>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-white p-3">
              <div className="flex items-center gap-1.5 text-[11px] uppercase text-[var(--ink-muted)]"><HardHat className="h-3.5 w-3.5 text-amber-700" />Worker Work &amp; Jobs</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-amber-800">{workboard.summary.openWorkerWork}</div>
              <div className="text-[11px] text-[var(--ink-muted)]">Floor / field tasks &amp; JC/ST</div>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-white p-3">
              <div className="text-[11px] uppercase text-[var(--ink-muted)]">Overdue</div>
              <div className={`mt-1 text-xl font-semibold tabular-nums ${workboard.summary.overdueTasks ? 'text-red-700' : ''}`}>{workboard.summary.overdueTasks}</div>
              <div className="text-[11px] text-[var(--ink-muted)]">Needs follow-up</div>
            </div>
            <Link href="/hr/attendance" className="block rounded-md border border-[var(--border)] bg-white p-3 hover:border-[var(--navy)]">
              <div className="text-[11px] uppercase text-[var(--ink-muted)]">Attendance Register</div>
              <div className="mt-1 text-sm font-medium text-[var(--navy)]">Mark / View Today →</div>
              <div className="text-[11px] text-[var(--ink-muted)]">All staff &amp; workers</div>
            </Link>
          </div>
        ) : null}

        {showNew ? (
          <Panel title="Assign Employee or Worker Work">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Work / Task Title" required span={2}><TextIn value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Assemble 5 KL filtration frame / Follow up payment" /></Field>
              <Field label="Assign To (Employee or Worker)">
                <SelectIn
                  value={form.personKey}
                  onChange={(e) => setForm({ ...form, personKey: e.target.value })}
                  placeholder="Myself"
                  options={(workboard?.people ?? []).map((p) => ({
                    value: p.key,
                    label: `${p.name} (${p.workGroup === 'WORKER' ? 'Worker' : 'Employee'}${p.department ? ` · ${p.department}` : ''})`,
                  }))}
                />
              </Field>
              <Field label="Department"><SelectIn value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} options={['Production', 'Service', 'Dispatch', 'Quality', 'Stores', 'Sales', 'Purchase', 'Accounts', 'HR'].map((d) => ({ value: d, label: d }))} /></Field>
              <Field label="Priority"><SelectIn value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} options={['LOW', 'NORMAL', 'HIGH', 'URGENT'].map((p) => ({ value: p, label: p }))} /></Field>
              <Field label="Recurrence"><SelectIn value={form.recurrence} onChange={(e) => setForm({ ...form, recurrence: e.target.value })} options={['NONE', 'DAILY', 'WEEKLY', 'MONTHLY'].map((r) => ({ value: r, label: r }))} /></Field>
              <Field label="Deadline"><DateIn value={form.dueAt} onChange={(v) => setForm({ ...form, dueAt: v })} /></Field>
              <Field label="Instructions / Notes" span={4}><TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            </div>
            <div className="mt-3"><Btn size="sm" kind="primary" onClick={() => void create()}>Assign Work</Btn></div>
          </Panel>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {([['ALL', 'All Team'], ['EMPLOYEE', 'Office Employees'], ['WORKER', 'Factory & Field Workers'], ['OVERDUE', 'Overdue / Delayed']] as const).map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setGroupFilter(k)} className={`rounded px-2.5 py-1 text-xs font-medium ${groupFilter === k ? 'bg-[var(--navy)] text-white' : 'border border-[var(--border)] bg-white text-[var(--ink-muted)]'}`}>{lbl}</button>
            ))}
            <TextIn value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, dept, task, job card…" className="w-56" />
          </div>
          <div className="flex overflow-hidden rounded border border-[var(--border)] bg-white text-xs">
            {([['workboard', 'Employee & Worker'], ['kanban', 'Kanban'], ['list', 'List'], ['calendar', 'Deadlines']] as const).map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setView(k)} className={`px-3 py-1.5 ${view === k ? 'bg-[var(--navy)] text-white' : ''}`}>{lbl}</button>
            ))}
          </div>
        </div>

        {!workboard || !items ? <Empty>Loading workboard…</Empty> : view === 'workboard' ? (
          !visiblePeople.length ? <Empty>No employees or workers match this filter.</Empty> : (
            <div className="grid gap-3 lg:grid-cols-2">
              {visiblePeople.map((p) => (
                <Panel
                  key={p.key}
                  title={
                    <span className="flex items-center gap-2">
                      {p.workGroup === 'WORKER' ? <HardHat className="h-4 w-4 text-amber-700" /> : <Briefcase className="h-4 w-4 text-[var(--navy)]" />}
                      <span>{p.name}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${p.workGroup === 'WORKER' ? 'bg-amber-50 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>
                        {p.workGroup === 'WORKER' ? 'Worker' : 'Employee'}
                      </span>
                    </span>
                  }
                  actions={
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${ATT_STYLE[p.attendanceToday] ?? ATT_STYLE.UNMARKED}`}>
                        {p.attendanceToday.replace('_', ' ')}
                      </span>
                      <Btn size="xs" kind="secondary" onClick={() => assignForPerson(p)}>+ Assign</Btn>
                    </div>
                  }
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span>{[p.code, p.designation, p.department].filter(Boolean).join(' · ')}{!p.hasLogin ? ' · Supervisor-tracked worker' : ''}</span>
                    <span className="tabular-nums">
                      Pending <b>{p.counts.pending}</b> · In Progress <b>{p.counts.inProgress}</b> · Done <b>{p.counts.completed}</b>
                      {p.counts.erpJobs ? <> · Floor/Field Jobs <b>{p.counts.erpJobs}</b></> : null}
                      {p.counts.overdue ? <span className="ml-1 font-semibold text-red-700">· {p.counts.overdue} overdue</span> : null}
                    </span>
                  </div>

                  {p.erpJobs.length ? (
                    <div className="mb-2 rounded border border-[var(--border)] bg-[var(--surface)] p-2">
                      <div className="mb-1 text-[10px] font-semibold uppercase text-[var(--ink-muted)]">Active Floor / Service Jobs ({p.erpJobs.length})</div>
                      <ul className="space-y-1 text-xs">
                        {p.erpJobs.slice(0, 5).map((j) => (
                          <li key={j.id} className="flex items-center justify-between gap-2">
                            <Link href={j.href} className="truncate font-medium text-[var(--navy)] hover:underline">{j.docNo} {j.subject || j.partyName || ''}</Link>
                            <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] border border-[var(--border)]">{j.docType} · {j.status}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {!p.tasks.length ? (
                    <div className="text-xs text-[var(--ink-faint)]">No tasks assigned yet. Click + Assign to add work.</div>
                  ) : (
                    <ul className="divide-y divide-[var(--border)] text-xs">
                      {p.tasks.slice(0, 6).map((t) => (
                        <li key={t.id} className="py-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-[var(--ink)]">{t.title}</div>
                              <div className="text-[11px] text-[var(--ink-muted)]">
                                {t.priority}{t.dueAt ? ` · Due ${dmy(t.dueAt)}` : ''}{t.overdue ? <span className="ml-1 font-medium text-red-700">Overdue</span> : null}
                                {t.delayReason ? <span className="ml-1 text-amber-800">· {t.delayReason}</span> : null}
                              </div>
                            </div>
                            {t.status !== 'COMPLETED' ? (
                              <div className="flex shrink-0 items-center gap-1">
                                <input
                                  placeholder="Delay note"
                                  value={delayNote[t.id] ?? ''}
                                  onChange={(e) => setDelayNote({ ...delayNote, [t.id]: e.target.value })}
                                  className="h-6 w-24 rounded border border-[var(--border)] px-1.5 text-[11px]"
                                />
                                {t.status === 'PENDING' ? <Btn size="xs" kind="secondary" onClick={() => void update(t.id, 'IN_PROGRESS')}>Start</Btn> : null}
                                <Btn size="xs" kind="primary" onClick={() => void update(t.id, 'COMPLETED')}>Done</Btn>
                              </div>
                            ) : (
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">Completed</span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              ))}
            </div>
          )
        ) : view === 'kanban' ? (
          <div className="grid gap-3 lg:grid-cols-3">
            {cols.map((col) => {
              const subset = items.filter((t) => t.status === col);
              return (
                <Panel key={col} title={`${col.replace('_', ' ')} (${subset.length})`}>
                  <div className="space-y-2">
                    {!subset.length ? <Empty>None</Empty> : subset.map((t) => (
                      <div key={t.id} className={`rounded border p-2.5 text-xs ${t.overdue ? 'border-red-300 bg-red-50/40' : 'border-[var(--border)] bg-white'}`}>
                        <div className="font-semibold">{t.title}</div>
                        <div className="mt-0.5 text-[var(--ink-muted)]">
                          {t.assignee.firstName} {t.assignee.lastName} · {t.department || 'General'} · {t.priority}{t.recurrence && t.recurrence !== 'NONE' ? ` · ${t.recurrence}` : ''}
                        </div>
                        {t.dueAt ? <div className={`mt-0.5 ${t.overdue ? 'font-medium text-red-700' : 'text-[var(--ink-muted)]'}`}>Due: {dmy(t.dueAt)}{t.overdue ? ' (Overdue)' : ''}</div> : null}
                        {t.delayReason ? <div className="mt-1 text-amber-800">Delay: {t.delayReason}</div> : null}
                        {t.status !== 'COMPLETED' ? (
                          <div className="mt-2 flex flex-wrap gap-1">
                            <input placeholder="Delay / note" value={delayNote[t.id] ?? ''} onChange={(e) => setDelayNote({ ...delayNote, [t.id]: e.target.value })} className="h-7 flex-1 rounded border border-[var(--border)] px-2 text-xs" />
                            {t.status === 'PENDING' ? <Btn size="xs" kind="secondary" onClick={() => void update(t.id, 'IN_PROGRESS')}>Start</Btn> : null}
                            <Btn size="xs" kind="primary" onClick={() => void update(t.id, 'COMPLETED')}>Done</Btn>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </Panel>
              );
            })}
          </div>
        ) : (
          <Panel title={view === 'calendar' ? 'Tasks Ordered by Deadline' : `All Tasks (${items.length})`}>
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1.5">Deadline</th><th>Title</th><th>Assignee</th><th>Dept</th><th>Priority</th><th>Status</th></tr></thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id} className="border-b border-[var(--border)]">
                    <td className={`py-1.5 ${t.overdue ? 'font-medium text-red-700' : ''}`}>{t.dueAt ? dmy(t.dueAt) : '—'}</td>
                    <td className="font-medium">{t.title}</td>
                    <td>{t.assignee.firstName} {t.assignee.lastName}</td>
                    <td>{t.department || '—'}</td>
                    <td>{t.priority}</td>
                    <td>{t.status}</td>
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
