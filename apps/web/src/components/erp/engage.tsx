'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Bell, CheckCheck, Info, Mail, MessageCircle, OctagonAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Field, SelectIn, TextArea, TextIn, dmy } from './kit';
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

type SendInfo = {
  email: string; phone: string; contacts: { name: string; email: string | null; mobile: string | null }[];
  emailMsg: { subject: string; body: string }; whatsappMsg: { subject: string; body: string };
  modes: { email: string; whatsapp: string };
  history: { id: string; channel: string; title: string; status: string; error: string | null; createdAt: string }[];
};

/** Send an approved document by e-mail or WhatsApp with its PDF. A person reviews and clicks Send; nothing goes out by itself. */
export function SendDocModal({ type, id, onClose }: { type: string; id: string; onClose: () => void }) {
  const [info, setInfo] = useState<SendInfo | null>(null);
  const [error, setError] = useState('');
  const [channel, setChannel] = useState<'EMAIL' | 'WHATSAPP'>('EMAIL');
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<SendInfo>(`/send/${type}/${id}`).then((r) => { setInfo(r); setTo(r.email); setSubject(r.emailMsg.subject); setMessage(r.emailMsg.body); }).catch((e) => setError(e.message));
  }, [type, id]);
  const pick = (c: 'EMAIL' | 'WHATSAPP') => {
    if (!info) return;
    setChannel(c); setConfirm(false);
    setTo(c === 'EMAIL' ? info.email : info.phone);
    setMessage(c === 'EMAIL' ? info.emailMsg.body : info.whatsappMsg.body);
  };
  const send = async () => {
    if (!confirm) { setConfirm(true); return; }
    setBusy(true); setError('');
    try {
      const r = await api<{ to: string[]; mode: string }>(`/send/${type}/${id}`, { method: 'POST', body: JSON.stringify({ channel, to, cc: channel === 'EMAIL' ? cc : undefined, subject, message }) });
      toast.ok(`Sent to ${r.to.join(', ')}${r.mode === 'sandbox' ? ' (sandbox — nothing left the server)' : ''}`);
      onClose();
    } catch (e) { setError((e as Error).message); setConfirm(false); } finally { setBusy(false); }
  };
  const mode = info ? (channel === 'EMAIL' ? info.modes.email : info.modes.whatsapp) : '';
  return (
    <Modal title="Send document" onClose={onClose} wide footer={<>
      <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
      <Btn kind="primary" onClick={() => void send()} disabled={!info || busy || !to.trim() || !message.trim()}>{confirm ? `Yes, send to ${to}` : 'Send…'}</Btn>
    </>}>
      {error ? <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div> : null}
      {info ? (
        <div className="space-y-3">
          <div className="flex gap-2" role="radiogroup" aria-label="Channel">
            {(['EMAIL', 'WHATSAPP'] as const).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={channel === c} onClick={() => pick(c)} className={`flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs ${channel === c ? 'border-[var(--navy)] bg-blue-50 font-medium text-[var(--navy)]' : 'border-[var(--border)]'}`}>
                {c === 'EMAIL' ? <Mail className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}{c === 'EMAIL' ? 'E-mail' : 'WhatsApp'}
              </button>
            ))}
            {mode === 'sandbox' ? <span className="ml-auto self-center rounded bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800">Sandbox: logged, not delivered</span> : null}
          </div>
          {info.contacts.length ? (
            <Field label="Contact">
              <SelectIn value="" placeholder="Pick a contact…" onChange={(e) => { const c = info.contacts[Number(e.target.value)]; if (c) setTo((channel === 'EMAIL' ? c.email : c.mobile) ?? ''); }}
                options={info.contacts.map((c, i) => ({ value: String(i), label: `${c.name} · ${(channel === 'EMAIL' ? c.email : c.mobile) ?? '—'}` }))} />
            </Field>
          ) : null}
          <Field label={channel === 'EMAIL' ? 'To (comma-separated)' : 'WhatsApp number'} required><TextIn value={to} onChange={(e) => { setTo(e.target.value); setConfirm(false); }} placeholder={channel === 'EMAIL' ? 'name@company.com' : '98250 12345'} /></Field>
          {channel === 'EMAIL' ? <>
            <Field label="Cc"><TextIn value={cc} onChange={(e) => setCc(e.target.value)} /></Field>
            <Field label="Subject"><TextIn value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
          </> : null}
          <Field label="Message" required><TextArea rows={6} value={message} onChange={(e) => { setMessage(e.target.value); setConfirm(false); }} /></Field>
          <p className="text-xs text-[var(--ink-muted)]">The PDF is attached. The send is recorded on the document and in the audit log.</p>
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
