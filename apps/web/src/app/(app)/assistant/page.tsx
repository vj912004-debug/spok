'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Bot, Check, FilePlus2, Loader2, MessageSquarePlus, Search, Send, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, ErrorNote, PageHeader, inr } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Step = { tool: string; ok: boolean; note: string };
type Proposal = { id: string; type: string; label: string; partyName: string | null; summary: string; lines: number; totals: { taxable: string; tax: string; total: string }; status: string; docId?: string; docNo?: string; route?: string };
type Msg = { role: 'user' | 'assistant'; text: string; steps?: Step[]; proposals?: Proposal[] };
type Status = { enabled: boolean; model: string; canUse: boolean };

const TOOL_LABEL: Record<string, string> = {
  search_erp: 'Searched', list_documents: 'Listed', get_document: 'Read', machine_status: 'Machine', stock_on_hand: 'Stock',
  party_statement: 'Statement', todays_alerts: 'Alerts', get_form: 'Form', propose_draft: 'Draft',
};
const EXAMPLES = [
  'What needs my attention today?',
  'Which tax invoices are overdue and by how much?',
  'Where is machine SP-OFM and is it under AMC?',
  'Draft a quotation for Gujarat Power for one 6000 LPH filtration machine',
];

/** Light formatting of the reply: paragraphs, bullets and **bold**, no HTML from the model. */
function Reply({ text }: { text: string }) {
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {text.split(/\n{2,}/).map((para, i) => (
        <div key={i}>{para.split('\n').map((line, j) => {
          const bullet = /^\s*[-•*]\s+/.test(line);
          const parts = line.replace(/^\s*[-•*]\s+/, '').split(/(\*\*[^*]+\*\*)/g).map((p, k) => (p.startsWith('**') && p.endsWith('**') ? <strong key={k}>{p.slice(2, -2)}</strong> : <span key={k}>{p}</span>));
          return <div key={j} className={bullet ? 'flex gap-1.5 pl-1' : ''}>{bullet ? <><span aria-hidden>•</span><span>{parts}</span></> : parts}</div>;
        })}</div>
      ))}
    </div>
  );
}

