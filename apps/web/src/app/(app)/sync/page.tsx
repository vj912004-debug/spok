'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextArea, TextIn } from '@/components/erp/kit';
import { syncOfflineQueue } from '@/components/erp/connection-status';
import { enqueueDraft, OFFLINE_TYPES, readQueue, writeQueue, type QueuedDraft } from '@/lib/offline-queue';
import { toast } from '@/components/erp/toast';
import { Picker } from '@/components/erp/picker';

type ServerStatus = { lastSyncedAt: string | null; synced: number; failed: number; items: { id: string; operationId: string; docType: string; docId: string | null; status: string; message: string | null; createdAt: string }[] };

export default function SyncPage() {
  const [queue, setQueue] = useState<QueuedDraft[]>([]);
  const [server, setServer] = useState<ServerStatus | null>(null);
  const [online, setOnline] = useState(true);
  const [type, setType] = useState('SVR');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [customer, setCustomer] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setQueue(readQueue());
    setOnline(navigator.onLine);
    api<ServerStatus>('/sync/status').then(setServer).catch(() => setServer(null));
  }, []);
  useEffect(() => {
    load();
    window.addEventListener('sumesh-offline-queue', load);
    window.addEventListener('online', load);
    window.addEventListener('offline', load);
    return () => {
      window.removeEventListener('sumesh-offline-queue', load);
      window.removeEventListener('online', load);
      window.removeEventListener('offline', load);
    };
  }, [load]);

  const queueDraft = () => {
    if (!details.trim()) { setError('Enter the details to keep in the draft.'); return; }
    setError('');
    const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
    const fields: Record<string, unknown> = type === 'ST'
      ? { complaint: `${subject ? `${subject}: ` : ''}${details}`, kind: 'BREAKDOWN' }
      : { notes: `${subject ? `${subject}: ` : ''}${details}`, subject: subject || undefined };
    enqueueDraft(type, { docDate: today, customerId: customer || undefined, fields: { ...fields, source: type === 'ST' ? 'CALL' : undefined } });
    setSubject(''); setDetails('');
    toast.ok('Draft saved on this device');
    if (navigator.onLine) void syncOfflineQueue();
  };

  const pending = queue.filter((q) => q.status === 'PENDING').length;
  const failed = queue.filter((q) => q.status === 'FAILED').length;
  const conflicts = queue.filter((q) => q.status === 'CONFLICT').length;
  const last = typeof window !== 'undefined' ? localStorage.getItem('sumesh_last_sync') : null;

  return (
    <>
      <PageHeader title="Offline synchronisation" sub="Offline entries are uploaded as drafts. Financial postings, stock confirmation and rental reservations are confirmed only on the server." actions={<Btn disabled={busy || !online} onClick={() => { setBusy(true); void syncOfflineQueue().finally(() => { setBusy(false); load(); }); }}>Synchronise now</Btn>} />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ['Connection', online ? 'Online' : 'Offline'],
            ['Last synchronised', last ? new Date(last).toLocaleString('en-IN') : server?.lastSyncedAt ? new Date(server.lastSyncedAt).toLocaleString('en-IN') : 'Not yet'],
            ['Pending on device', String(pending)],
            ['Failed', String(failed)],
            ['Needs review', String(conflicts)],
          ].map(([k, v]) => <div key={k} className="rounded-md border border-[var(--border)] bg-white p-3"><div className="text-xs text-[var(--ink-muted)]">{k}</div><div className="mt-1 text-lg font-semibold">{v}</div></div>)}
        </div>
        <Panel title="Capture an offline draft">
          <p className="mb-2 text-xs text-[var(--ink-muted)]">Permitted types: {OFFLINE_TYPES.map((t) => t.label).join(', ')}. Each entry gets a unique operation ID, so a repeated upload does not create a second draft. Add the customer and other details on the draft after it reaches the server.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Document type"><SelectIn value={type} onChange={(e) => setType(e.target.value)} options={OFFLINE_TYPES.map((t) => ({ value: t.code, label: t.label }))} /></Field>
            <Field label="Customer"><Picker kind="customer" value={customer} onChange={(v) => setCustomer(v)} placeholder="Customer" /></Field>
            <Field label="Subject"><TextIn value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
            <Field label="Details" required span={3}><TextArea value={details} onChange={(e) => setDetails(e.target.value)} /></Field>
          </div>
          <div className="mt-3"><Btn kind="primary" onClick={queueDraft}>Save on this device</Btn></div>
        </Panel>
        <Panel title="Queue on this device" actions={queue.some((q) => q.status === 'SYNCED') ? <Btn size="xs" onClick={() => writeQueue(readQueue().filter((q) => q.status !== 'SYNCED'))}>Clear synchronised</Btn> : null}>
          {!queue.length ? <Empty>Nothing is queued on this device.</Empty> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Queued</th><th>Type</th><th>Operation ID</th><th>Status</th><th>Result</th></tr></thead>
              <tbody>
                {queue.map((q) => (
                  <tr key={q.operationId} className="border-b border-[var(--border)]">
                    <td className="py-1.5">{new Date(q.queuedAt).toLocaleString('en-IN')}</td>
                    <td>{OFFLINE_TYPES.find((t) => t.code === q.docType)?.label ?? q.docType}</td>
                    <td className="font-mono text-xs">{q.operationId}</td>
                    <td>{q.status === 'CONFLICT' ? 'Needs input' : q.status.toLowerCase()}</td>
                    <td>{q.href ? <Link className="text-[var(--navy)] hover:underline" href={q.href}>{q.docNo ?? 'Open draft'}</Link> : q.message ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <Panel title="Server synchronisation log">
          {!server?.items.length ? <Empty>No synchronised operations recorded for your account.</Empty> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Time</th><th>Type</th><th>Status</th><th>Message</th></tr></thead>
              <tbody>{server.items.map((i) => <tr key={i.id} className="border-b border-[var(--border)]"><td className="py-1.5">{new Date(i.createdAt).toLocaleString('en-IN')}</td><td>{i.docType}</td><td>{i.status.toLowerCase()}</td><td>{i.message ?? ''}</td></tr>)}</tbody>
            </table>
          )}
        </Panel>
      </div>
    </>
  );
}
