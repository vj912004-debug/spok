'use client';

export type QueuedDraft = {
  operationId: string;
  docType: string;
  input: Record<string, unknown>;
  queuedAt: string;
  status: 'PENDING' | 'FAILED' | 'SYNCED' | 'CONFLICT';
  /** CONFLICT means the server kept the entry as a saved draft that needs missing details. */
  message?: string;
  href?: string | null;
  docNo?: string;
};

const KEY = 'sumesh_offline_queue';
export const OFFLINE_TYPES = [
  { code: 'SVR', label: 'Service visit report' },
  { code: 'ST', label: 'Service ticket' },
  { code: 'IQC', label: 'Incoming inspection' },
  { code: 'QTN', label: 'Quotation' },
  { code: 'SQ', label: 'Service quotation' },
  { code: 'OTR', label: 'Oil test report' },
];

export function readQueue(): QueuedDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as QueuedDraft[]) : [];
  } catch {
    return [];
  }
}

export function writeQueue(items: QueuedDraft[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('sumesh-offline-queue'));
}

export function newOperationId() {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().replace(/-/g, '') : `${Date.now()}${Math.random().toString(16).slice(2)}`;
  return `off_${rand}`.slice(0, 80);
}

export function enqueueDraft(docType: string, input: Record<string, unknown>) {
  if (!OFFLINE_TYPES.some((t) => t.code === docType)) throw new Error('This document type cannot be queued offline.');
  const item: QueuedDraft = { operationId: newOperationId(), docType, input, queuedAt: new Date().toISOString(), status: 'PENDING' };
  writeQueue([item, ...readQueue()]);
  return item;
}
