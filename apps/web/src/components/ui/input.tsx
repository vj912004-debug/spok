'use client';

import { clsx } from 'clsx';
import type { InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export function Input({ className, label, error, id, ...props }: Props) {
  const inputId = id || props.name;
  return (
    <label className="flex w-full flex-col gap-1.5 text-sm">
      {label ? <span className="font-medium text-[var(--ink)]">{label}</span> : null}
      <input
        id={inputId}
        className={clsx(
          'h-10 rounded-md border border-[var(--border)] bg-white px-3 text-[var(--ink)] shadow-sm outline-none transition placeholder:text-[var(--ink-faint)] focus:border-[var(--navy)] focus:ring-2 focus:ring-[var(--navy-soft)]',
          error && 'border-red-500 focus:border-red-500 focus:ring-red-100',
          className,
        )}
        {...props}
      />
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </label>
  );
}
