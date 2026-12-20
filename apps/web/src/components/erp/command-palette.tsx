'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, CornerDownLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { MENU } from '@/lib/menu';
import { useCompany } from '@/lib/company';
import { useHotkeys } from '@/hooks/use-hotkeys';

type Hit = { kind: string; id: string; title: string; subtitle?: string; href: string };

/** Ctrl+K: jump to any screen, or find any customer, item, machine serial or document number. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [sel, setSel] = useState(0);
  const router = useRouter();
  const { can } = useCompany();
  const input = useRef<HTMLInputElement>(null);

  useHotkeys(open ? { Escape: onClose } : {});

  useEffect(() => {
    if (open) { setQ(''); setHits([]); setSel(0); setTimeout(() => input.current?.focus(), 10); }
  }, [open]);

  const screens = useMemo(() => {
    const all = MENU.flatMap((g) => g.items.filter((i) => !i.perm || can(i.perm)).map((i) => ({ kind: 'Screen', id: i.href, title: i.label, subtitle: g.label, href: i.href })));
    const t = q.trim().toLowerCase();
    if (!t) return all.slice(0, 8);
    return all.filter((s) => s.title.toLowerCase().includes(t) || s.subtitle.toLowerCase().includes(t) || (t.startsWith('new ') && s.title.toLowerCase().includes(t.slice(4)))).slice(0, 6)
      .map((s) => (t.startsWith('new ') && !s.href.startsWith('/settings') ? { ...s, title: `New ${s.title}`, href: `${s.href}/new` } : s));
  }, [q, can]);

  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) { setHits([]); return; }
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      api<{ kind: string; label: string; sub?: string | null; href: string }[]>(`/search?q=${encodeURIComponent(t)}`, { signal: ctl.signal })
        .then((r) => setHits(r.map((x) => ({ kind: x.kind, id: x.href, title: x.label, subtitle: x.sub ?? undefined, href: x.href }))))
        .catch(() => undefined);
    }, 180);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [q]);

  const items = [...screens, ...hits];
  const go = (h: Hit) => { onClose(); router.push(h.href); };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center bg-black/30 p-4 pt-[12vh]" onMouseDown={onClose}>
      <div className="w-full max-w-xl overflow-hidden rounded-lg border border-[var(--border)] bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-3">
          <Search className="h-4 w-4 text-[var(--ink-faint)]" />
          <input
            ref={input}
            autoFocus
            value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              if (e.key === 'Enter' && items[sel]) go(items[sel]!);
            }}
            placeholder="Screen, customer, serial no., document no.…  (try “new quotation”)"
            className="h-12 flex-1 bg-transparent text-sm outline-none"
            aria-label="Search"
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto py-1" role="listbox">
          {items.length === 0 ? <li className="px-4 py-6 text-center text-sm text-[var(--ink-muted)]">Nothing found</li> : null}
          {items.map((h, i) => (
            <li key={`${h.kind}:${h.id}:${i}`} role="option" aria-selected={i === sel}>
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onClick={() => go(h)}
                className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm ${i === sel ? 'bg-[var(--surface-muted)]' : ''}`}
              >
                <span className="w-20 shrink-0 text-[11px] font-medium uppercase tracking-wide text-[var(--ink-faint)]">{h.kind}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-[var(--ink)]">{h.title}</span>
                  {h.subtitle ? <span className="block truncate text-xs text-[var(--ink-muted)]">{h.subtitle}</span> : null}
                </span>
                {i === sel ? <CornerDownLeft className="h-3.5 w-3.5 text-[var(--ink-faint)]" /> : null}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-4 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-[11px] text-[var(--ink-muted)]">
          <span>↑↓ move</span><span>Enter open</span><span>Esc close</span><span className="ml-auto">F2 save · F3 new · F9 convert</span>
        </div>
      </div>
    </div>
  );
}
