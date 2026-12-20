'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useHotkeys } from '@/hooks/use-hotkeys';

/** Dialog that owns Esc while open. */
export function Modal({ title, children, footer, onClose, wide }: { title: string; children: ReactNode; footer?: ReactNode; onClose: () => void; wide?: boolean }) {
  useHotkeys({ Escape: onClose });
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center overflow-y-auto bg-black/30 p-4 pt-[8vh]" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-lg border border-[var(--border)] bg-white shadow-2xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center border-b border-[var(--border)] px-4 py-2.5">
          <h2 className="text-sm font-semibold text-[var(--ink)]">{title}</h2>
          <button type="button" onClick={onClose} className="ml-auto rounded p-1 text-[var(--ink-faint)] hover:bg-[var(--surface-muted)]" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-4">{children}</div>
        {footer ? <div className="flex justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">{footer}</div> : null}
      </div>
    </div>
  );
}
