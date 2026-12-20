'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronsUpDown, X } from 'lucide-react';
import { api, qs } from '@/lib/api';

export type LookupHit = { id: string; label: string; sub?: string; extra?: Record<string, unknown> };

/**
 * Searchable picker for any reference (customer, vendor, item, machine, site, store, user…).
 * Type to search, ↑↓ Enter to pick, Esc to close. `display` is the label for the current value.
 */
export function Picker({
  kind, value, display, onChange, placeholder, disabled, error, params, autoFocus, compact,
}: {
  kind: string;
  value: string | null | undefined;
  display?: string | null;
  onChange: (id: string | null, hit: LookupHit | null) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  params?: Record<string, string | undefined>;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<LookupHit[]>([]);
  const [sel, setSel] = useState(0);
  const [label, setLabel] = useState(display ?? '');
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { setLabel(display ?? ''); }, [display, value]);

  useEffect(() => {
    if (!open) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      api<LookupHit[]>(`/lookup/${kind}${qs({ q, ...params })}`, { signal: ctl.signal }).then((r) => { setHits(r); setSel(0); }).catch(() => undefined);
    }, 150);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, open, kind, JSON.stringify(params)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const pick = (h: LookupHit | null) => {
    onChange(h?.id ?? null, h);
    setLabel(h?.label ?? '');
    setOpen(false);
    setQ('');
  };

  return (
    <div ref={box} className="relative">
      <div className={`flex items-center rounded border bg-white ${error ? 'border-red-400' : 'border-[var(--border)]'} ${disabled ? 'bg-[var(--surface)]' : 'focus-within:border-[var(--navy)] focus-within:ring-2 focus-within:ring-[var(--navy-soft)]'}`}>
        <input
          ref={input}
          disabled={disabled}
          autoFocus={autoFocus}
          value={open ? q : label}
          placeholder={placeholder ?? 'Search…'}
          onFocus={() => { if (!disabled) { setOpen(true); setQ(''); } }}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onKeyDown={(e) => {
            if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) { setOpen(true); return; }
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(hits.length - 1, s + 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
            else if (e.key === 'Enter' && open && hits[sel]) { e.preventDefault(); pick(hits[sel]!); }
            else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); }
            else if (e.key === 'Tab' && open && q && hits[sel]) pick(hits[sel]!);
          }}
          className={`${compact ? 'h-7 text-xs' : 'h-8 text-[13px]'} min-w-0 flex-1 bg-transparent px-2 text-[var(--ink)] outline-none placeholder:text-[var(--ink-faint)]`}
          role="combobox"
          aria-expanded={open}
        />
        {value && !disabled ? (
          <button type="button" tabIndex={-1} onClick={() => pick(null)} className="px-1 text-[var(--ink-faint)] hover:text-[var(--ink)]" aria-label="Clear"><X className="h-3.5 w-3.5" /></button>
        ) : (
          <ChevronsUpDown className="mr-1.5 h-3.5 w-3.5 text-[var(--ink-faint)]" />
        )}
      </div>
      {open ? (
        <ul className="absolute left-0 z-[var(--z-dropdown)] mt-1 max-h-64 w-full min-w-[16rem] overflow-y-auto rounded border border-[var(--border)] bg-white py-1 shadow-lg" role="listbox">
          {hits.length === 0 ? <li className="px-3 py-2 text-xs text-[var(--ink-muted)]">No matches</li> : null}
          {hits.map((h, i) => (
            <li key={h.id}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(h)} onMouseEnter={() => setSel(i)} className={`block w-full px-3 py-1.5 text-left ${i === sel ? 'bg-[var(--surface-muted)]' : ''}`}>
                <span className="block truncate text-[13px] text-[var(--ink)]">{h.label}</span>
                {h.sub ? <span className="block truncate text-[11px] text-[var(--ink-muted)]">{h.sub}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
