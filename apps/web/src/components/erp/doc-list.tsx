'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, Download, Eye, Mail, MessageCircle, Plus, Printer, RefreshCw, Send, Sparkles, XCircle } from 'lucide-react';
import { DOC_TYPES, DOC_FORMS } from '@sumesh/domain';
import { api, apiDownload, qs } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, StatusBadge, TextArea, TextIn, dmy, inr } from './kit';
import { SendDocModal } from './engage';
import { Modal } from './modal';
import { toast } from './toast';

type Row = {
  id: string; docNo: string; revision: number; docDate: string; status: string; stage: string | null; kind: string | null; convertState: string;
  partyName: string | null; refNo: string | null; subject: string | null; dueDate: string | null; grandTotal: string; balanceDue: string; isAiDrafted: boolean;
  machine: { serialNumber: string | null } | null;
};

const TABS = [
  { key: '', label: 'All' }, { key: 'DRAFT', label: 'Draft' }, { key: 'SUBMITTED', label: 'Awaiting approval' },
  { key: 'APPROVED', label: 'Approved' }, { key: 'CLOSED', label: 'Closed' }, { key: 'CANCELLED', label: 'Cancelled' },
];

/** List screen for any document type: status tabs, search, dates, Excel, bulk approve, row actions, keyboard. */
export function DocList({ type }: { type: string }) {
  const def = DOC_TYPES[type]!;
  const form = DOC_FORMS[type]!;
  const router = useRouter();
  const { can } = useCompany();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: Row[]; meta: { total: number; pageCount: number } } | null>(null);
  const [error, setError] = useState('');
  const [sel, setSel] = useState(0);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sendModal, setSendModal] = useState<{ row: Row; channel: 'EMAIL' | 'WHATSAPP' } | null>(null);
  const [cancelRow, setCancelRow] = useState<Row | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const canCreate = can(`${def.module}:create`);
  const canEdit = can(`${def.module}:edit`);
  const canApprove = can(`${def.module}:approve`);
  const canCancel = can(`${def.module}:delete`) || canApprove;
  const money = form.tax || ['RCPT', 'PAY', 'SD', 'EXP', 'JV', 'AMC'].includes(type);

  const load = useCallback(async () => {
    try {
      setError('');
      const r = await api<{ items: Row[]; meta: { total: number; pageCount: number } }>(`/docs/${type}${qs({ status, search, from, to, page, pageSize: 50 })}`);
      setData(r);
      setSel(0);
    } catch (e) { setError((e as Error).message); }
  }, [type, status, search, from, to, page]);

  useEffect(() => { const t = setTimeout(load, search ? 250 : 0); return () => clearTimeout(t); }, [load, search]);

  useHotkeys({ F3: () => canCreate && router.push(`${def.route}/new`) });

  const items = data?.items ?? [];
  const bulkApprove = async () => {
    const r = await api<{ results: { ok: boolean; error?: string }[] }>(`/docs/${type}/bulk`, { method: 'POST', body: JSON.stringify({ ids: [...checked], action: 'approve' }) });
    const ok = r.results.filter((x) => x.ok).length;
    toast.ok(`${ok} approved${r.results.length - ok ? `, ${r.results.length - ok} failed: ${r.results.find((x) => !x.ok)?.error}` : ''}`);
    setChecked(new Set());
    void load();
  };

  const rowAction = async (row: Row, action: 'submit' | 'approve' | 'cancel', reason?: string) => {
    setBusyId(row.id);
    try {
      const r = await api<{ status: string }>(`/docs/${type}/${row.id}/${action}`, { method: 'POST', body: JSON.stringify(reason ? { reason } : {}) });
      if (action === 'submit' && r.status === 'APPROVED') toast.ok(`${row.docNo} submitted and approved`);
      else toast.ok(`${row.docNo} ${action === 'submit' ? 'submitted' : action === 'approve' ? 'approved' : 'cancelled'}`);
      setCancelRow(null);
      setCancelReason('');
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const duplicateRow = async (row: Row) => {
    setBusyId(row.id);
    try {
      const r = await api<{ id: string }>(`/docs/${type}/${row.id}/duplicate`, { method: 'POST', body: '{}' });
      toast.ok(`Copied ${row.docNo} to a new draft`);
      router.push(`${def.route}/${r.id}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const canSendRow = (r: Row) =>
    form.party !== 'none' &&
    (['APPROVED', 'CLOSED'].includes(r.status) || (r.status === 'SUBMITTED' && ['QTN', 'PI', 'SQ', 'RQ'].includes(type)));

  const colSpan = 6 + (canApprove ? 1 : 0) + (form.party !== 'none' ? 1 : 0) + (money ? 1 : 0) + (['TI', 'PB'].includes(type) ? 1 : 0);

  return (
    <div onKeyDown={(e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
      if (e.key === 'Enter' && items[sel]) router.push(`${def.route}/${items[sel]!.id}`);
    }} tabIndex={-1} className="outline-none">
      <PageHeader
        title={`${def.label}s`.replace(/ys$/, 'ies').replace(/ss$/, 'ses')}
        sub={data ? `${data.meta.total} records` : null}
        actions={<>
          {checked.size && canApprove ? <Btn kind="primary" onClick={bulkApprove}>Approve {checked.size}</Btn> : null}
          <Btn kind="ghost" onClick={load} aria-label="Refresh"><RefreshCw className="h-3.5 w-3.5" /></Btn>
          {can(`${def.module}:export`) ? <Btn onClick={() => apiDownload(`/docs/${type}/export.xlsx${qs({ status, search, from, to })}`).catch((e) => toast.error(e.message))}><Download className="h-3.5 w-3.5" />Excel</Btn> : null}
          {canCreate ? <Btn kind="primary" hint="F3" onClick={() => router.push(`${def.route}/new`)}><Plus className="h-3.5 w-3.5" />New</Btn> : null}
        </>}
      />
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-white px-4 py-2">
        <div className="flex flex-wrap gap-1">
          {TABS.map((t) => (
            <button key={t.key} type="button" onClick={() => { setStatus(t.key); setPage(1); }} className={`rounded px-2.5 py-1 text-xs font-medium ${status === t.key ? 'bg-[var(--navy)] text-white' : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'}`}>{t.label}</button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <DateIn value={from} onChange={(v) => { setFrom(v); setPage(1); }} className="w-32" aria-label="From date" />
          <DateIn value={to} onChange={(v) => { setTo(v); setPage(1); }} className="w-32" aria-label="To date" />
          <TextIn value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="No., party, ref, serial…" className="w-56" aria-label="Search" />
        </div>
      </div>
      <div className="p-4">
        <ErrorNote>{error}</ErrorNote>
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">
              <tr>
                {canApprove ? <th className="w-8 px-2 py-2"><input type="checkbox" aria-label="Select all" checked={!!items.length && items.filter((i) => i.status === 'SUBMITTED').every((i) => checked.has(i.id)) && checked.size > 0} onChange={(e) => setChecked(e.target.checked ? new Set(items.filter((i) => i.status === 'SUBMITTED').map((i) => i.id)) : new Set())} /></th> : null}
                <th className="px-3 py-2">No.</th>
                <th className="px-3 py-2">Date</th>
                {form.party !== 'none' ? <th className="px-3 py-2">{form.party === 'vendor' ? 'Vendor' : 'Customer'}</th> : null}
                <th className="px-3 py-2">Details</th>
                <th className="px-3 py-2">Status</th>
                {money ? <th className="px-3 py-2 text-right">Amount</th> : null}
                {['TI', 'PB'].includes(type) ? <th className="px-3 py-2 text-right">Balance</th> : null}
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data && !items.length ? <tr><td colSpan={colSpan}><Empty>No {def.label.toLowerCase()}s yet{canCreate ? ' — press F3 to create one.' : '.'}</Empty></td></tr> : null}
              {items.map((r, i) => {
                const busy = busyId === r.id;
                return (
                  <tr key={r.id} className={`border-t border-[var(--border)] ${i === sel ? 'bg-[var(--surface-muted)]' : 'hover:bg-[var(--surface)]'}`} onMouseEnter={() => setSel(i)}>
                    {canApprove ? <td className="px-2"><input type="checkbox" disabled={r.status !== 'SUBMITTED'} checked={checked.has(r.id)} onChange={(e) => { const n = new Set(checked); if (e.target.checked) n.add(r.id); else n.delete(r.id); setChecked(n); }} aria-label={`Select ${r.docNo}`} /></td> : null}
                    <td className="whitespace-nowrap px-3 py-1.5">
                      <Link href={`${def.route}/${r.id}`} className="font-medium text-[var(--navy)] hover:underline">{r.revision ? `${r.docNo}-R${r.revision}` : r.docNo}</Link>
                      {r.isAiDrafted ? <Sparkles className="ml-1 inline h-3 w-3 text-violet-500" aria-label="AI drafted" /> : null}
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-[var(--ink-muted)]">{dmy(r.docDate)}</td>
                    {form.party !== 'none' ? <td className="max-w-[16rem] truncate px-3 py-1.5">{r.partyName}</td> : null}
                    <td className="max-w-[20rem] truncate px-3 py-1.5 text-[var(--ink-muted)]">{[r.kind, r.machine?.serialNumber, r.subject, r.refNo].filter(Boolean).join(' · ')}</td>
                    <td className="px-3 py-1.5"><StatusBadge status={r.status} stage={r.stage} />{r.convertState === 'PARTIAL' ? <span className="ml-1 text-[10px] text-amber-700">part-converted</span> : null}</td>
                    {money ? <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">{inr(r.grandTotal)}</td> : null}
                    {['TI', 'PB'].includes(type) ? <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">{r.status === 'APPROVED' ? inr(r.balanceDue) : ''}</td> : null}
                    <td className="whitespace-nowrap px-3 py-1.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {r.status === 'DRAFT' && (canEdit || canCreate) ? (
                          <Btn size="xs" kind="secondary" disabled={busy} onClick={() => void rowAction(r, 'submit')} title="Submit for approval">
                            <Send className="h-3 w-3" />Submit
                          </Btn>
                        ) : null}
                        {r.status === 'SUBMITTED' && canApprove ? (
                          <Btn size="xs" kind="primary" disabled={busy} onClick={() => void rowAction(r, 'approve')} title="Approve">
                            <Check className="h-3 w-3" />Approve
                          </Btn>
                        ) : null}
                        <Btn size="xs" kind="ghost" onClick={() => router.push(`${def.route}/${r.id}`)} title="Open">
                          <Eye className="h-3.5 w-3.5" />
                        </Btn>
                        <Btn size="xs" kind="ghost" onClick={() => apiDownload(`/docs/${type}/${r.id}/pdf`, { open: true }).catch((e) => toast.error(e.message))} title="Print / PDF">
                          <Printer className="h-3.5 w-3.5" />
                        </Btn>
                        {canSendRow(r) ? (
                          <>
                            <Btn size="xs" kind="ghost" onClick={() => setSendModal({ row: r, channel: 'EMAIL' })} title="Send via E-mail">
                              <Mail className="h-3.5 w-3.5" />
                            </Btn>
                            <Btn size="xs" kind="ghost" onClick={() => setSendModal({ row: r, channel: 'WHATSAPP' })} title="Send via WhatsApp" className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800">
                              <MessageCircle className="h-3.5 w-3.5" />
                            </Btn>
                          </>
                        ) : null}
                        {canCreate ? (
                          <Btn size="xs" kind="ghost" disabled={busy} onClick={() => void duplicateRow(r)} title="Copy to new draft">
                            <Copy className="h-3.5 w-3.5" />
                          </Btn>
                        ) : null}
                        {canCancel && !['CANCELLED', 'CLOSED'].includes(r.status) ? (
                          <Btn size="xs" kind="ghost" disabled={busy} onClick={() => { setCancelRow(r); setCancelReason(''); }} title="Cancel document" className="text-red-600 hover:bg-red-50 hover:text-red-700">
                            <XCircle className="h-3.5 w-3.5" />
                          </Btn>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {data && data.meta.pageCount > 1 ? (
          <div className="mt-3 flex items-center justify-end gap-2 text-xs text-[var(--ink-muted)]">
            <Btn size="xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn>
            <span>Page {page} of {data.meta.pageCount}</span>
            <Btn size="xs" disabled={page >= data.meta.pageCount} onClick={() => setPage(page + 1)}>Next</Btn>
          </div>
        ) : null}
      </div>
      {sendModal ? <SendDocModal type={type} id={sendModal.row.id} initialChannel={sendModal.channel} onClose={() => setSendModal(null)} /> : null}
      {cancelRow ? (
        <Modal
          title={`Cancel ${cancelRow.docNo}`}
          onClose={() => setCancelRow(null)}
          footer={<>
            <Btn onClick={() => setCancelRow(null)}>Back</Btn>
            <Btn kind="danger" disabled={cancelReason.trim().length < 5 || busyId === cancelRow.id} onClick={() => void rowAction(cancelRow, 'cancel', cancelReason.trim())}>Confirm cancel</Btn>
          </>}
        >
          <p className="mb-2 text-sm text-[var(--ink-muted)]">Cancelling reverses stock and accounts posted by this document. It cannot be undone.</p>
          <Field label="Reason (at least 5 characters)" required>
            <TextArea autoFocus value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
          </Field>
        </Modal>
      ) : null}
    </div>
  );
}
