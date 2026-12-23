'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3, BookOpen, Bot, Building2, CalendarCheck, CheckSquare, ChevronDown, ClipboardCheck, Cog, Factory, Handshake, Home,
  KeyRound, LayoutDashboard, LogOut, Mail, Menu as MenuIcon, Moon, PanelLeftClose, Plug, Plus, Search, Settings,
  Shield, ShoppingCart, Sparkles, Sun, Truck, UserRound, Users, Wallet, Warehouse, Wrench,
} from 'lucide-react';
import { DOC_TYPE_LIST } from '@sumesh/domain';
import { useAuth } from '@/lib/auth';
import { CompanyProvider, useCompany } from '@/lib/company';
import { MENU } from '@/lib/menu';
import { CommandPalette } from '@/components/erp/command-palette';
import { ToastHost } from '@/components/erp/toast';
import { NotificationBell } from '@/components/erp/engage';
import { ConnectionStatus } from '@/components/erp/connection-status';
import { AiAssistantPanel } from '@/components/ai/ai-assistant-panel';
import { FloatingAiButton } from '@/components/ai/floating-ai-button';
import { useHotkeys } from '@/hooks/use-hotkeys';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  home: LayoutDashboard, workspace: Home, handshake: Handshake, sales: BookOpen, cart: ShoppingCart, warehouse: Warehouse,
  drafting: Cog, factory: Factory, quality: ClipboardCheck, key: KeyRound, wrench: Wrench, truck: Truck, wallet: Wallet,
  users: Users, tasks: CheckSquare, mail: Mail, reports: BarChart3, ai: Sparkles, bot: Bot, integrations: Plug, admin: Shield, settings: Settings,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const portal = !!(user?.customerId || user?.vendorId);
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/login');
    else if (portal) router.replace('/portal');
  }, [loading, user, portal, router]);
  if (loading || !user || portal) {
    return <div id="session-gate" className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm text-[var(--ink-muted)]">{loading ? 'Checking session…' : portal ? 'Opening your portal…' : 'Redirecting to sign in…'}</div>;
  }
  return (
    <CompanyProvider>
      <Shell>{children}</Shell>
    </CompanyProvider>
  );
}

