'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Btn, ErrorNote, PageHeader, Panel } from '@/components/erp/kit';
import { ago, type Note } from '@/components/erp/engage';
import { toast } from '@/components/erp/toast';

type Prefs = { dailySummary: boolean; remindersEnabled: boolean; infoEnabled: boolean };

export default function Notifications() {
  const [items, setItems] = useState<Note[]>([]);
  const [unread, setUnread] = useState(0);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [more, setMore] = useState(false);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [error, setError] = useState('');
  const load = useCallback((before?: string) => {
    api<{ items: Note[]; unread: number }>(`/notifications?take=30${onlyUnread ? '&unread=1' : ''}${before ? `&before=${encodeURIComponent(before)}` : ''}`)
      .then((r) => { setItems((x) => (before ? [...x, ...r.items] : r.items)); setUnread(r.unread); setMore(r.items.length === 30); })
      .catch((e) => setError(e.message));
  }, [onlyUnread]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api<Prefs>('/notifications/preferences').then(setPrefs).catch(() => undefined); }, []);
  const read = async (n: Note) => { if (n.readAt) return; await api(`/notifications/${n.id}/read`, { method: 'POST' }); setItems((x) => x.map((i) => (i.id === n.id ? { ...i, readAt: new Date().toISOString() } : i))); setUnread((u) => Math.max(0, u - 1)); };
  const snooze = async (n: Note) => { await api(`/notifications/${n.id}/snooze`, { method: 'POST', body: JSON.stringify({ hours: 24 }) }); setItems((x) => x.filter((i) => i.id !== n.id)); toast.info('Snoozed until tomorrow'); };
  const readAll = async () => { await api('/notifications/read-all', { method: 'POST' }); load(); };
  const setPref = async (k: keyof Prefs, v: boolean) => {
    const r = await api<Prefs>('/notifications/preferences', { method: 'PUT', body: JSON.stringify({ [k]: v }) }).catch((e) => { toast.error(e.message); return null; });
    if (r) setPrefs(r);
  };
  return (
    <div>
      <PageHeader title="Notifications" sub={`${unread} unread`} actions={<>
        <Btn kind="ghost" onClick={() => setOnlyUnread((o) => !o)}>{onlyUnread ? 'Show all' : 'Only unread'}</Btn>
        {unread ? <Btn onClick={() => void readAll()}>Mark all read</Btn> : null}
      </>} />
      <div className="grid gap-3 p-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ErrorNote>{error}</ErrorNote>
          <Panel>
            {items.length ? (
              <ul className="divide-y divide-[var(--border)]">
                {items.map((n) => (
                  <li key={n.id} className={`flex items-start gap-3 py-2 ${n.readAt ? '' : 'font-medium'}`}>
                    {n.readAt ? <span className="w-1.5" /> : <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--navy)]" aria-label="unread" />}
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px]">{n.href ? <Link href={n.href} onClick={() => void read(n)} className="text-[var(--navy)] hover:underline">{n.title}</Link> : n.title}</div>
                      {n.body ? <div className="whitespace-pre-line text-xs font-normal text-[var(--ink-muted)]">{n.body}</div> : null}
                      <div className="mt-0.5 text-[11px] font-normal text-[var(--ink-faint)]">{ago(n.createdAt)}{n.priority === 'HIGH' || n.priority === 'URGENT' ? ` · ${n.priority.toLowerCase()} priority` : ''}</div>
                    </div>
                    <div className="flex shrink-0 gap-1 font-normal">
                      {n.readAt ? null : <Btn size="xs" kind="ghost" onClick={() => void read(n)}>Read</Btn>}
                      <Btn size="xs" kind="ghost" onClick={() => void snooze(n)} title="Hide for 24 hours">Snooze</Btn>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-[var(--ink-muted)]">No notifications.</p>}
            {more ? <div className="pt-2 text-center"><Btn size="xs" onClick={() => load(items[items.length - 1]?.createdAt)}>Load older</Btn></div> : null}
          </Panel>
        </div>
        <Panel title="My preferences">
          {prefs ? (
            <div className="space-y-2 text-[13px]">
              {([
                ['dailySummary', 'E-mail me a daily summary', 'Around 7:30 am: the alerts for my role.'],
                ['remindersEnabled', 'Daily reminders in the inbox', 'Overdue bills, due rent, service jobs, follow-ups.'],
                ['infoEnabled', 'Information messages', 'Sent documents, completed jobs.'],
              ] as [keyof Prefs, string, string][]).map(([k, label, help]) => (
                <label key={k} className="flex items-start gap-2">
                  <input type="checkbox" className="mt-0.5" checked={!!prefs[k]} onChange={(e) => void setPref(k, e.target.checked)} />
                  <span><span className="block">{label}</span><span className="text-xs text-[var(--ink-muted)]">{help}</span></span>
                </label>
              ))}
            </div>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}
