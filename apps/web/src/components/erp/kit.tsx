'use client';

import Link from 'next/link';
import { clsx } from 'clsx';
import { formatIndianNumber, formatDate, STATUS_LABEL } from '@sumesh/domain';
import { useEffect, useRef, useState, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { CalendarDays } from 'lucide-react';

export const inr = (v: unknown, digits = 2) => (v === null || v === undefined || v === '' ? '' : `₹${formatIndianNumber(String(v), digits)}`);
export const num = (v: unknown, digits = 2) => (v === null || v === undefined || v === '' ? '' : formatIndianNumber(String(v), digits));
export const dmy = (v: unknown) => (v ? formatDate(String(v).slice(0, 10)) : '');

export function PageHeader({ title, sub, crumbs, actions }: { title: ReactNode; sub?: ReactNode; crumbs?: { label: string; href?: string }[]; actions?: ReactNode }) {
  return (
    <div className="sticky top-0 z-[var(--z-topbar)] border-b border-[var(--border)] bg-white/95 px-4 py-2.5 backdrop-blur">
      {crumbs?.length ? (
        <div className="mb-0.5 flex items-center gap-1 text-[11px] text-[var(--ink-faint)]">
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 ? <span>/</span> : null}
              {c.href ? <Link href={c.href} className="hover:text-[var(--navy)]">{c.label}</Link> : <span>{c.label}</span>}
            </span>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--ink)]">{title}</h1>
        {sub ? <div className="text-xs text-[var(--ink-muted)]">{sub}</div> : null}
        {actions ? <div className="ml-auto flex flex-wrap items-center gap-1.5">{actions}</div> : null}
      </div>
    </div>
  );
}

export function Btn({ children, kind = 'secondary', size = 'sm', className, hint, ...p }: { kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'xs' | 'sm'; hint?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...p}
      title={p.title ?? hint}
      className={clsx(
        'inline-flex items-center gap-1.5 rounded font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-8 px-3 text-xs' : 'h-7 px-2 text-[11px]',
        kind === 'primary' && 'bg-[var(--navy)] text-white hover:bg-[var(--navy-deep)]',
        kind === 'secondary' && 'border border-[var(--border)] bg-white text-[var(--ink)] hover:bg-[var(--surface-muted)]',
        kind === 'ghost' && 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]',
        kind === 'danger' && 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
        className,
      )}
    >
      {children}
      {hint ? <kbd className="ml-0.5 rounded bg-black/10 px-1 font-mono text-[9px] opacity-70">{hint}</kbd> : null}
    </button>
  );
}

const STATUS_TONE: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-700', SUBMITTED: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200', APPROVED: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  CLOSED: 'bg-sky-50 text-sky-800', CANCELLED: 'bg-red-50 text-red-700 line-through', REVISED: 'bg-slate-100 text-slate-500',
};
export function StatusBadge({ status, stage }: { status: string; stage?: string | null }) {
  const label = stage === 'REVISED' ? 'Revised' : STATUS_LABEL[status as keyof typeof STATUS_LABEL] ?? status;
  return <span className={clsx('inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium', STATUS_TONE[stage === 'REVISED' ? 'REVISED' : status] ?? STATUS_TONE.DRAFT)}>{label}</span>;
}

export function Field({ label, required, error, help, children, span = 1, className }: { label: string; required?: boolean; error?: string; help?: string; children: ReactNode; span?: number; className?: string }) {
  return (
    <label className={clsx('flex min-w-0 flex-col gap-1 text-xs', span === 2 && 'sm:col-span-2', span === 3 && 'sm:col-span-3', span >= 4 && 'sm:col-span-2 lg:col-span-4', className)}>
      <span className="font-medium text-[var(--ink-muted)]">{label}{required ? <span className="text-red-600"> *</span> : null}</span>
      {children}
      {error ? <span className="text-[11px] text-red-600">{error}</span> : help ? <span className="text-[11px] text-[var(--ink-faint)]">{help}</span> : null}
    </label>
  );
}

const inputCls = (error?: boolean) => clsx(
  'h-8 w-full rounded border bg-white px-2 text-[13px] text-[var(--ink)] outline-none transition placeholder:text-[var(--ink-faint)] focus:border-[var(--navy)] focus:ring-2 focus:ring-[var(--navy-soft)] disabled:bg-[var(--surface)] disabled:text-[var(--ink-muted)]',
  error ? 'border-red-400' : 'border-[var(--border)]',
);
export function TextIn({ error, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return <input {...p} className={clsx(inputCls(error), className)} />;
}
export function SelectIn({ error, className, options, placeholder, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean; options: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <select {...p} className={clsx(inputCls(error), className)}>
      <option value="">{placeholder ?? '—'}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
export function TextArea({ error, className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }) {
  return <textarea rows={3} {...p} className={clsx(inputCls(error), 'h-auto py-1.5', className)} />;
}

export function Panel({ title, children, actions, className }: { title?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={clsx('rounded-md border border-[var(--border)] bg-white', className)}>
      {title ? (
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">{title}</h2>
          {actions ? <div className="ml-auto flex items-center gap-1">{actions}</div> : null}
        </div>
      ) : null}
      <div className="p-3">{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]">{children}</div>;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return children ? <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{children}</div> : null;
}

/**
 * Date field in DD-MM-YYYY whatever the browser locale. Value in and out is ISO (YYYY-MM-DD) or ''.
 * Accepts typing 05-04-2026, 5/4/26, 050426; the calendar button opens the native picker.
 */
export function DateIn({ value, onChange, disabled, error, className, ...p }: { value: string | null | undefined; onChange: (iso: string) => void; disabled?: boolean; error?: boolean; className?: string; 'aria-label'?: string }) {
  const iso = (value ?? '').slice(0, 10);
  const shown = iso ? `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}` : '';
  const [text, setText] = useState(shown);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => { setText(shown); }, [shown]);
  const commit = (t: string) => {
    const s = t.trim();
    if (!s) { onChange(''); return; }
    const m = /^(\d{1,2})[-/. ]?(\d{1,2})[-/. ]?(\d{2}|\d{4})$/.exec(s);
    if (!m) { setText(shown); return; }
    const d = Number(m[1]); const mo = Number(m[2]); let y = Number(m[3]);
    if (y < 100) y += 2000;
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCDate() !== d || dt.getUTCMonth() !== mo - 1) { setText(shown); return; }
    onChange(dt.toISOString().slice(0, 10));
  };
  return (
    <div className={clsx('relative flex', className)}>
      <input
        value={text}
        disabled={disabled}
        placeholder="DD-MM-YYYY"
        inputMode="numeric"
        aria-label={p['aria-label']}
        onChange={(e) => setText(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') commit((e.target as HTMLInputElement).value); }}
        className={clsx(inputCls(error), 'pr-7 tabular-nums')}
      />
      <input ref={picker} type="date" tabIndex={-1} aria-hidden value={iso} onChange={(e) => onChange(e.target.value)} className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0" />
      {!disabled ? (
        <button type="button" tabIndex={-1} aria-label="Open calendar" onClick={() => picker.current?.showPicker?.()} className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--ink-faint)] hover:text-[var(--ink)]">
          <CalendarDays className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