function QuickCreate({ can }: { can: (perm: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const options = [
    ...DOC_TYPE_LIST.filter((d) => ['LEAD', 'ENQ', 'QTN', 'SO', 'PI', 'IND', 'PO', 'GRN', 'JC', 'RQ', 'ST', 'SQ', 'TI', 'RCPT', 'PAY'].includes(d.code)).map((d) => ({ label: d.label, href: `${d.route}/new`, perm: `${d.module}:create` })),
    { label: 'Customer', href: '/masters/customers/new', perm: 'customers:create' },
    { label: 'Task', href: '/tasks?new=1', perm: '' },
  ].filter((o) => !o.perm || can(o.perm));
  if (!options.length) return null;
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex h-8 items-center gap-1 rounded bg-teal-700 px-2.5 text-xs font-medium text-white hover:bg-teal-800" aria-haspopup="menu" aria-expanded={open}>
        <Plus className="h-4 w-4" /><span className="hidden md:inline">Create</span>
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 z-[var(--z-dropdown)] mt-1 grid w-64 grid-cols-2 gap-0.5 rounded-md border border-[var(--border)] bg-white p-1 shadow-lg">
          {options.map((o) => (
            <Link key={o.href} role="menuitem" href={o.href} onClick={() => setOpen(false)} className="rounded px-2 py-1.5 text-xs text-[var(--ink)] hover:bg-[var(--surface-muted)]">{o.label}</Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { ctx, error, switchCompany, can } = useCompany();
  const pathname = usePathname();
  const [palette, setPalette] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(false);
  const [ai, setAi] = useState(false);
  const activeGroup = MENU.find((g) => g.items.some((i) => pathname === i.href || pathname.startsWith(i.href + '/')))?.key ?? 'dashboard';
  const [open, setOpen] = useState<Record<string, boolean>>({ [activeGroup]: true });
  useEffect(() => { setOpen((o) => ({ ...o, [activeGroup]: true })); setMobile(false); }, [activeGroup, pathname]);
  useEffect(() => {
    setCollapsed(localStorage.getItem('sumesh_menu_collapsed') === '1');
    const saved = localStorage.getItem('sumesh_theme') === 'dark';
    setDark(saved);
    document.documentElement.dataset.theme = saved ? 'dark' : 'light';
  }, []);

  useHotkeys({ 'mod+k': () => setPalette(true) });

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    localStorage.setItem('sumesh_theme', next ? 'dark' : 'light');
  };

  const groups = MENU.map((g) => ({ ...g, items: g.items.filter((i) => !i.perm || can(i.perm)) })).filter((g) => g.items.length);
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase() || 'U';

  const sidebar = (
    <nav className="flex h-full flex-col" aria-label="Main menu">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-white/10 px-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-teal-500 text-[11px] font-bold text-white">SP</span>
        {!collapsed ? (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[13px] font-semibold text-white">Sumesh Petroleum</span>
            <span className="block truncate text-[10px] uppercase tracking-wider text-teal-200">ERP 360° AI</span>
          </span>
        ) : null}
        <button type="button" onClick={() => { const v = !collapsed; setCollapsed(v); localStorage.setItem('sumesh_menu_collapsed', v ? '1' : '0'); }} className="ml-auto hidden rounded p-1 text-white/60 hover:bg-white/10 hover:text-white lg:block" aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}>
          <PanelLeftClose className={`h-4 w-4 transition ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto py-2 text-[13px]">
        {groups.map((g) => {
          const Icon = ICONS[g.icon] ?? Home;
          const isOpen = !!open[g.key];
          if (g.items.length === 1 && ['dashboard', 'tasks'].includes(g.key)) {
            const item = g.items[0]!;
            const active = pathname === item.href;
            return (
              <div key={g.key} className="px-2">
                <Link href={item.href} title={collapsed ? g.label : undefined} className={`flex items-center gap-2 rounded px-2 py-1.5 font-medium ${active ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'}`}>
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed ? <span className="truncate">{g.label}</span> : null}
                </Link>
              </div>
            );
          }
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
                    const active = pathname === i.href || (i.href !== '/workspace' && pathname.startsWith(i.href + '/'));
                    return (
                      <li key={`${g.key}:${i.href}:${i.label}`}>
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
        <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-[var(--border)] bg-white px-3 py-1 lg:h-12 lg:flex-nowrap lg:py-0">
          <button type="button" className="rounded p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><MenuIcon className="h-5 w-5" /></button>
          <button type="button" onClick={() => setPalette(true)} className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 text-left text-xs text-[var(--ink-faint)] hover:border-[var(--ink-faint)] lg:w-full lg:max-w-md">
            <Search className="h-3.5 w-3.5 shrink-0" /><span className="flex-1 truncate">Search screens, customers, serials, document nos…</span>
            <kbd className="hidden rounded border border-[var(--border)] bg-white px-1.5 font-mono text-[10px] sm:inline">Ctrl K</kbd>
          </button>
          <div className="order-last flex w-full min-w-0 items-center gap-1 lg:order-none lg:ml-auto lg:w-auto lg:gap-1.5">
            {ctx ? (
              <label className="relative flex min-w-0 flex-1 items-center gap-1 rounded border border-[var(--border)] px-1.5 py-1 text-xs lg:flex-none lg:gap-1.5 lg:px-2" title={`GSTIN ${ctx.company.gstin}`}>
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--navy)]" />
                <span className="font-medium text-[var(--ink)] sm:hidden" aria-hidden="true">{ctx.company.code}</span>
                <select aria-label="Company" value={ctx.company.id} onChange={(e) => switchCompany(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 sm:static sm:max-w-[11rem] sm:bg-transparent sm:font-medium sm:text-[var(--ink)] sm:opacity-100 sm:outline-none">
                  {ctx.companies.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.gstin}</option>)}
                </select>
                {ctx.fy ? <span className="shrink-0 rounded bg-[var(--surface-muted)] px-1 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]" title="Financial year"><span className="hidden sm:inline">FY </span>{ctx.fy.code}</span> : null}
              </label>
            ) : null}
            <div className="flex shrink-0 items-center gap-0.5 lg:gap-1.5">
            <QuickCreate can={can} />
            <Link href="/approvals" className="rounded p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]" title="Pending approvals" aria-label="Pending approvals"><CalendarCheck className="h-4 w-4" /></Link>
            <NotificationBell />
            {can('ai:view') ? (
              <button type="button" onClick={() => setAi((v) => !v)} className={`rounded p-1.5 hover:bg-[var(--surface-muted)] ${ai ? 'bg-teal-50 text-teal-700' : 'text-[var(--ink-muted)]'}`} title="AI assistant panel" aria-label="AI assistant panel" aria-pressed={ai}><Sparkles className="h-4 w-4" /></button>
            ) : null}
            <ConnectionStatus />
            <button type="button" onClick={toggleTheme} className="rounded p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]" title={dark ? 'Switch to light mode' : 'Switch to dark mode'} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <span className="hidden items-center gap-1.5 pl-1 sm:flex" title={user?.email}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--navy)] text-[10px] font-semibold text-white">{initials || <UserRound className="h-3.5 w-3.5" />}</span>
              <span className="hidden text-xs text-[var(--ink-muted)] xl:inline">{[user?.firstName, user?.lastName].filter(Boolean).join(' ')}</span>
            </span>
            <button type="button" onClick={() => void logout()} className="rounded p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]" aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>
            </div>
          </div>
        </header>
        <div className="flex min-h-0 flex-1">
          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            {error ? <div className="m-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : ctx ? children : <div className="p-6 text-sm text-[var(--ink-muted)]">Loading…</div>}
          </main>
          {ai ? (
            <aside className="hidden w-[380px] shrink-0 overflow-hidden border-l border-[var(--border)] bg-white lg:block" aria-label="AI assistant">
              <AiAssistantPanel open={ai} onClose={() => setAi(false)} pathname={pathname} inline />
            </aside>
          ) : null}
        </div>
      </div>
      {ai ? (
        <div className="fixed inset-0 z-[var(--z-modal)] bg-black/30 lg:hidden" onClick={() => setAi(false)}>
          <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white" onClick={(e) => e.stopPropagation()}>
            <AiAssistantPanel open={ai} onClose={() => setAi(false)} pathname={pathname} />
          </div>
        </div>
      ) : null}
      {can('ai:view') && !ai ? <FloatingAiButton onClick={() => setAi(true)} /> : null}
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <ToastHost />
    </div>
  );
}
