'use client';

import { useCallback, useEffect, useState } from 'react';
import { Calendar, Check, Plus, RefreshCw, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextIn, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type CalEvent = { id: string; provider: string; title: string; startAt: string; endAt: string; reminderMinutes: number; reminderChannel: string; status: string; linkedPartyId: string | null };

export default function CalendarRemindersPage() {
  const [events, setEvents] = useState<CalEvent[] | null>(null);
  const [naturalText, setNaturalText] = useState('');
  const [channel, setChannel] = useState<'IN_APP' | 'WHATSAPP' | 'EMAIL'>('IN_APP');
  const [syncGoogle, setSyncGoogle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<CalEvent[]>('/automation/calendar').then(setEvents).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const createQuick = async () => {
    if (!naturalText.trim()) return;
    setBusy(true);
    try {
      await api('/automation/calendar', {
        method: 'POST',
        body: JSON.stringify({ naturalText, reminderChannel: channel, syncExternal: syncGoogle }),
      });
      toast.ok('Reminder / meeting scheduled');
      setNaturalText('');
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (id: string, status: 'COMPLETED' | 'CANCELLED') => {
    await api(`/automation/calendar/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div>
      <PageHeader
        title="Calendar & Smart Reminders"
        sub="Natural-language scheduling, Google Calendar / Outlook sync hooks, and automated WhatsApp/Email/In-App reminders."
        actions={<Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>
        <Panel title="Natural-Language Reminder Creator">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[18rem] flex-1">
              <Field label='Try: "Remind me tomorrow at 11 AM to follow up with ABC Industries regarding payment"'>
                <TextIn value={naturalText} onChange={(e) => setNaturalText(e.target.value)} placeholder="Remind me tomorrow at 11 AM to…" />
              </Field>
            </div>
            <div className="w-36">
              <Field label="Alert via">
                <SelectIn value={channel} onChange={(e) => setChannel(e.target.value as 'IN_APP' | 'WHATSAPP' | 'EMAIL')} options={[{ value: 'IN_APP', label: 'In-App Bell' }, { value: 'WHATSAPP', label: 'WhatsApp' }, { value: 'EMAIL', label: 'Email' }]} />
              </Field>
            </div>
            <label className="flex items-center gap-1.5 pb-2 text-xs"><input type="checkbox" checked={syncGoogle} onChange={(e) => setSyncGoogle(e.target.checked)} />Sync Google Calendar</label>
            <Btn size="sm" kind="primary" disabled={busy || !naturalText.trim()} onClick={() => void createQuick()}><Plus className="h-3.5 w-3.5" />Schedule</Btn>
          </div>
        </Panel>

        <Panel title="Scheduled Meetings & Reminders">
          {!events ? <Empty>Loading calendar…</Empty> : !events.length ? <Empty>No upcoming reminders or meetings scheduled.</Empty> : (
            <ul className="divide-y divide-[var(--border)] text-xs">
              {events.map((ev) => (
                <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div className="flex items-start gap-2">
                    <Calendar className="mt-0.5 h-4 w-4 text-[var(--navy)]" />
                    <div>
                      <div className="font-medium text-[var(--ink)]">{ev.title}</div>
                      <div className="text-[var(--ink-muted)]">{dmy(ev.startAt)} · {new Date(ev.startAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · {ev.reminderChannel} ({ev.provider})</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">{ev.status}</span>
                    {ev.status === 'SCHEDULED' ? (
                      <>
                        <Btn size="xs" kind="ghost" onClick={() => void setStatus(ev.id, 'COMPLETED')} title="Mark completed"><Check className="h-3.5 w-3.5 text-emerald-700" /></Btn>
                        <Btn size="xs" kind="ghost" onClick={() => void setStatus(ev.id, 'CANCELLED')} title="Cancel"><X className="h-3.5 w-3.5 text-red-600" /></Btn>
                      </>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
