'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CloudOff, RefreshCw, Wifi } from 'lucide-react';
import { api } from '@/lib/api';
import { readQueue, writeQueue, type QueuedDraft } from '@/lib/offline-queue';

let syncing = false;

export async function syncOfflineQueue() {
  if (syncing || typeof navigator === 'undefined' || !navigator.onLine) return;
  const queue = readQueue();
  if (!queue.some((q) => q.status === 'PENDING' || q.status === 'FAILED')) return;
  syncing = true;
  try {
    const next: QueuedDraft[] = [];
    for (const item of readQueue()) {
      if (item.status === 'SYNCED' || item.status === 'CONFLICT') { next.push(item); continue; }
      try {
        const r = await api<{ status: string; docId: string | null; href: string | null; docNo?: string; duplicate?: boolean; message?: string }>('/sync/drafts', {
          method: 'POST',
          body: JSON.stringify({ operationId: item.operationId, docType: item.docType, input: item.input }),
        });
        if (r.status === 'SYNCED') next.push({ ...item, status: 'SYNCED', href: r.href, docNo: r.docNo, message: r.duplicate ? 'Already received earlier' : 'Saved as a draft' });
        else if (r.status === 'NEEDS_INPUT') next.push({ ...item, status: 'CONFLICT', href: r.href, message: r.message ?? 'Saved on the server for completion' });
        else next.push({ ...item, status: 'FAILED', message: `Server status: ${r.status}` });
      } catch (e) {
        const status = (e as Error & { statusCode?: number }).statusCode;
        next.push({ ...item, status: status === 403 || status === 400 ? 'CONFLICT' : 'FAILED', message: (e as Error).message });
        if (!status) break;
      }
    }
    const current = readQueue();
    const merged = current.map((c) => next.find((n) => n.operationId === c.operationId) ?? c);
    writeQueue(merged);
    localStorage.setItem('sumesh_last_sync', new Date().toISOString());
  } finally {
    syncing = false;
    window.dispatchEvent(new Event('sumesh-offline-queue'));
  }
}

export function ConnectionStatus() {
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);
  const refresh = useCallback(() => {
    setOnline(navigator.onLine);
    setPending(readQueue().filter((q) => q.status !== 'SYNCED').length);
  }, []);
  useEffect(() => {
    refresh();
    const up = () => { refresh(); void syncOfflineQueue().then(refresh); };
    window.addEventListener('online', up);
    window.addEventListener('offline', refresh);
    window.addEventListener('sumesh-offline-queue', refresh);
    if (navigator.onLine) void syncOfflineQueue().then(refresh);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', refresh);
      window.removeEventListener('sumesh-offline-queue', refresh);
    };
  }, [refresh]);
  return (
    <Link
      href="/sync"
      title={online ? 'Online. Open synchronisation status.' : 'Offline. Drafts stay on this device until the connection returns.'}
      className={`flex h-8 items-center gap-1 rounded border px-2 text-[11px] font-medium ${online ? 'border-[var(--border)] text-teal-700' : 'border-amber-300 bg-amber-50 text-amber-800'}`}
    >
      {online ? <Wifi className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
      <span className="hidden sm:inline">{online ? 'Online' : 'Offline'}</span>
      {pending ? <span className="flex items-center gap-0.5 rounded bg-amber-100 px-1 text-amber-900"><RefreshCw className="h-3 w-3" />{pending}</span> : null}
    </Link>
  );
}
