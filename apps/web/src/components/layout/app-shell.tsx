'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2, ChevronDown, Cog, Database, Factory, Handshake, Home, KeyRound, LogOut, Menu as MenuIcon, PanelLeftClose,
  PencilRuler, Search, Settings, ShoppingCart, Truck, Users, Wallet, Warehouse, Wrench,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { CompanyProvider, useCompany } from '@/lib/company';
import { MENU } from '@/lib/menu';
import { CommandPalette } from '@/components/erp/command-palette';
import { ToastHost } from '@/components/erp/toast';
import { NotificationBell } from '@/components/erp/engage';
import { useHotkeys } from '@/hooks/use-hotkeys';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  home: Home, database: Database, cog: Cog, handshake: Handshake, drafting: PencilRuler, cart: ShoppingCart, warehouse: Warehouse,
  factory: Factory, truck: Truck, key: KeyRound, wrench: Wrench, wallet: Wallet, settings: Settings, users: Users,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, user, router]);
  if (loading || !user) {
    return <div id="session-gate" className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm text-[var(--ink-muted)]">{loading ? 'Checking session…' : 'Redirecting to sign in…'}</div>;
  }
  return (
    <CompanyProvider>
      <Shell>{children}</Shell>
    </CompanyProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { ctx, error, switchCompany, can } = useCompany();
  const pathname = usePathname();
  const [palette, setPalette] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const activeGroup = MENU.find((g) => g.items.some((i) => pathname === i.href || pathname.startsWith(i.href + '/')))?.key ?? 'home';
  const [open, setOpen] = useState<Record<string, boolean>>({ [activeGroup]: true });
  useEffect(() => { setOpen((o) => ({ ...o, [activeGroup]: true })); setMobile(false); }, [activeGroup, pathname]);
  useEffect(() => { setCollapsed(localStorage.getItem('sumesh_menu_collapsed') === '1'); }, []);

  useHotkeys({ 'mod+k': () => setPalette(true) });

  const groups = MENU.map((g) => ({ ...g, items: g.items.filter((i) => !i.perm || can(i.perm)) })).filter((g) => g.items.length);

  const sidebar = (
    <nav className="flex h-full flex-col" aria-label="Main menu">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-white/10 px-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-white/15 text-[11px] font-bold text-white">SP</span>
        {!collapsed ? <span className="truncate text-sm font-semibold text-white">Sumesh ERP</span> : null}
        <button type="button" onClick={() => { const v = !collapsed; setCollapsed(v); localStorage.setItem('sumesh_menu_collapsed', v ? '1' : '0'); }} className="ml-auto hidden rounded p-1 text-white/60 hover:bg-white/10 hover:text-white lg:block" aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}>
          <PanelLeftClose className={`h-4 w-4 transition ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto py-2 text-[13px]">
        {groups.map((g) => {
          const Icon = ICONS[g.icon] ?? Home;
          const isOpen = !!open[g.key];
          return (
            <div key={g.key} className="px-2">
              <button
                type="button"
                title={collapsed ? g.label : undefined}
                onClick={() => (collapsed ? (setCollapsed(false), setOpen({ [g.key]: true })) : setOpen((o) => ({ ...o, [g.key]: !o[g.key] })))}
                className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left font-medium ${g.key === activeGroup ? 'text-white' : 'text-white/75 hover:text-white'} hover:bg-white/10`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed ? <><span className="flex-1 truncate">{g.label}</span><ChevronDown className={`h-3.5 w-3.5 opacity-60 transition ${isOpen ? '' : '-rotate-90'}`} /></> : null}
              </button>
              {!collapsed && isOpen ? (
                <ul className="mb-1 ml-4 border-l border-white/10 pl-2">
                  {g.items.map((i) => {
                    const active = pathname === i.href || pathname.startsWith(i.href + '/');
                    return (
                      <li key={i.href}>
                        <Link href={i.href} className={`block truncate rounded px-2 py-1 ${active ? 'bg-white/15 font-medium text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>{i.label}</Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
    </nav>
  );

  return (
    <div id="__erp-root" className="flex h-screen overflow-hidden bg-[var(--surface)]">
      <aside className={`hidden shrink-0 bg-[var(--navy-deep)] transition-[width] lg:block ${collapsed ? 'w-14' : 'w-60'}`}>{sidebar}</aside>
      {mobile ? (
        <div className="fixed inset-0 z-[var(--z-sidebar)] lg:hidden" onClick={() => setMobile(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <aside className="relative h-full w-64 bg-[var(--navy-deep)]" onClick={(e) => e.stopPropagation()}>{sidebar}</aside>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-[var(--border)] bg-white px-3">
          <button type="button" className="rounded p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><MenuIcon className="h-5 w-5" /></button>
          <button type="button" onClick={() => setPalette(true)} className="flex h-8 w-full max-w-md items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 text-left text-xs text-[var(--ink-faint)] hover:border-[var(--ink-faint)]">
            <Search className="h-3.5 w-3.5" /><span className="flex-1 truncate">Search screens, customers, serials, document nos…</span>
            <kbd className="hidden rounded border border-[var(--border)] bg-white px-1.5 font-mono text-[10px] sm:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-2">
            {ctx ? (
              <label className="flex items-center gap-1.5 rounded border border-[var(--border)] px-2 py-1 text-xs" title={`GSTIN ${ctx.company.gstin}`}>
                <Building2 className="h-3.5 w-3.5 text-[var(--navy)]" />
                <select
                  aria-label="Company"
                  value={ctx.company.id}
                  onChange={(e) => switchCompany(e.target.value)}
                  className="max-w-[14rem] bg-transparent font-medium text-[var(--ink)] outline-none"
                >
                  {ctx.companies.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.gstin}</option>)}
                </select>
                {ctx.fy ? <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">FY {ctx.fy.code}</span> : null}
              </label>
            ) : null}
            <NotificationBell />
            <span className="hidden text-xs text-[var(--ink-muted)] md:inline">{[user?.firstName, user?.lastName].filter(Boolean).join(' ')}</span>
            <button type="button" onClick={() => void logout()} className="rounded p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]" aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          {error ? <div className="m-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : ctx ? children : <div className="p-6 text-sm text-[var(--ink-muted)]">Loading…</div>}
        </main>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <ToastHost />
    </div>
  );
}
