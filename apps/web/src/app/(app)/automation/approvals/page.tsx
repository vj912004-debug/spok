'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Check, Edit3, MessageSquareWarning, RefreshCw, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, TextArea, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type ApprovalItem = {
  id: string;
  actionType: string;
  title: string;
  summary: string;
  payload: Record<string, unknown>;
  status: string;
  decisionNote: string | null;
  executionRef: string | null;
  error: string | null;
  createdAt: string;
};

export default function AiApprovalCenterPage() {
  const [items, setItems] = useState<ApprovalItem[] | null>(null);
  const [filter, setFilter] = useState('PENDING');
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    setError('');
    api<ApprovalItem[]>(`/automation/approvals${filter ? `?status=${filter}` : ''}`)
      .then(setItems)
      .catch((e) => setError((e as Error).message));
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const decide = async (item: ApprovalItem, decision: 'APPROVED' | 'EDITED_APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED') => {
    setBusyId(item.id);
    try {
      let editedPayload: Record<string, unknown> | undefined;
      if (decision === 'EDITED_APPROVED' && editing[item.id] !== undefined) {
        editedPayload = { body: editing[item.id], text: editing[item.id] };
      }
      await api(`/automation/approvals/${item.id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision, note: notes[item.id] || undefined, editedPayload }),
      });
      toast.ok(`Updated (${decision.toLowerCase()})`);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Approval Center"
        sub="Human review & confirmation gate for outgoing emails, sensitive WhatsApp messages, Tally write-backs, and AI proposals."
        actions={<>
          <Link href="/approvals"><Btn size="sm" kind="secondary">ERP Document Approvals →</Btn></Link>
          <Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>
        </>}
      />
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          {['PENDING', 'APPROVED', 'EDITED_APPROVED', 'REJECTED', 'CHANGES_REQUESTED', ''].map((s) => (
            <button key={s || 'ALL'} type="button" onClick={() => setFilter(s)} className={`rounded px-2.5 py-1 text-xs font-medium ${filter === s ? 'bg-[var(--navy)] text-white' : 'bg-white text-[var(--ink-muted)] border border-[var(--border)]'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>
        <ErrorNote>{error}</ErrorNote>
        {!items ? <Empty>Loading approvals…</Empty> : !items.length ? <Empty>No items match this filter.</Empty> : (
          <div className="space-y-3">
            {items.map((it) => {
              const bodyText = String(it.payload.body || it.payload.text || JSON.stringify(it.payload, null, 2));
              const isEditOpen = editing[it.id] !== undefined;
              const open = it.status === 'PENDING' || it.status === 'CHANGES_REQUESTED';
              return (
                <Panel
                  key={it.id}
                  title={<span>{it.title} <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-normal text-slate-700">{it.actionType}</span></span>}
                  actions={<span className={`rounded px-2 py-0.5 text-[11px] font-medium ${it.status === 'PENDING' ? 'bg-amber-50 text-amber-800' : it.status.includes('APPROVED') ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{it.status} · {dmy(it.createdAt)}</span>}
                >
                  <p className="mb-2 text-xs text-[var(--ink-muted)]">{it.summary}</p>
                  {isEditOpen ? (
                    <Field label="Edit message / payload before approving">
                      <TextArea rows={4} value={editing[it.id]!} onChange={(e) => setEditing({ ...editing, [it.id]: e.target.value })} />
                    </Field>
                  ) : (
                    <pre className="whitespace-pre-wrap rounded border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs">{bodyText}</pre>
                  )}
                  {it.error ? <div className="mt-2 text-xs text-red-700">Execution error: {it.error}</div> : null}
                  {open ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <input
                        placeholder="Decision note (optional)"
                        value={notes[it.id] ?? ''}
                        onChange={(e) => setNotes({ ...notes, [it.id]: e.target.value })}
                        className="h-8 min-w-[14rem] flex-1 rounded border border-[var(--border)] px-2.5 text-xs"
                      />
                      <Btn size="xs" kind="primary" disabled={busyId === it.id} onClick={() => void decide(it, isEditOpen ? 'EDITED_APPROVED' : 'APPROVED')}>
                        <Check className="h-3.5 w-3.5" />{isEditOpen ? 'Save & Approve' : 'Approve & Execute'}
                      </Btn>
                      {!isEditOpen ? (
                        <Btn size="xs" kind="secondary" onClick={() => setEditing({ ...editing, [it.id]: bodyText })}>
                          <Edit3 className="h-3.5 w-3.5" />Edit & Approve
                        </Btn>
                      ) : null}
                      <Btn size="xs" kind="ghost" disabled={busyId === it.id} onClick={() => void decide(it, 'CHANGES_REQUESTED')}>
                        <MessageSquareWarning className="h-3.5 w-3.5" />Request Changes
                      </Btn>
                      <Btn size="xs" kind="danger" disabled={busyId === it.id} onClick={() => void decide(it, 'REJECTED')}>
                        <X className="h-3.5 w-3.5" />Reject
                      </Btn>
                    </div>
                  ) : it.decisionNote ? (
                    <div className="mt-2 text-xs text-[var(--ink-muted)]">Note: {it.decisionNote}</div>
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
