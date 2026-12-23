'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Archive, Check, FileUp, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextArea, TextIn, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type KbDoc = {
  id: string;
  title: string;
  category: string;
  module: string | null;
  fileName: string;
  version: number;
  status: string;
  isConfidential: boolean;
  approvedAt: string | null;
  updatedAt: string;
};

export default function OfficeKnowledgeBasePage() {
  const [docs, setDocs] = useState<KbDoc[] | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('SOP');
  const [rawText, setRawText] = useState('');
  const [isConfidential, setIsConfidential] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<KbDoc[]>('/automation/knowledge').then(setDocs).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const upload = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('category', category);
      fd.append('isConfidential', String(isConfidential));
      if (rawText.trim()) fd.append('rawText', rawText.trim());
      if (file) fd.append('file', file);
      const token = document.cookie.match(/sumesh_token=([^;]+)/)?.[1] ?? '';
      const res = await fetch('/api/automation/knowledge/upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${decodeURIComponent(token)}` } : {},
        body: fd,
      });
      if (!res.ok) throw new Error(await res.text());
      toast.ok('Uploaded as Pending. Approve to index for Office AI Chatbot.');
      setTitle('');
      setRawText('');
      setFile(null);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const approve = async (id: string) => {
    await api(`/automation/knowledge/${id}/approve`, { method: 'POST', body: '{}' });
    toast.ok('Approved & indexed for RAG search');
    load();
  };

  const archive = async (id: string) => {
    await api(`/automation/knowledge/${id}/archive`, { method: 'POST', body: '{}' });
    toast.ok('Archived');
    load();
  };

  return (
    <div>
      <PageHeader
        title="Office Knowledge Base"
        sub="Centralized SOPs, HR/Leave policies, product catalogs, price lists & manuals indexed for the Internal Chatbot."
        actions={<>
          <Link href="/automation/chatbot"><Btn size="sm" kind="secondary">Open AI Chatbot →</Btn></Link>
          <Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>

        <Panel title="Upload Company Knowledge Document">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Document Title" required><TextIn value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Leave Policy 2026" /></Field>
            <Field label="Category"><SelectIn value={category} onChange={(e) => setCategory(e.target.value)} options={['SOP', 'HR_POLICY', 'LEAVE_RULE', 'CATALOG', 'SPEC', 'PRICE_LIST', 'MANUAL', 'FAQ'].map((c) => ({ value: c, label: c }))} /></Field>
            <Field label="Attach File (PDF / TXT / CSV / MD / Office)"><input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1 text-xs" /></Field>
            <Field label="Or paste policy / SOP text directly" span={3}><TextArea rows={3} value={rawText} onChange={(e) => setRawText(e.target.value)} placeholder="Paste policy clauses or product specifications…" /></Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={isConfidential} onChange={(e) => setIsConfidential(e.target.checked)} />Restrict as confidential management/finance document</label>
            <Btn size="sm" kind="primary" disabled={busy || !title.trim() || (!file && !rawText.trim())} onClick={() => void upload()}><FileUp className="h-3.5 w-3.5" />{busy ? 'Uploading…' : 'Upload Document'}</Btn>
          </div>
        </Panel>

        <Panel title={`Knowledge Documents (${docs?.length ?? 0})`}>
          {!docs ? <Empty>Loading documents…</Empty> : !docs.length ? <Empty>No knowledge documents uploaded yet.</Empty> : (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1.5">Title</th><th>Category</th><th>Ver</th><th>Status</th><th>Updated</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {docs.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--border)]">
                    <td className="py-2 font-medium">{d.title}{d.isConfidential ? <span className="ml-1.5 rounded bg-amber-50 px-1 text-[10px] text-amber-800">Confidential</span> : null}</td>
                    <td>{d.category}</td>
                    <td>v{d.version}</td>
                    <td><span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${d.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : d.status === 'PENDING' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>{d.status}</span></td>
                    <td>{dmy(d.updatedAt)}</td>
                    <td className="text-right">
                      <div className="inline-flex gap-1">
                        {d.status === 'PENDING' ? <Btn size="xs" kind="primary" onClick={() => void approve(d.id)}><Check className="h-3 w-3" />Approve &amp; Index</Btn> : null}
                        {d.status !== 'ARCHIVED' ? <Btn size="xs" kind="ghost" onClick={() => void archive(d.id)}><Archive className="h-3 w-3" /></Btn> : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}
