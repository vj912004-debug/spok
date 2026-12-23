'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Bell, CheckCheck, ExternalLink, Info, Mail, MessageCircle, OctagonAlert, QrCode, RefreshCw, Send, Unplug } from 'lucide-react';
import { api, apiDownload } from '@/lib/api';
import { Btn, Field, TextArea, TextIn, dmy } from './kit';
import { Modal } from './modal';
import { toast } from './toast';

export type Note = { id: string; title: string; body: string | null; href: string | null; module: string | null; category: string; priority: string; readAt: string | null; createdAt: string };
export type Alert = { key: string; level: 'critical' | 'warning' | 'info'; title: string; detail: string; count: number; href: string };

export const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : dmy(iso);
};

/** Top-bar bell: unread count polled every minute, latest ten in a drop-down. */
export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Note[] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const poll = useCallback(() => { api<{ unread: number }>('/notifications/count').then((r) => setUnread(r.unread)).catch(() => undefined); }, []);
  useEffect(() => { poll(); const t = setInterval(poll, 60_000); return () => clearInterval(t); }, [poll]);
  useEffect(() => {
    if (!open) return;
    api<{ items: Note[]; unread: number }>('/notifications?take=10').then((r) => { setItems(r.items); setUnread(r.unread); }).catch(() => setItems([]));
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const openNote = async (n: Note) => {
    if (!n.readAt) await api(`/notifications/${n.id}/read`, { method: 'POST' }).catch(() => undefined);
    setOpen(false); poll();
    router.push(n.href || '/notifications');
  };
  const readAll = async () => { await api('/notifications/read-all', { method: 'POST' }); setUnread(0); setItems((x) => x?.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) ?? null); };
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="relative rounded p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]" aria-label={`Notifications${mounted && unread ? `, ${unread} unread` : ''}`} title="Notifications">
        <Bell className="h-4 w-4" />
        {mounted && unread ? <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-4 text-white">{unread > 99 ? '99+' : unread}</span> : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-9 z-[var(--z-modal)] w-80 rounded-md border border-[var(--border)] bg-white shadow-xl">
          <div className="flex items-center border-b border-[var(--border)] px-3 py-2 text-xs">
            <span className="font-semibold">Notifications</span>
            {unread ? <button type="button" onClick={() => void readAll()} className="ml-auto flex items-center gap-1 text-[var(--navy)] hover:underline"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button> : null}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items === null ? <li className="p-3 text-xs text-[var(--ink-muted)]">Loading…</li> : items.length ? items.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => void openNote(n)} className={`block w-full border-b border-[var(--border)] px-3 py-2 text-left hover:bg-[var(--surface)] ${n.readAt ? '' : 'bg-blue-50/50'}`}>
                  <div className="flex items-start gap-2">
                    {n.readAt ? null : <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--navy)]" aria-label="unread" />}
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium">{n.title}</div>
                      {n.body ? <div className="line-clamp-2 whitespace-pre-line text-xs text-[var(--ink-muted)]">{n.body}</div> : null}
                      <div className="mt-0.5 text-[11px] text-[var(--ink-faint)]">{ago(n.createdAt)}</div>
                    </div>
                  </div>
                </button>
              </li>
            )) : <li className="p-3 text-xs text-[var(--ink-muted)]">You are all caught up.</li>}
          </ul>
          <Link href="/notifications" onClick={() => setOpen(false)} className="block px-3 py-2 text-center text-xs text-[var(--navy)] hover:underline">Open inbox</Link>
        </div>
      ) : null}
    </div>
  );
}

const LEVEL = {
  critical: { icon: OctagonAlert, cls: 'text-red-700', label: 'Critical' },
  warning: { icon: AlertTriangle, cls: 'text-amber-700', label: 'Needs attention' },
  info: { icon: Info, cls: 'text-[var(--navy)]', label: 'For information' },
} as const;

