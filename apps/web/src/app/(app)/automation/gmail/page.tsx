'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Mail, RefreshCw, Send, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextArea, TextIn, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type EmailMsg = {
  id: string;
  fromEmail: string;
  fromName: string | null;
  subject: string;
  snippet: string | null;
  receivedAt: string;
  isUnread: boolean;
  priority: string;
  needsReply: boolean;
  aiSummary: string | null;
  suggestedReply: string | null;
  gmailDraftId: string | null;
  linkedPartyType: string | null;
  linkedPartyId: string | null;
  status: string;
};

export default function GmailManagementPage() {
  const [items, setItems] = useState<EmailMsg[] | null>(null);
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [pendingOnly, setPendingOnly] = useState(false);
  const [digest, setDigest] = useState<{ count: number; items: { id: string; sender: string; subject: string; pendingHours: number; priority: string; summary: string }[] } | null>(null);
  const [replyBox, setReplyBox] = useState<Record<string, { to: string; subject: string; body: string }>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (priority) q.set('priority', priority);
    if (pendingOnly) q.set('pendingReply', 'true');
    api<EmailMsg[]>(`/automation/gmail/messages?${q}`).then(setItems).catch((e) => setError((e as Error).message));
  }, [search, priority, pendingOnly]);

  useEffect(() => { load(); }, [load]);

  const syncGmail = async () => {
    setBusy('sync');
    try {
      const r = await api<{ synced: number }>('/automation/gmail/sync', { method: 'POST', body: '{}' });
      toast.ok(`Synced ${r.synced} email thread(s)`);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const loadDigest = async () => {
    setBusy('digest');
    try {
      const d = await api<NonNullable<typeof digest>>('/automation/gmail/pending-digest');
      setDigest(d);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const aiDraft = async (m: EmailMsg) => {
    setBusy(m.id);
    try {
      const upd = await api<EmailMsg>(`/automation/gmail/messages/${m.id}/ai-draft`, { method: 'POST', body: '{}' });
      setReplyBox((prev) => ({
        ...prev,
        [m.id]: { to: upd.fromEmail, subject: `Re: ${upd.subject}`, body: upd.suggestedReply || '' },
      }));
      toast.ok('AI summary & reply draft ready');
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const queueForApproval = async (id: string) => {
    const r = replyBox[id];
    if (!r) return;
    setBusy(`q:${id}`);
    try {
      await api('/automation/gmail/queue-send', { method: 'POST', body: JSON.stringify({ emailId: id, ...r }) });
      toast.ok('Queued in AI Approval Center for human confirmation before sending');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <PageHeader
        title="Gmail & Email Management"
        sub="OAuth inbox sync, 24h pending-reply triage, AI summarization, editable Gmail drafts & approval-gated sending."
        actions={<>
          <Link href="/automation/settings"><Btn size="sm" kind="secondary">OAuth Settings</Btn></Link>
          <Btn size="sm" kind="secondary" disabled={!!busy} onClick={() => void loadDigest()}>9 AM Pending Digest</Btn>
          <Btn size="sm" kind="primary" disabled={busy === 'sync'} onClick={() => void syncGmail()}><RefreshCw className={`h-3.5 w-3.5 ${busy === 'sync' ? 'animate-spin' : ''}`} />Sync Gmail</Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <TextIn value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sender, subject…" className="w-64" />
          <SelectIn value={priority} onChange={(e) => setPriority(e.target.value)} placeholder="All priorities" options={[{ value: 'URGENT', label: 'Urgent' }, { value: 'NORMAL', label: 'Normal' }, { value: 'INFO', label: 'Informational' }]} className="w-40" />
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={pendingOnly} onChange={(e) => setPendingOnly(e.target.checked)} />Pending reply &gt; 24h</label>
        </div>
        <ErrorNote>{error}</ErrorNote>

        {digest ? (
          <Panel title={`Pending-Reply Digest (${digest.count})`} actions={<Btn size="xs" kind="ghost" onClick={() => setDigest(null)}>Hide</Btn>}>
            {!digest.items.length ? <Empty>No emails awaiting reply for more than 24 hours.</Empty> : (
              <ul className="divide-y divide-[var(--border)] text-xs">
                {digest.items.map((d) => (
                  <li key={d.id} className="py-1.5">
                    <b>[{d.priority}]</b> {d.sender} — {d.subject} <span className="text-red-700">({d.pendingHours}h pending)</span>
                    <div className="text-[var(--ink-muted)]">{d.summary}</div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ) : null}

        {!items ? <Empty>Loading emails…</Empty> : !items.length ? (
          <Empty>No synced emails yet. Connect Gmail OAuth in Integration Settings and click Sync Gmail.</Empty>
        ) : (
          <div className="space-y-3">
            {items.map((m) => {
              const draft = replyBox[m.id];
              return (
                <Panel
                  key={m.id}
                  title={<span className="flex items-center gap-2"><Mail className="h-4 w-4 text-[var(--navy)]" />{m.subject}</span>}
                  actions={<span className={`rounded px-2 py-0.5 text-[11px] font-medium ${m.priority === 'URGENT' ? 'bg-red-50 text-red-700' : m.priority === 'INFO' ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-700'}`}>{m.priority} · {dmy(m.receivedAt)}</span>}
                >
                  <div className="text-xs text-[var(--ink-muted)]">From: {m.fromName ? `${m.fromName} <${m.fromEmail}>` : m.fromEmail}{m.linkedPartyId ? ` · Linked ${m.linkedPartyType}` : ''}</div>
                  {m.snippet ? <p className="mt-1 text-xs">{m.snippet}</p> : null}
                  {m.aiSummary ? <div className="mt-2 rounded bg-violet-50 p-2 text-xs text-violet-900"><b>AI Summary:</b> {m.aiSummary}</div> : null}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Btn size="xs" kind="secondary" disabled={!!busy} onClick={() => void aiDraft(m)}><Sparkles className="h-3.5 w-3.5" />AI Summarize &amp; Draft</Btn>
                    {m.gmailDraftId ? <span className="text-[11px] text-emerald-700">Saved in Gmail Drafts</span> : null}
                  </div>
                  {draft ? (
                    <div className="mt-3 space-y-2 rounded border border-[var(--border)] bg-[var(--surface)] p-2.5">
                      <Field label="Reply Subject"><TextIn value={draft.subject} onChange={(e) => setReplyBox({ ...replyBox, [m.id]: { ...draft, subject: e.target.value } })} /></Field>
                      <Field label="Editable AI Reply"><TextArea rows={4} value={draft.body} onChange={(e) => setReplyBox({ ...replyBox, [m.id]: { ...draft, body: e.target.value } })} /></Field>
                      <Btn size="xs" kind="primary" disabled={!!busy} onClick={() => void queueForApproval(m.id)}><Send className="h-3.5 w-3.5" />Queue for Approval &amp; Send</Btn>
                    </div>
                  ) : null}
                </Panel>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
