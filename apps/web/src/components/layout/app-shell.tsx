'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Settings, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, hasPermission } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading) {
    return (
      <div
        id="session-gate"
        className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm text-[var(--ink-muted)]"
      >
        Checking session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm text-[var(--ink-muted)]">
        Redirecting to sign in…
      </div>
    );
  }

  return (
    <div id="__erp-root" className="flex min-h-screen flex-col bg-[var(--surface)]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-white px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/assistant" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--navy)] text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-[var(--ink)]">Sumesh AI Assistant</span>
          </Link>
          <nav className="ml-2 flex items-center gap-1">
            <Link
              href="/assistant"
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                pathname === '/assistant'
                  ? 'bg-[var(--navy)] text-white'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              Assistant
            </Link>
            {hasPermission('roles:view') ? (
              <Link
                href="/settings/ai"
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  pathname === '/settings/ai'
                    ? 'bg-[var(--navy)] text-white'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                <Settings className="h-3.5 w-3.5" /> AI Settings
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-[var(--ink-muted)] sm:inline">
            {[user.firstName, user.lastName].filter(Boolean).join(' ') || user.email}
          </span>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
