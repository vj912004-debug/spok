import { clsx } from 'clsx';

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}) {
  return (
    <span
      className={clsx(
        'inline-flex shrink-0 items-center rounded px-2 py-0.5 text-xs font-medium',
        tone === 'neutral' && 'bg-slate-100 text-slate-700',
        tone === 'success' && 'bg-emerald-50 text-emerald-700',
        tone === 'warning' && 'bg-amber-50 text-amber-800',
        tone === 'danger' && 'bg-red-50 text-red-700',
        tone === 'info' && 'bg-sky-50 text-sky-800',
      )}
    >
      {children}
    </span>
  );
}
