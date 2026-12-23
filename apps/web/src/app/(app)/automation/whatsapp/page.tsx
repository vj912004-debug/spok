'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { MessageCircle, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, TextIn, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type WaLog = { id: string; direction: string; provider: string; waPhone: string; contactName: string | null; messageType: string; body: string; status: string; linkedTaskId: string | null; createdAt: string };
type Consent = { id: string; phone: string; consented: boolean; updatedAt: string };

export default function WhatsappBusinessAutomationPage() {
  const [inbox, setInbox] = useState<WaLog[]>([]);
  const [templates, setTemplates] = useState<{ name: string; status: string; category: string }[]>([]);
  const [consents, setConsents] = useState<Consent[]>([]);
  const [cmdText, setCmdText] = useState('');
  const [consentPhone, setConsentPhone] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const [i, t, c] = await Promise.all([
        api<WaLog[]>('/automation/whatsapp/inbox'),
        api<{ items: { name: string; status: string; category: string }[] }>('/automation/whatsapp/templates'),
        api<Consent[]>('/automation/whatsapp/consents'),
      ]);
      setInbox(i);
      setTemplates(t.items);
      setConsents(c);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const runTaskCmd = async () => {
    if (!cmdText.trim()) return;
    setBusy('cmd');
    try {
      const r = await api<{ ok: boolean; question?: string; task?: { title: string; assignee: { firstName: string; lastName: string } }; notifiedViaWhatsapp?: boolean }>('/automation/whatsapp/assign-task', {
        method: 'POST',
        body: JSON.stringify({ message: cmdText }),
      });
      if (!r.ok) {
        toast.error(r.question || 'Needs clarification');
      } else {
        toast.ok(`Task created for ${r.task?.assignee.firstName}: "${r.task?.title}"${r.notifiedViaWhatsapp ? ' (WhatsApp sent)' : ''}`);
        setCmdText('');
        await load();
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const addConsent = async () => {
    if (!consentPhone.trim()) return;
    setBusy('consent');
    try {
      await api('/automation/whatsapp/consents', { method: 'POST', body: JSON.stringify({ phone: consentPhone, consented: true }) });
      toast.ok('Employee WhatsApp consent recorded');
      setConsentPhone('');
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <PageHeader
        title="WhatsApp Business & AI Task Automation"
        sub="Official Meta Cloud API + QR session logs, approved templates, employee opt-in consent, and natural-language WhatsApp task assignment."
        actions={<>
          <Link href="/integrations"><Btn size="sm" kind="secondary">Cloud API / QR Setup</Btn></Link>
          <Btn size="sm" kind="ghost" onClick={() => void load()}><RefreshCw className="h-3.5 w-3.5" /></Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>

        <Panel title="WhatsApp AI Task Assignment (Manager Natural-Language Command)">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[18rem] flex-1">
              <Field label='Try: "Ask Ramesh to dispatch the 5 KL filter machine by Friday"'>
                <TextIn value={cmdText} onChange={(e) => setCmdText(e.target.value)} placeholder="Ask [Employee] to [Task] by [Day/Deadline]" />
              </Field>
            </div>
            <Btn size="sm" kind="primary" disabled={busy === 'cmd' || !cmdText.trim()} onClick={() => void runTaskCmd()}>
              <Send className="h-3.5 w-3.5" />{busy === 'cmd' ? 'Processing…' : 'Assign Task'}
            </Btn>
          </div>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Employees can reply with <b>Done</b>, <b>In progress</b>, <b>Pending</b>, <b>Delayed</b>, <b>Material unavailable</b>, or <b>Approval required</b> via Meta Cloud Webhook (`/api/webhooks/whatsapp`).
          </p>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title={`WhatsApp Inbox & Delivery Log (${inbox.length})`} className="lg:col-span-2">
            {!inbox.length ? <Empty>No WhatsApp Cloud/session messages logged yet.</Empty> : (
              <ul className="max-h-96 divide-y divide-[var(--border)] overflow-y-auto text-xs">
                {inbox.map((m) => (
                  <li key={m.id} className="flex items-start justify-between gap-2 py-2">
                    <div>
                      <div className="flex items-center gap-1.5 font-medium">
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                        <span>{m.direction === 'IN' ? 'From' : 'To'} {m.contactName || m.waPhone}</span>
                      </div>
                      <div className="mt-0.5">{m.body}</div>
                    </div>
                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">{m.status} · {dmy(m.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <div className="space-y-4">
            <Panel title="Employee WhatsApp Consent">
              <div className="flex items-end gap-2">
                <div className="flex-1"><Field label="Mobile"><TextIn value={consentPhone} onChange={(e) => setConsentPhone(e.target.value)} placeholder="9825012345" /></Field></div>
                <Btn size="sm" kind="primary" disabled={!!busy} onClick={() => void addConsent()}><ShieldCheck className="h-3.5 w-3.5" />Opt-in</Btn>
              </div>
              <ul className="mt-2 divide-y divide-[var(--border)] text-xs">
                {consents.map((c) => (
                  <li key={c.id} className="flex justify-between py-1"><span>+{c.phone}</span><span className={c.consented ? 'text-emerald-700' : 'text-red-700'}>{c.consented ? 'Consented' : 'Revoked'}</span></li>
                ))}
              </ul>
            </Panel>

            <Panel title="Message Templates">
              <ul className="divide-y divide-[var(--border)] text-xs">
                {templates.map((t) => (
                  <li key={t.name} className="flex justify-between py-1.5"><span className="font-mono">{t.name}</span><span className="text-[var(--ink-muted)]">{t.status}</span></li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