/** Smart alerts: each with an icon and a label, so the level never depends on colour alone. */
export function AlertList({ alerts }: { alerts: Alert[] }) {
  if (!alerts.length) return <p className="text-sm text-[var(--ink-muted)]">Nothing needs attention right now.</p>;
  return (
    <ul className="divide-y divide-[var(--border)]">
      {alerts.map((a) => {
        const L = LEVEL[a.level];
        return (
          <li key={a.key}>
            <Link href={a.href} className="flex items-start gap-2 py-2 hover:bg-[var(--surface)]">
              <L.icon className={`mt-0.5 h-4 w-4 shrink-0 ${L.cls}`} aria-label={L.label} />
              <div className="min-w-0"><div className="text-[13px] font-medium">{a.title}</div><div className="text-xs text-[var(--ink-muted)]">{a.detail}</div></div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

type RecipientContact = {
  key: string;
  name: string;
  sub: string | null;
  email: string | null;
  phone: string | null;
  source: 'party' | 'whatsapp' | 'recent' | 'customer' | 'vendor' | 'staff';
  lastAt?: string | null;
};

type SendInfo = {
  email: string; phone: string; contacts: { name: string; email: string | null; mobile: string | null }[];
  directory?: RecipientContact[];
  emailMsg: { subject: string; body: string }; whatsappMsg: { subject: string; body: string };
  modes: { email: string; whatsapp: string };
  history: { id: string; channel: string; title: string; status: string; error: string | null; createdAt: string }[];
};

const SOURCE_BADGE: Record<RecipientContact['source'], { label: string; cls: string }> = {
  party: { label: 'Party', cls: 'bg-blue-50 text-blue-700' },
  whatsapp: { label: 'WhatsApp', cls: 'bg-emerald-50 text-emerald-700' },
  recent: { label: 'Recent', cls: 'bg-violet-50 text-violet-700' },
  customer: { label: 'Customer', cls: 'bg-slate-100 text-slate-700' },
  vendor: { label: 'Vendor', cls: 'bg-amber-50 text-amber-800' },
  staff: { label: 'Staff', cls: 'bg-slate-100 text-slate-600' },
};

/** Send an approved document by e-mail or WhatsApp with its PDF. A person reviews and clicks Send; nothing goes out by itself. */
export function SendDocModal({ type, id, initialChannel = 'EMAIL', onClose }: { type: string; id: string; initialChannel?: 'EMAIL' | 'WHATSAPP'; onClose: () => void }) {
  const [info, setInfo] = useState<SendInfo | null>(null);
  const [error, setError] = useState('');
  const [channel, setChannel] = useState<'EMAIL' | 'WHATSAPP'>(initialChannel);
  const [to, setTo] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [attachPdf, setAttachPdf] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [syncingContacts, setSyncingContacts] = useState(false);
  const [showSmtpSetup, setShowSmtpSetup] = useState(false);
  const [smtpQuick, setSmtpQuick] = useState({ host: 'smtp.gmail.com', port: '587', secure: false, user: '', pass: '', from: '' });
  const loadInfo = useCallback(async () => {
    try {
      const r = await api<SendInfo>(`/send/${type}/${id}`);
      setInfo(r);
      setChannel(initialChannel);
      const defaultTo = initialChannel === 'WHATSAPP' ? r.phone : r.email;
      setTo(defaultTo);
      setSubject(r.emailMsg.subject);
      setMessage(initialChannel === 'WHATSAPP' ? r.whatsappMsg.body : r.emailMsg.body);
      if (defaultTo) {
        const hit = (r.directory ?? []).find((d) =>
          initialChannel === 'WHATSAPP'
            ? d.phone?.replace(/\D/g, '').slice(-10) === defaultTo.replace(/\D/g, '').slice(-10)
            : d.email?.toLowerCase() === defaultTo.toLowerCase(),
        );
        if (hit) setSelectedName(hit.name);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [type, id, initialChannel]);
  useEffect(() => {
    void loadInfo();
  }, [loadInfo]);
  const syncWhatsappContacts = async () => {
    setSyncingContacts(true);
    setError('');
    try {
      const res = await api<{ count: number }>('/integrations/whatsapp/sync-contacts', { method: 'POST', body: '{}' });
      await loadInfo();
      toast.ok(`Synced ${res.count} WhatsApp contact(s)`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSyncingContacts(false);
    }
  };
  const pick = (c: 'EMAIL' | 'WHATSAPP') => {
    if (!info) return;
    setChannel(c); setConfirm(false); setContactSearch('');
    const nextTo = c === 'EMAIL' ? info.email : info.phone;
    setTo(nextTo);
    setMessage(c === 'EMAIL' ? info.emailMsg.body : info.whatsappMsg.body);
    const hit = nextTo
      ? (info.directory ?? []).find((d) =>
          c === 'WHATSAPP'
            ? d.phone?.replace(/\D/g, '').slice(-10) === nextTo.replace(/\D/g, '').slice(-10)
            : d.email?.toLowerCase() === nextTo.toLowerCase(),
        )
      : undefined;
    setSelectedName(hit?.name ?? null);
  };
  const mode = info ? (channel === 'EMAIL' ? info.modes.email : info.modes.whatsapp) : '';
  const isServerConfigured = (channel === 'EMAIL' && mode === 'smtp') || (channel === 'WHATSAPP' && mode === 'whatsapp');

  const directory: RecipientContact[] = info ? (info.directory ?? info.contacts.map((c, i): RecipientContact => ({
    key: `c-${i}`,
    name: c.name,
    sub: null,
    email: c.email,
    phone: c.mobile,
    source: 'party',
    lastAt: null,
  }))) : [];
  const q = contactSearch.trim().toLowerCase();
  const visibleContacts = directory.filter((d) => {
    const val = channel === 'EMAIL' ? d.email : d.phone;
    if (!val) return false;
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      (d.sub ?? '').toLowerCase().includes(q) ||
      val.toLowerCase().includes(q)
    );
  });
  const chooseRecipient = (d: RecipientContact) => {
    const val = (channel === 'EMAIL' ? d.email : d.phone) ?? '';
    setTo(val);
    setSelectedName(d.name);
    setConfirm(false);
  };

  const saveQuickSmtp = async () => {
    if (!smtpQuick.host.trim() || !smtpQuick.user.trim()) {
      setError('Enter SMTP host and email address.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await api<{ smtpVerified?: boolean; smtpError?: string }>('/integrations/config', {
        method: 'PUT',
        body: JSON.stringify({
          smtp: {
            host: smtpQuick.host.trim(),
            port: Number(smtpQuick.port) || 587,
            secure: smtpQuick.secure,
            user: smtpQuick.user.trim(),
            from: smtpQuick.from.trim() || smtpQuick.user.trim(),
            ...(smtpQuick.pass ? { pass: smtpQuick.pass } : {}),
          },
        }),
      });
      await loadInfo();
      if (res.smtpVerified === false) {
        setError(`SMTP saved, but verification failed: ${res.smtpError ?? 'Check email and App password'}`);
      } else {
        setShowSmtpSetup(false);
        toast.ok('Email (SMTP) connected — PDFs will now send & auto-attach automatically!');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const send = async (deliveryMethod: 'AUTO' | 'WA_WEB' | 'MAILTO' | 'GMAIL_WEB' | 'OUTLOOK_WEB' = 'AUTO') => {
    if (deliveryMethod === 'AUTO' && !confirm) { setConfirm(true); return; }
    setBusy(true); setError('');
    try {
      if (deliveryMethod !== 'AUTO' && attachPdf) {
        await apiDownload(`/docs/${type}/${id}/pdf`).catch(() => undefined);
      }
      const r = await api<{ to: string[]; mode: string; waUrl?: string; mailtoUrl?: string; gmailUrl?: string; outlookUrl?: string }>(`/send/${type}/${id}`, {
        method: 'POST',
        body: JSON.stringify({ channel, to, cc: channel === 'EMAIL' ? cc : undefined, subject, message, attachPdf, deliveryMethod }),
      });
      if (r.waUrl) {
        window.open(r.waUrl, '_blank', 'noopener');
        toast.ok(`Opened WhatsApp for ${r.to.join(', ')}${attachPdf ? ' (PDF downloaded to attach)' : ''}`);
      } else if (r.gmailUrl) {
        window.open(r.gmailUrl, '_blank', 'noopener');
        toast.ok(`Opened Gmail compose for ${r.to.join(', ')}${attachPdf ? ' (PDF downloaded — drag or attach to email)' : ''}`);
      } else if (r.outlookUrl) {
        window.open(r.outlookUrl, '_blank', 'noopener');
        toast.ok(`Opened Outlook compose for ${r.to.join(', ')}${attachPdf ? ' (PDF downloaded — attach to email)' : ''}`);
      } else if (r.mailtoUrl) {
        window.location.href = r.mailtoUrl;
        toast.ok(`Opened email draft for ${r.to.join(', ')}${attachPdf ? ' (PDF downloaded to attach)' : ''}`);
      } else {
        toast.ok(`Sent to ${r.to.join(', ')}${r.mode === 'sandbox' ? ' (sandbox — nothing left the server)' : ''}`);
      }
      onClose();
    } catch (e) { setError((e as Error).message); setConfirm(false); } finally { setBusy(false); }
  };

  return (
    <Modal title="Send document" onClose={onClose} wide footer={<>
      <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
      {channel === 'WHATSAPP' && !isServerConfigured ? (
        <Btn kind="primary" onClick={() => void send('WA_WEB')} disabled={!info || busy || !to.trim() || !message.trim()}>
          <ExternalLink className="h-3.5 w-3.5" />Send via WhatsApp Web
        </Btn>
      ) : null}
      {channel === 'EMAIL' && !isServerConfigured ? (
        <>
          <Btn kind="primary" onClick={() => void send('GMAIL_WEB')} disabled={!info || busy || !to.trim() || !message.trim()}>
            <ExternalLink className="h-3.5 w-3.5" />Send via Gmail
          </Btn>
          <Btn kind="secondary" onClick={() => void send('MAILTO')} disabled={!info || busy || !to.trim() || !message.trim()} title="Open in system Email app (Apple Mail / Outlook)">
            <Mail className="h-3.5 w-3.5" />Email App
          </Btn>
        </>
      ) : null}
      {isServerConfigured ? (
        <Btn kind="primary" onClick={() => void send('AUTO')} disabled={!info || busy || !to.trim() || !message.trim()}>{confirm ? `Yes, send to ${to}` : 'Send…'}</Btn>
      ) : (
        <Btn kind="ghost" onClick={() => void send('AUTO')} disabled={!info || busy || !to.trim() || !message.trim()} title="Log as sandbox test without delivering">{confirm ? 'Confirm sandbox log' : 'Sandbox log'}</Btn>
      )}
    </>}>
      {error ? <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div> : null}
      {info ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Channel">
            {(['EMAIL', 'WHATSAPP'] as const).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={channel === c} onClick={() => pick(c)} className={`flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs ${channel === c ? 'border-[var(--navy)] bg-blue-50 font-medium text-[var(--navy)]' : 'border-[var(--border)]'}`}>
                {c === 'EMAIL' ? <Mail className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}{c === 'EMAIL' ? 'E-mail' : 'WhatsApp'}
              </button>
            ))}
            {isServerConfigured ? (
              <span className="ml-auto rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                {channel === 'EMAIL' ? 'SMTP connected · auto-attaches PDF' : 'WhatsApp connected · auto-attaches PDF'}
              </span>
            ) : (
              <span className="ml-auto flex items-center gap-2 rounded bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800">
                <span>{channel === 'EMAIL' ? 'SMTP not connected' : 'WhatsApp not connected'}</span>
                {channel === 'EMAIL' ? (
                  <button type="button" onClick={() => setShowSmtpSetup((s) => !s)} className="font-medium underline">
                    {showSmtpSetup ? 'Hide setup' : 'Connect SMTP →'}
                  </button>
                ) : (
                  <Link href="/integrations" onClick={onClose} className="font-medium underline">Configure →</Link>
                )}
              </span>
            )}
          </div>
          {channel === 'EMAIL' && !isServerConfigured && showSmtpSetup ? (
            <div className="space-y-2.5 rounded-md border border-blue-200 bg-blue-50/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--navy)]">Connect Email (SMTP) to send directly with PDF attachment</span>
                <div className="flex flex-wrap gap-1">
                  {EMAIL_PRESETS.map((pr) => (
                    <Btn key={pr.label} size="xs" kind="ghost" onClick={() => setSmtpQuick((p) => ({ ...p, host: pr.host, port: pr.port, secure: pr.secure }))}>{pr.label}</Btn>
                  ))}
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                <Field label="SMTP host"><TextIn value={smtpQuick.host} onChange={(e) => setSmtpQuick((p) => ({ ...p, host: e.target.value }))} placeholder="smtp.gmail.com" /></Field>
                <Field label="Port"><TextIn value={smtpQuick.port} onChange={(e) => setSmtpQuick((p) => ({ ...p, port: e.target.value.replace(/\D/g, '') }))} placeholder="587" /></Field>
                <Field label="Your email"><TextIn value={smtpQuick.user} onChange={(e) => setSmtpQuick((p) => ({ ...p, user: e.target.value }))} placeholder="you@gmail.com" /></Field>
                <Field label="App password"><TextIn type="password" value={smtpQuick.pass} onChange={(e) => setSmtpQuick((p) => ({ ...p, pass: e.target.value }))} placeholder="16-char password" /></Field>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                <span>For Gmail: enable 2-Step Verification → Google Account → Security → App passwords.</span>
                <Btn size="xs" kind="primary" disabled={busy || !smtpQuick.host.trim() || !smtpQuick.user.trim()} onClick={() => void saveQuickSmtp()}>
                  {busy ? 'Verifying…' : 'Save & Connect SMTP'}
                </Btn>
              </div>
            </div>
          ) : null}
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[var(--ink)]">
                Choose contact by name ({visibleContacts.length})
              </label>
              <div className="flex items-center gap-2">
                {channel === 'WHATSAPP' && isServerConfigured ? (
                  <button
                    type="button"
                    onClick={() => void syncWhatsappContacts()}
                    disabled={syncingContacts}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--navy)] hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${syncingContacts ? 'animate-spin' : ''}`} />
                    {syncingContacts ? 'Syncing…' : 'Sync phone contacts'}
                  </button>
                ) : null}
                {selectedName ? (
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[var(--navy)]">
                    Selected: {selectedName}
                  </span>
                ) : null}
              </div>
            </div>
            <TextIn
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              placeholder={channel === 'WHATSAPP' ? 'Search name, WhatsApp contact, or company…' : 'Search name, company, or email…'}
              aria-label="Search contacts by name"
            />
            <div className="mt-1.5 max-h-44 overflow-y-auto rounded border border-[var(--border)] bg-white divide-y divide-[var(--border)]">
              {visibleContacts.length ? visibleContacts.slice(0, 150).map((d) => {
                const val = (channel === 'EMAIL' ? d.email : d.phone) ?? '';
                const isSelected = selectedName === d.name && to.trim() === val.trim();
                const badge = SOURCE_BADGE[d.source];
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => chooseRecipient(d)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs transition hover:bg-[var(--surface)] ${isSelected ? 'bg-blue-50/80' : ''}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-[var(--ink)]">{d.name}</span>
                        <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${badge.cls}`}>{badge.label}</span>
                      </div>
                      <div className="truncate text-[11px] text-[var(--ink-muted)]">
                        {[d.sub, val, d.lastAt ? dmy(d.lastAt) : null].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    {isSelected ? <span className="shrink-0 text-[11px] font-semibold text-[var(--navy)]">Selected</span> : null}
                  </button>
                );
              }) : (
                <div className="px-3 py-2 text-xs text-[var(--ink-muted)]">
                  {q
                    ? `No contacts match "${contactSearch}". Enter the ${channel === 'EMAIL' ? 'email' : 'number'} below.`
                    : channel === 'WHATSAPP'
                      ? 'No saved WhatsApp or party contacts yet. Connect WhatsApp QR on Dashboard or add customer contacts, or enter a number below.'
                      : 'No saved email contacts found. Enter an email address below.'}
                </div>
              )}
            </div>
          </div>
          <Field label={channel === 'EMAIL' ? 'To (comma-separated)' : 'WhatsApp number'} required>
            <TextIn
              value={to}
              onChange={(e) => { setTo(e.target.value); setSelectedName(null); setConfirm(false); }}
              placeholder={channel === 'EMAIL' ? 'name@company.com' : '98250 12345'}
            />
          </Field>
          {channel === 'EMAIL' ? <>
            <Field label="Cc"><TextIn value={cc} onChange={(e) => setCc(e.target.value)} /></Field>
            <Field label="Subject"><TextIn value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
          </> : null}
          <Field label="Message" required><TextArea rows={6} value={message} onChange={(e) => { setMessage(e.target.value); setConfirm(false); }} /></Field>
          <label className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
            <input type="checkbox" checked={attachPdf} onChange={(e) => setAttachPdf(e.target.checked)} />
            {isServerConfigured ? 'Attach document PDF automatically' : 'Download PDF automatically so you can attach it'}
          </label>
          {info.history.length ? (
            <div>
              <div className="mb-1 text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">Sent before</div>
              <ul className="space-y-0.5 text-xs">{info.history.map((h) => <li key={h.id}>{dmy(h.createdAt)} · {h.title} · <span className={h.status === 'SENT' ? '' : 'text-red-700'}>{h.status === 'SENT' ? 'sent' : `failed: ${h.error}`}</span></li>)}</ul>
            </div>
          ) : null}
        </div>
      ) : !error ? <p className="text-sm text-[var(--ink-muted)]">Loading…</p> : null}
    </Modal>
  );
}

export type Month = { month: string; sales: string; rent: string; service: string };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const lakh = (v: number) => (Math.abs(v) >= 1e7 ? `₹${(v / 1e7).toFixed(v % 1e7 === 0 ? 0 : 1)} Cr` : Math.abs(v) >= 1e5 ? `₹${(v / 1e5).toFixed(v % 1e5 === 0 ? 0 : 1)} L` : `₹${Math.round(v).toLocaleString('en-IN')}`);
const niceMax = (v: number) => { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

/** Monthly billing (taxable, net of credit notes): one series, one hue; hover a column for the split. */
export function MonthlyBars({ months }: { months: Month[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const rows = months.map((m) => ({ ...m, total: Number(m.sales) + Number(m.rent) + Number(m.service) }));
  const max = niceMax(Math.max(...rows.map((r) => r.total), 0));
  const W = 640, H = 200, L = 52, B = 22, T = 16;
  const band = (W - L) / rows.length, bw = Math.min(24, band * 0.6);
  const y = (v: number) => T + (H - T - B) * (1 - Math.max(v, 0) / max);
  const label = (m: string) => `${MON[Number(m.slice(5, 7)) - 1]} ${m.slice(2, 4)}`;
  const last = rows.length - 1;
  return (
    <div>
      <div className="mb-1 flex justify-end"><button type="button" className="text-xs text-[var(--navy)] hover:underline" onClick={() => setTable((t) => !t)}>{table ? 'Show chart' : 'Show as table'}</button></div>
      {table ? (
        <table className="w-full text-[13px]">
          <thead className="text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Month</th><th className="text-right">Sales</th><th className="text-right">Rent</th><th className="text-right">Service / AMC</th><th className="text-right">Total</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.month} className="border-t border-[var(--border)] tabular-nums"><td className="py-1">{label(r.month)}</td><td className="text-right">{lakh(Number(r.sales))}</td><td className="text-right">{lakh(Number(r.rent))}</td><td className="text-right">{lakh(Number(r.service))}</td><td className="text-right font-medium">{lakh(r.total)}</td></tr>)}</tbody>
        </table>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Monthly billing, last 13 months" onMouseLeave={() => setHover(null)}>
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line x1={L} x2={W} y1={y(max * f)} y2={y(max * f)} stroke="#e5e7eb" strokeWidth={1} />
                <text x={L - 6} y={y(max * f) + 3} textAnchor="end" fontSize={10} fill="#6b7280">{lakh(max * f)}</text>
              </g>
            ))}
            {rows.map((r, i) => {
              const x = L + band * i + (band - bw) / 2, top = y(r.total), h = H - B - top;
              const rr = Math.min(4, h);
              return (
                <g key={r.month} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${label(r.month)}: ${lakh(r.total)}`}>
                  <rect x={L + band * i} y={T} width={band} height={H - T - B} fill="transparent" />
                  {h > 0.5 ? <path d={`M${x},${H - B} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + bw - rr} Q${x + bw},${top} ${x + bw},${top + rr} V${H - B} Z`} fill="#257de0" opacity={hover === null || hover === i ? 1 : 0.55} /> : null}
                  <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="#6b7280">{label(r.month)}</text>
                  {i === last && r.total > 0 ? <text x={x + bw / 2} y={top - 4} textAnchor="middle" fontSize={10} fontWeight={600} fill="#111827">{lakh(r.total)}</text> : null}
                </g>
              );
            })}
            <line x1={L} x2={W} y1={H - B} y2={H - B} stroke="#d1d5db" strokeWidth={1} />
          </svg>
          {hover !== null ? (
            <div className="pointer-events-none absolute top-0 rounded border border-[var(--border)] bg-white px-2 py-1.5 text-xs shadow" style={{ left: `${Math.min(((L + band * hover + band / 2) / W) * 100, 75)}%` }}>
              <div className="font-semibold">{label(rows[hover]!.month)} · {lakh(rows[hover]!.total)}</div>
              <div className="text-[var(--ink-muted)]">Sales {lakh(Number(rows[hover]!.sales))} · Rent {lakh(Number(rows[hover]!.rent))} · Service {lakh(Number(rows[hover]!.service))}</div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

type QrResp = {
  channel: string;
  connected: boolean;
  state?: 'disconnected' | 'connecting' | 'qr' | 'connected';
  targetUrl?: string;
  qrDataUrl: string | null;
  phone?: string | null;
  name?: string | null;
  error?: string | null;
  caption: string;
};

type WaLiveStatus = {
  state: 'disconnected' | 'connecting' | 'qr' | 'connected';
  connected: boolean;
  qrDataUrl: string | null;
  phone: string | null;
  name: string | null;
  error: string | null;
};

type PublicIntegrationCfg = {
  smtp: { configured: boolean; host: string; port: number; secure: boolean; user: string; from: string; hasPass: boolean };
  whatsapp: { configured: boolean; cloudApiConfigured: boolean; mode: 'cloud_api' | 'web' | 'none'; apiUrl: string; phoneNumberId: string; hasToken: boolean; businessPhone: string };
};

const EMAIL_PRESETS = [
  { label: 'Gmail', host: 'smtp.gmail.com', port: '465', secure: true },
  { label: 'Zoho Mail', host: 'smtp.zoho.in', port: '465', secure: true },
  { label: 'Microsoft 365', host: 'smtp.office365.com', port: '587', secure: false },
];

/** Dashboard modal to link WhatsApp directly by scanning a real Linked Devices QR (or Cloud API), or connect SMTP Email. */
export function ConnectChannelModal({
  channel,
  canEdit,
  onClose,
  onChanged,
}: {
  channel: 'WHATSAPP' | 'EMAIL';
  canEdit: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [qr, setQr] = useState<QrResp | null>(null);
  const [waLive, setWaLive] = useState<WaLiveStatus | null>(null);
  const [waMode, setWaMode] = useState<'qr' | 'cloud'>('qr');
  const [wa, setWa] = useState({ apiUrl: 'https://graph.facebook.com/v20.0', phoneNumberId: '', apiToken: '', hasToken: false, cloudConfigured: false });
  const [smtp, setSmtp] = useState({ host: '', port: '587', secure: false, user: '', pass: '', from: '', hasPass: false, connected: false });
  const [testTo, setTestTo] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const onChangedRef = useRef(onChanged);
  useEffect(() => { onChangedRef.current = onChanged; }, [onChanged]);

  const loadEmail = useCallback(async (emailOverride?: string) => {
    try {
      const qrPath = `/integrations/connection-qr?channel=email${emailOverride ? `&email=${encodeURIComponent(emailOverride)}` : ''}`;
      const [qrRes, cfgRes] = await Promise.all([
        api<QrResp>(qrPath),
        canEdit ? api<PublicIntegrationCfg>('/integrations/config').catch(() => null) : Promise.resolve(null),
      ]);
      setQr(qrRes);
      if (cfgRes) {
        setSmtp((p) => ({
          ...p,
          host: cfgRes.smtp.host,
          port: String(cfgRes.smtp.port || 587),
          secure: cfgRes.smtp.secure,
          user: cfgRes.smtp.user,
          from: cfgRes.smtp.from,
          hasPass: cfgRes.smtp.hasPass,
          connected: cfgRes.smtp.configured,
          pass: '',
        }));
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [canEdit]);

  useEffect(() => {
    let live = true;
    if (channel === 'EMAIL') {
      Promise.all([
        api<QrResp>('/integrations/connection-qr?channel=email'),
        canEdit ? api<PublicIntegrationCfg>('/integrations/config').catch(() => null) : Promise.resolve(null),
      ])
        .then(([qrRes, cfgRes]) => {
          if (!live) return;
          setQr(qrRes);
          if (cfgRes) {
            setSmtp((p) => ({
              ...p,
              host: cfgRes.smtp.host,
              port: String(cfgRes.smtp.port || 587),
              secure: cfgRes.smtp.secure,
              user: cfgRes.smtp.user,
              from: cfgRes.smtp.from,
              hasPass: cfgRes.smtp.hasPass,
              connected: cfgRes.smtp.configured,
              pass: '',
            }));
          }
        })
        .catch((e) => { if (live) setError((e as Error).message); });
      return () => { live = false; };
    }

    // WhatsApp: load current status + Cloud API config, and auto-start QR pairing if disconnected
    Promise.all([
      api<WaLiveStatus>('/integrations/whatsapp/status'),
      canEdit ? api<PublicIntegrationCfg>('/integrations/config').catch(() => null) : Promise.resolve(null),
    ])
      .then(async ([st, cfgRes]) => {
        if (!live) return;
        setWaLive(st);
        if (cfgRes) {
          setWa({
            apiUrl: cfgRes.whatsapp.apiUrl || 'https://graph.facebook.com/v20.0',
            phoneNumberId: cfgRes.whatsapp.phoneNumberId,
            hasToken: cfgRes.whatsapp.hasToken,
            cloudConfigured: cfgRes.whatsapp.cloudApiConfigured,
            apiToken: '',
          });
          if (cfgRes.whatsapp.cloudApiConfigured && !st.connected) setWaMode('cloud');
        }
        if (!st.connected && canEdit && !(cfgRes?.whatsapp.cloudApiConfigured)) {
          const started = await api<WaLiveStatus>('/integrations/whatsapp/connect', { method: 'POST', body: '{}' }).catch(() => null);
          if (live && started) setWaLive(started);
        }
      })
      .catch((e) => { if (live) setError((e as Error).message); });

    return () => { live = false; };
  }, [channel, canEdit]);

  // Poll WhatsApp session status every 2 seconds while waiting for QR scan
  useEffect(() => {
    if (channel !== 'WHATSAPP' || waMode !== 'qr' || waLive?.connected) return;
    const t = setInterval(() => {
      api<WaLiveStatus>('/integrations/whatsapp/status')
        .then((st) => {
          setWaLive((prev) => {
            if (!prev?.connected && st.connected) {
              toast.ok(`WhatsApp connected${st.phone ? ` (${st.phone})` : ''}`);
              onChangedRef.current();
            }
            return st;
          });
        })
        .catch(() => undefined);
    }, 2000);
    return () => clearInterval(t);
  }, [channel, waMode, waLive?.connected]);

  const refreshQr = async () => {
    setBusy('qr'); setError('');
    try {
      if (channel === 'WHATSAPP') {
        const st = await api<WaLiveStatus>('/integrations/whatsapp/connect', { method: 'POST', body: JSON.stringify({ refresh: true }) });
        setWaLive(st);
      } else {
        setQr(await api<QrResp>(`/integrations/connection-qr?channel=email${(smtp.from || smtp.user) ? `&email=${encodeURIComponent(smtp.from || smtp.user)}` : ''}`));
      }
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };

  const saveWhatsappCloud = async () => {
    setBusy('save'); setError('');
    try {
      await api('/integrations/config', {
        method: 'PUT',
        body: JSON.stringify({
          whatsapp: { apiUrl: wa.apiUrl, phoneNumberId: wa.phoneNumberId, ...(wa.apiToken ? { apiToken: wa.apiToken } : {}) },
        }),
      });
      toast.ok('WhatsApp Cloud API connected');
      setWa((p) => ({ ...p, cloudConfigured: Boolean(p.phoneNumberId && (p.apiToken || p.hasToken)) }));
      onChanged();
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };

  const saveEmail = async () => {
    setBusy('save'); setError('');
    try {
      const res = await api<{ smtpVerified?: boolean; smtpError?: string }>('/integrations/config', {
        method: 'PUT',
        body: JSON.stringify({
          smtp: { host: smtp.host, port: Number(smtp.port) || 587, secure: smtp.secure, user: smtp.user, from: smtp.from || smtp.user, ...(smtp.pass ? { pass: smtp.pass } : {}) },
        }),
      });
      await loadEmail(smtp.from || smtp.user);
      onChanged();
      if (res.smtpVerified === false) {
        setError(`Saved, but SMTP connection failed: ${res.smtpError ?? 'Check username and App password'}`);
      } else {
        toast.ok('Email (SMTP) verified & connected');
      }
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };

  const disconnect = async () => {
    setBusy('disconnect'); setError('');
    try {
      await api('/integrations/disconnect', { method: 'POST', body: JSON.stringify({ channel: channel === 'WHATSAPP' ? 'whatsapp' : 'smtp' }) });
      toast.ok(`${channel === 'WHATSAPP' ? 'WhatsApp' : 'Email'} disconnected`);
      if (channel === 'WHATSAPP') {
        setWaLive({ state: 'disconnected', connected: false, qrDataUrl: null, phone: null, name: null, error: null });
        setWa((p) => ({ ...p, phoneNumberId: '', apiToken: '', hasToken: false, cloudConfigured: false }));
      } else {
        await loadEmail();
      }
      onChanged();
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };

  const sendTest = async () => {
    setBusy('test'); setError('');
    try {
      if (channel === 'EMAIL') {
        await api('/integrations/test-email', { method: 'POST', body: JSON.stringify({ to: testTo }) });
        toast.ok(`Test email sent${testTo ? ` to ${testTo}` : ''}`);
      } else {
        await api('/integrations/test-whatsapp', { method: 'POST', body: JSON.stringify({ to: testTo }) });
        toast.ok(`Test WhatsApp message sent to ${testTo}`);
      }
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };

  const isConnected = channel === 'WHATSAPP' ? Boolean(waLive?.connected || wa.cloudConfigured) : Boolean(qr?.connected ?? smtp.connected);

  return (
    <Modal
      title={`${channel === 'WHATSAPP' ? 'WhatsApp' : 'Email (SMTP)'} Connection — ${isConnected ? 'Connected' : 'Not connected'}`}
      onClose={onClose}
      wide
      footer={<>
        {canEdit && isConnected ? (
          <Btn kind="danger" disabled={!!busy} onClick={() => void disconnect()}><Unplug className="h-3.5 w-3.5" />Disconnect</Btn>
        ) : null}
        <Btn kind="ghost" onClick={onClose}>Close</Btn>
        {canEdit && (channel === 'EMAIL' || waMode === 'cloud') ? (
          <Btn kind="primary" disabled={!!busy} onClick={() => void (channel === 'WHATSAPP' ? saveWhatsappCloud() : saveEmail())}>
            {busy === 'save' ? 'Connecting…' : 'Save & Connect'}
          </Btn>
        ) : null}
      </>}
    >
      {error ? <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div> : null}

      {channel === 'WHATSAPP' ? (
        <div className="space-y-4">
          {canEdit ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => setWaMode('qr')} className={`rounded border px-3 py-1.5 text-xs ${waMode === 'qr' ? 'border-[var(--navy)] bg-blue-50 font-medium text-[var(--navy)]' : 'border-[var(--border)]'}`}>
                Link by QR Code (WhatsApp Linked Devices)
              </button>
              <button type="button" onClick={() => setWaMode('cloud')} className={`rounded border px-3 py-1.5 text-xs ${waMode === 'cloud' ? 'border-[var(--navy)] bg-blue-50 font-medium text-[var(--navy)]' : 'border-[var(--border)]'}`}>
                Meta Cloud API (Official)
              </button>
            </div>
          ) : null}

          {waMode === 'qr' ? (
            <div className="grid gap-4 md:grid-cols-[230px_1fr]">
              <div className="flex flex-col items-center rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
                <div className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-[var(--ink)]">
                  <QrCode className="h-3.5 w-3.5" />WhatsApp Link QR
                </div>
                {waLive?.connected ? (
                  <div className="flex h-48 w-48 flex-col items-center justify-center rounded border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
                    <MessageCircle className="mb-2 h-8 w-8 text-emerald-600" />
                    <div className="text-sm font-semibold">Connected</div>
                    {waLive.phone ? <div className="mt-1 font-mono text-xs">{waLive.phone}</div> : null}
                    {waLive.name ? <div className="text-xs">{waLive.name}</div> : null}
                  </div>
                ) : waLive?.qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={waLive.qrDataUrl} alt="WhatsApp Linked Devices QR" className="h-48 w-48 rounded border border-[var(--border)] bg-white p-1" />
                ) : (
                  <div className="flex h-48 w-48 flex-col items-center justify-center rounded border border-[var(--border)] bg-white p-3 text-xs text-[var(--ink-muted)]">
                    {waLive?.state === 'connecting' ? 'Connecting to WhatsApp…' : 'QR not ready yet'}
                  </div>
                )}
                {!waLive?.connected && canEdit ? (
                  <div className="mt-2">
                    <Btn size="xs" kind="secondary" disabled={busy === 'qr'} onClick={() => void refreshQr()}>
                      <RefreshCw className="h-3 w-3" />{busy === 'qr' ? 'Generating…' : 'Refresh QR'}
                    </Btn>
                  </div>
                ) : null}
              </div>

              <div className="space-y-3">
                {waLive?.connected ? (
                  <>
                    <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                      Your WhatsApp device is linked{waLive.phone ? ` (${waLive.phone})` : ''}. Quotations, invoices, and PDFs sent from any document will deliver automatically through this WhatsApp account.
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="flex-1"><Field label="Test recipient mobile"><TextIn value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="98250 12345" /></Field></div>
                      <Btn size="sm" kind="secondary" disabled={!!busy || !testTo.trim()} onClick={() => void sendTest()}><Send className="h-3.5 w-3.5" />Send test message</Btn>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-medium text-[var(--ink)]">How to connect WhatsApp:</div>
                    <ol className="list-decimal space-y-1.5 pl-4 text-xs text-[var(--ink-muted)]">
                      <li>Open <b>WhatsApp</b> on your phone.</li>
                      <li>Tap <b>Settings</b> (iPhone) or <b>Menu (⋮)</b> (Android) → <b>Linked Devices</b>.</li>
                      <li>Tap <b>Link a Device</b> and scan the QR code on the left.</li>
                    </ol>
                    {waLive?.error ? <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{waLive.error}</div> : null}
                    <p className="text-[11px] text-[var(--ink-muted)]">This page updates automatically as soon as you scan the QR code on your phone.</p>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Phone Number ID"><TextIn value={wa.phoneNumberId} onChange={(e) => setWa({ ...wa, phoneNumberId: e.target.value })} placeholder="109876543210123" /></Field>
                <Field label="Graph API URL"><TextIn value={wa.apiUrl} onChange={(e) => setWa({ ...wa, apiUrl: e.target.value })} /></Field>
                <Field label={wa.hasToken ? 'Access Token (saved — enter to replace)' : 'Permanent Access Token'} span={2}>
                  <TextIn type="password" value={wa.apiToken} onChange={(e) => setWa({ ...wa, apiToken: e.target.value })} placeholder={wa.hasToken ? '••••••••' : 'EAAG...'} />
                </Field>
              </div>
              {wa.cloudConfigured ? (
                <div className="flex flex-wrap items-end gap-2 border-t border-[var(--border)] pt-3">
                  <div className="flex-1"><Field label="Test WhatsApp number"><TextIn value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="98250 12345" /></Field></div>
                  <Btn size="sm" kind="secondary" disabled={!!busy || !testTo.trim()} onClick={() => void sendTest()}><Send className="h-3.5 w-3.5" />Test message</Btn>
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[220px_1fr]">
          <div className="flex flex-col items-center rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
            <div className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-[var(--ink)]">
              <QrCode className="h-3.5 w-3.5" />Email Test QR
            </div>
            {qr?.qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr.qrDataUrl} alt="Email connection QR" className="h-44 w-44 rounded border border-[var(--border)] bg-white p-1" />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center rounded border border-[var(--border)] bg-white text-xs text-[var(--ink-muted)]">Generating QR…</div>
            )}
            <p className="mt-2 text-[11px] text-[var(--ink-muted)]">{qr?.caption ?? 'Loading…'}</p>
            <div className="mt-2 flex gap-1.5">
              <Btn size="xs" kind="ghost" disabled={busy === 'qr'} onClick={() => void refreshQr()}><RefreshCw className="h-3 w-3" />Refresh QR</Btn>
              {qr?.targetUrl ? (
                <a href={qr.targetUrl} target="_blank" rel="noopener noreferrer">
                  <Btn size="xs" kind="secondary"><ExternalLink className="h-3 w-3" />Open</Btn>
                </a>
              ) : null}
            </div>
          </div>

          <div className="space-y-3">
            {!canEdit ? (
              <p className="text-sm text-[var(--ink-muted)]">Only users with Settings edit permission can modify SMTP credentials.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[var(--ink-muted)]">Quick presets:</span>
                  {EMAIL_PRESETS.map((pr) => (
                    <Btn key={pr.label} size="xs" kind="ghost" onClick={() => setSmtp((p) => ({ ...p, host: pr.host, port: pr.port, secure: pr.secure }))}>{pr.label}</Btn>
                  ))}
                </div>
                <p className="text-[11px] text-[var(--ink-muted)]">For Gmail / Google Workspace: turn on 2-Step Verification → Google Account → Security → App passwords, then paste the 16-character password below.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="SMTP host" required><TextIn value={smtp.host} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} placeholder="smtp.gmail.com" /></Field>
                  <Field label="Port" required><TextIn value={smtp.port} onChange={(e) => setSmtp({ ...smtp, port: e.target.value.replace(/\D/g, '') })} placeholder="587" /></Field>
                  <Field label="Username / email"><TextIn value={smtp.user} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} placeholder="billing@sumesh.in" /></Field>
                  <Field label={smtp.hasPass ? 'Password / App password (saved)' : 'Password / App password'}>
                    <TextIn type="password" value={smtp.pass} onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })} placeholder={smtp.hasPass ? '••••••••' : 'App password'} />
                  </Field>
                  <Field label="From display / address" span={2}><TextIn value={smtp.from} onChange={(e) => setSmtp({ ...smtp, from: e.target.value })} placeholder="Sumesh Petroleum Pvt. Ltd. <billing@sumesh.in>" /></Field>
                  <label className="flex items-center gap-2 text-xs text-[var(--ink-muted)] sm:col-span-2">
                    <input type="checkbox" checked={smtp.secure} onChange={(e) => setSmtp({ ...smtp, secure: e.target.checked })} />
                    Use implicit SSL/TLS (port 465)
                  </label>
                </div>
                {smtp.connected ? (
                  <div className="flex flex-wrap items-end gap-2 border-t border-[var(--border)] pt-3">
                    <div className="flex-1"><Field label="Test recipient email"><TextIn value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Leave blank to send to your login email" /></Field></div>
                    <Btn size="sm" kind="secondary" disabled={!!busy} onClick={() => void sendTest()}><Send className="h-3.5 w-3.5" />Send test email</Btn>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
