'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

type Toast = { id: number; kind: 'ok' | 'error' | 'info'; text: string };
let push: ((t: Omit<Toast, 'id'>) => void) | null = null;
let seq = 0;

export const toast = {
  ok: (text: string) => push?.({ kind: 'ok', text }),
  error: (text: string) => push?.({ kind: 'error', text }),
  info: (text: string) => push?.({ kind: 'info', text }),
};

export function ToastHost() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    push = (t) => {
      const id = ++seq;
      setItems((x) => [...x.slice(-3), { ...t, id }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), t.kind === 'error' ? 7000 : 3500);
    };
    return () => { push = null; };
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[var(--z-toast)] flex w-80 flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`pointer-events-auto flex items-start gap-2 rounded-md border bg-white p-3 text-sm shadow-lg ${t.kind === 'error' ? 'border-red-200' : 'border-[var(--border)]'}`}>
          {t.kind === 'error' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
          <span className="flex-1 text-[var(--ink)]">{t.text}</span>
          <button type="button" onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))} aria-label="Dismiss"><X className="h-3.5 w-3.5 text-[var(--ink-faint)]" /></button>
        </div>
      ))}
    </div>
  );
}
