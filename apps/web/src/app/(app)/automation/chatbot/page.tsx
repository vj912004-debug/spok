'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Bot, Flag, Send, ThumbsUp } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, ErrorNote, PageHeader, Panel, TextIn } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Source = { kind: string; id: string; title: string; category: string; excerpt: string };
type QaEntry = { q: string; a: string; sources: Source[]; feedbackSent?: boolean };

export default function OfficeAiChatbotPage() {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState<QaEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ask = async (qText?: string) => {
    const q = (qText ?? question).trim();
    if (!q || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await api<{ answer: string; sources: Source[] }>('/automation/chatbot/ask', {
        method: 'POST',
        body: JSON.stringify({ question: q }),
      });
      setHistory((h) => [...h, { q, a: res.answer, sources: res.sources ?? [] }]);
      if (!qText) setQuestion('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const feedback = async (idx: number, helpful: boolean, incorrectReport: boolean) => {
    const item = history[idx];
    if (!item) return;
    await api('/automation/chatbot/feedback', {
      method: 'POST',
      body: JSON.stringify({ question: item.q, answer: item.a, helpful, incorrectReport, sources: item.sources }),
    });
    setHistory((h) => h.map((x, i) => (i === idx ? { ...x, feedbackSent: true } : x)));
    toast.ok(incorrectReport ? 'Reported for knowledge-base review' : 'Thanks for the feedback');
  };

  return (
    <div>
      <PageHeader
        title={<span className="flex items-center gap-2"><Bot className="h-5 w-5 text-[var(--navy)]" />Office AI Chatbot</span>}
        sub="Internal employee assistant powered by approved SOPs, HR/Leave rules, product manuals, and your authorized ERP tasks."
        actions={<Link href="/automation/knowledge"><Btn size="sm" kind="secondary">Manage Knowledge Base →</Btn></Link>}
      />
      <div className="mx-auto max-w-4xl space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>

        <Panel title="Ask an Office / Policy / Product Question">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {['What is our leave policy?', 'What are my open tasks?', 'What is the SOP for transformer oil testing?'].map((ex) => (
              <button key={ex} type="button" onClick={() => void ask(ex)} className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs hover:bg-blue-50">{ex}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <TextIn value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void ask()} placeholder="Ask about office procedures, leave rules, product specs, or assigned tasks…" className="flex-1" />
            <Btn size="sm" kind="primary" disabled={busy || !question.trim()} onClick={() => void ask()}><Send className="h-3.5 w-3.5" />{busy ? 'Searching…' : 'Ask'}</Btn>
          </div>
        </Panel>

        <div className="space-y-3">
          {history.map((item, idx) => (
            <Panel key={idx} title={item.q}>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">{item.a}</div>
              {item.sources.length ? (
                <div className="mt-3 rounded border border-[var(--border)] bg-[var(--surface)] p-2.5">
                  <div className="mb-1 text-[11px] font-semibold uppercase text-[var(--ink-muted)]">Sources Referenced</div>
                  <ul className="space-y-1 text-xs">
                    {item.sources.map((s, si) => (
                      <li key={si}><b>{s.title}</b> ({s.category}) — <span className="text-[var(--ink-muted)]">{s.excerpt}…</span></li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="mt-2 flex items-center gap-2 text-xs">
                {item.feedbackSent ? (
                  <span className="text-emerald-700">Feedback recorded</span>
                ) : (
                  <>
                    <Btn size="xs" kind="ghost" onClick={() => void feedback(idx, true, false)}><ThumbsUp className="h-3 w-3" />Helpful</Btn>
                    <Btn size="xs" kind="ghost" onClick={() => void feedback(idx, false, true)} className="text-amber-700"><Flag className="h-3 w-3" />Report Incorrect Answer</Btn>
                  </>
                )}
              </div>
            </Panel>
          ))}
        </div>
      </div>
    </div>
  );
}