function ProposalCard({ p, onChange }: { p: Proposal; onChange: (p: Proposal) => void }) {
  const [busy, setBusy] = useState(false);
  const act = async (what: 'confirm' | 'dismiss') => {
    setBusy(true);
    try {
      const r = await api<Proposal>(`/assistant/proposals/${p.id}/${what}`, { method: 'POST' });
      onChange(r);
      if (what === 'confirm') toast.ok(`Draft ${r.docNo} created. Review it and submit when ready.`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="mt-2 rounded-md border border-violet-200 bg-violet-50/50 p-3">
      <div className="flex items-start gap-2">
        <FilePlus2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold">{p.label}{p.partyName ? ` · ${p.partyName}` : ''}</div>
          <div className="text-xs text-[var(--ink-muted)]">{p.summary}</div>
          <div className="mt-1 text-xs tabular-nums">{p.lines} line(s) · taxable {inr(p.totals.taxable)} · GST {inr(p.totals.tax)} · <strong>total {inr(p.totals.total)}</strong></div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        {p.status === 'PROPOSED' ? <>
          <Btn kind="primary" size="xs" disabled={busy} onClick={() => void act('confirm')}><Check className="h-3.5 w-3.5" />Create draft</Btn>
          <Btn kind="ghost" size="xs" disabled={busy} onClick={() => void act('dismiss')}><X className="h-3.5 w-3.5" />Dismiss</Btn>
          <span className="text-[11px] text-[var(--ink-muted)]">Nothing is saved until you click. It is saved as a draft for you to check and submit.</span>
        </> : p.status === 'CREATED' ? (
          <span className="text-xs text-green-800"><Check className="mr-1 inline h-3.5 w-3.5" />Draft created: {p.route ? <Link href={p.route} className="font-medium text-[var(--navy)] hover:underline">{p.docNo}</Link> : p.docNo}</span>
        ) : <span className="text-xs text-[var(--ink-muted)]">Dismissed</span>}
      </div>
    </div>
  );
}

export default function AssistantPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [convs, setConvs] = useState<{ id: string; title: string | null; updatedAt: string }[]>([]);
  const [convId, setConvId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const loadConvs = () => api<typeof convs>('/assistant/conversations').then(setConvs).catch(() => undefined);
  useEffect(() => { api<Status>('/assistant/status').then(setStatus).catch((e) => setError(e.message)); void loadConvs(); }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);

  const open = async (id: string) => {
    setError('');
    const c = await api<{ id: string; messages: Msg[] }>(`/assistant/conversations/${id}`).catch((e) => { setError(e.message); return null; });
    if (c) { setConvId(c.id); setMsgs(c.messages); }
  };
  const ask = async (q: string) => {
    if (!q.trim() || busy) return;
    setText(''); setError(''); setBusy(true);
    setMsgs((m) => [...m, { role: 'user', text: q }]);
    try {
      const r = await api<{ conversationId: string; reply: string; steps: Step[]; proposals: Proposal[] }>('/assistant/chat', { method: 'POST', body: JSON.stringify({ conversationId: convId ?? undefined, message: q }) });
      setConvId(r.conversationId);
      setMsgs((m) => [...m, { role: 'assistant', text: r.reply, steps: r.steps, proposals: r.proposals }]);
      if (!convId) void loadConvs();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const setProposal = (p: Proposal) => setMsgs((m) => m.map((x) => (x.proposals ? { ...x, proposals: x.proposals.map((y) => (y.id === p.id ? p : y)) } : x)));

  return (
    <div className="flex h-full flex-col">
      <PageHeader title={<span className="flex items-center gap-2"><Bot className="h-5 w-5 text-violet-700" />AI assistant</span>}
        sub={status ? (status.enabled ? 'Answers from the ERP. It can propose drafts; you create, submit and approve them.' : 'Switched off on this server.') : null}
        actions={<Btn kind="ghost" onClick={() => { setConvId(null); setMsgs([]); }}><MessageSquarePlus className="h-3.5 w-3.5" />New chat</Btn>} />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-60 shrink-0 overflow-y-auto border-r border-[var(--border)] bg-white p-2 md:block">
          <div className="px-1 pb-1 text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">Recent</div>
          {convs.length ? convs.map((c) => (
            <button key={c.id} type="button" onClick={() => void open(c.id)} className={`block w-full truncate rounded px-2 py-1.5 text-left text-xs hover:bg-[var(--surface)] ${c.id === convId ? 'bg-[var(--surface-muted)] font-medium' : ''}`}>{c.title || 'Untitled'}</button>
          )) : <p className="px-2 text-xs text-[var(--ink-faint)]">No chats yet.</p>}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {status && !status.enabled ? (
              <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The assistant is off. An administrator sets <code>AI_ENABLED=true</code> and <code>ANTHROPIC_API_KEY</code> in the API server&apos;s environment. Everything else in the ERP works without it.</div>
            ) : null}
            {!msgs.length && status?.enabled ? (
              <div className="mx-auto max-w-xl pt-8 text-center">
                <p className="text-sm text-[var(--ink-muted)]">Ask about customers, documents, machines, stock or money owed. Try:</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">{EXAMPLES.map((e) => <button key={e} type="button" onClick={() => void ask(e)} className="rounded-full border border-[var(--border)] bg-white px-3 py-1 text-xs hover:border-violet-300">{e}</button>)}</div>
              </div>
            ) : null}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
                <div className={`max-w-3xl rounded-lg px-3 py-2 ${m.role === 'user' ? 'bg-[var(--navy)] text-white' : 'border border-[var(--border)] bg-white'}`}>
                  {m.role === 'assistant' && m.steps?.length ? (
                    <div className="mb-1.5 flex flex-wrap gap-1">{m.steps.map((s, j) => (
                      <span key={j} title={s.note} className={`inline-flex items-center gap-1 rounded bg-[var(--surface)] px-1.5 py-0.5 text-[10px] ${s.ok ? 'text-[var(--ink-muted)]' : 'text-red-700'}`}><Search className="h-2.5 w-2.5" />{TOOL_LABEL[s.tool] ?? s.tool}: {s.note.replace(/^[a-z_]+: /, '')}</span>
                    ))}</div>
                  ) : null}
                  {m.role === 'user' ? <div className="whitespace-pre-wrap text-[13px]">{m.text}</div> : m.text ? <Reply text={m.text} /> : null}
                  {m.proposals?.map((p) => <ProposalCard key={p.id} p={p} onChange={setProposal} />)}
                </div>
              </div>
            ))}
            {busy ? <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]"><Loader2 className="h-3.5 w-3.5 animate-spin" />Looking it up…</div> : null}
            <ErrorNote>{error}</ErrorNote>
            <div ref={end} />
          </div>
          <form className="flex gap-2 border-t border-[var(--border)] bg-white p-3" onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} disabled={!status?.enabled || busy}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void ask(text); } }}
              placeholder={status?.enabled ? 'Ask a question, or ask for a draft… (Enter to send, Shift+Enter for a new line)' : 'The assistant is off'}
              className="min-h-[2.5rem] flex-1 resize-none rounded border border-[var(--border)] px-2 py-1.5 text-[13px] outline-none focus:border-[var(--navy)]" aria-label="Message" />
            <Btn kind="primary" type="submit" disabled={!status?.enabled || busy || !text.trim()}><Send className="h-3.5 w-3.5" />Send</Btn>
          </form>
        </div>
      </div>
    </div>
  );
}
