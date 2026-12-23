'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Mail, MessageCircle } from 'lucide-react';
import { DOC_TYPES, MACHINE_STATUSES } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, ErrorNote, PageHeader, Panel, inr } from '@/components/erp/kit';
import { AlertList, ConnectChannelModal, MonthlyBars, type Alert, type Month } from '@/components/erp/engage';

type Sum = { fy: string | null; salesFy: string; receivable: string; openQuotes: { count: number; value: string }; awaitingApproval: number; drafts: number; open: { docType: string; status: string; count: number }[]; machines: { status: string; count: number }[] };

type Insights = {
  monthly?: Month[]; topCustomers?: { id: string; name: string; value: string }[]; cash?: string; payable?: string; gstPayable?: string;
  receivableAgeing?: { buckets: string[]; totals: string[]; total: string };
  fleet?: { total: number; rented: number; utilisationPct: number }; service?: { stage: string; count: number }[];
};

type Connections = {
  email: { connected: boolean; host: string; from: string };
  whatsapp: { connected: boolean; mode: 'cloud_api' | 'web' | 'none'; businessPhone: string; phoneNumberId: string };
};

export default function Dashboard() {
  const { ctx, can } = useCompany();
  const [s, setS] = useState<Sum | null>(null);
  const [error, setError] = useState('');
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [ins, setIns] = useState<Insights | null>(null);
  const [conn, setConn] = useState<Connections | null>(null);
  const [connectModal, setConnectModal] = useState<'WHATSAPP' | 'EMAIL' | null>(null);

  const loadConnections = useCallback(() => {
    api<Connections>('/dashboard/connections').then(setConn).catch(() => undefined);
  }, []);

  useEffect(() => {
    api<Sum>('/dashboard/summary').then(setS).catch((e) => setError(e.message));
    api<Alert[]>('/dashboard/alerts').then(setAlerts).catch(() => setAlerts([]));
    api<Insights>('/dashboard/insights').then(setIns).catch(() => setIns({}));
    api<Connections>('/dashboard/connections').then(setConn).catch(() => undefined);
  }, []);

  const byType = new Map<string, Record<string, number>>();
  for (const r of s?.open ?? []) byType.set(r.docType, { ...(byType.get(r.docType) ?? {}), [r.status]: r.count });
  const tile = (label: string, value: string, href?: string, tone = '') => (
    <div className="rounded-md border border-[var(--border)] bg-white p-3">
      <div className="text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">{label}</div>
      <div className={`mt-1 font-[family-name:var(--font-display)] text-xl font-semibold tabular-nums ${tone}`}>{href ? <Link href={href} className="hover:underline">{value}</Link> : value}</div>
    </div>
  );

  const waConnected = conn?.whatsapp.connected ?? false;
  const emailConnected = conn?.email.connected ?? false;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        sub={ctx ? `${ctx.company.legalName} · GSTIN ${ctx.company.gstin}${s?.fy ? ` · FY ${s.fy}` : ''}` : null}
        actions={<>
          <Btn
            size="xs"
            kind="secondary"
            onClick={() => setConnectModal('WHATSAPP')}
            className={waConnected ? '!border-emerald-300 !bg-emerald-50 !text-emerald-800 hover:!bg-emerald-100' : '!border-amber-300 !bg-amber-50 !text-amber-800 hover:!bg-amber-100'}
            title="View WhatsApp QR code and connection settings"
          >
            <span className={`h-2 w-2 rounded-full ${waConnected ? 'bg-emerald-600' : 'bg-amber-500'}`} />
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp: {waConnected ? 'Connected' : 'Not connected'}
          </Btn>
          <Btn
            size="xs"
            kind="secondary"
            onClick={() => setConnectModal('EMAIL')}
            className={emailConnected ? '!border-emerald-300 !bg-emerald-50 !text-emerald-800 hover:!bg-emerald-100' : '!border-amber-300 !bg-amber-50 !text-amber-800 hover:!bg-amber-100'}
            title="View Email QR code and SMTP connection settings"
          >
            <span className={`h-2 w-2 rounded-full ${emailConnected ? 'bg-emerald-600' : 'bg-amber-500'}`} />
            <Mail className="h-3.5 w-3.5" />
            Email: {emailConnected ? 'Connected' : 'Not connected'}
          </Btn>
        </>}
      />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {s ? (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {tile('Sales this FY (taxable)', inr(s.salesFy, 0), '/billing/invoices')}
              {tile('Receivable', inr(s.receivable, 0), '/billing/invoices')}
              {tile(`Open quotations (${s.openQuotes.count})`, inr(s.openQuotes.value, 0), '/sales/quotations')}
              {tile('Awaiting my approval', String(s.awaitingApproval), '/approvals', s.awaitingApproval ? 'text-amber-700' : '')}
              {tile('Drafts', String(s.drafts))}
            </div>
            <div className="grid gap-3 lg:grid-cols-3">
              <Panel title="Needs attention">{alerts ? <AlertList alerts={alerts} /> : <p className="text-sm text-[var(--ink-muted)]">Checking…</p>}</Panel>
              {ins?.monthly ? <Panel title="Billing by month (taxable, net of credit notes)" className="lg:col-span-2"><MonthlyBars months={ins.monthly} /></Panel> : null}
            </div>
            {ins && (ins.cash || ins.fleet || ins.gstPayable) ? (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                {ins.cash !== undefined ? tile('Cash & bank (books)', inr(ins.cash, 0), '/finance/ledgers/1100') : null}
                {ins.payable !== undefined ? tile('Payable to vendors', inr(ins.payable, 0), '/finance/ageing') : null}
                {ins.receivableAgeing ? tile('Receivable over 60 days', inr(ins.receivableAgeing.totals.slice(2).reduce((a, b) => a + Number(b), 0), 0), '/finance/ageing', Number(ins.receivableAgeing.totals.slice(2).reduce((a, b) => a + Number(b), 0)) > 0 ? 'text-amber-700' : '') : null}
                {ins.gstPayable !== undefined ? tile('GST payable this month', inr(ins.gstPayable, 0), '/statutory/gst') : null}
                {ins.fleet ? tile(`Rental fleet on hire (${ins.fleet.rented}/${ins.fleet.total})`, `${ins.fleet.utilisationPct}%`, '/costing/fleet') : null}
              </div>
            ) : null}
            {ins?.topCustomers?.length || ins?.service?.length ? (
              <div className="grid gap-3 lg:grid-cols-2">
                {ins.topCustomers?.length ? (
                  <Panel title="Top customers this FY">
                    <ol className="space-y-1 text-[13px]">{ins.topCustomers.map((c, i) => <li key={c.id} className="flex justify-between gap-2"><Link href={`/masters/customers/${c.id}`} className="truncate hover:text-[var(--navy)]">{i + 1}. {c.name}</Link><span className="tabular-nums">{inr(c.value, 0)}</span></li>)}</ol>
                  </Panel>
                ) : null}
                {ins.service?.length ? (
                  <Panel title="Service tickets by stage">
                    <ul className="space-y-1 text-[13px]">{ins.service.map((r) => <li key={r.stage} className="flex justify-between"><Link href="/service/tickets" className="hover:text-[var(--navy)]">{r.stage.charAt(0) + r.stage.slice(1).toLowerCase()}</Link><span className="tabular-nums">{r.count}</span></li>)}</ul>
                  </Panel>
                ) : null}
              </div>
            ) : null}
            <div className="grid gap-3 lg:grid-cols-3">
              <Panel title="Open documents" className="lg:col-span-2">
                {byType.size ? (
                  <table className="w-full text-[13px]">
                    <thead className="text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Document</th><th className="text-right">Draft</th><th className="text-right">Awaiting approval</th><th className="text-right">Approved / open</th></tr></thead>
                    <tbody>{[...byType.entries()].sort((a, b) => Object.keys(DOC_TYPES).indexOf(a[0]) - Object.keys(DOC_TYPES).indexOf(b[0])).map(([t, c]) => (
                      <tr key={t} className="border-t border-[var(--border)]">
                        <td className="py-1"><Link href={DOC_TYPES[t]?.route ?? '#'} className="text-[var(--navy)] hover:underline">{DOC_TYPES[t]?.label ?? t}</Link></td>
                        <td className="text-right tabular-nums">{c.DRAFT ?? ''}</td><td className="text-right tabular-nums text-amber-700">{c.SUBMITTED ?? ''}</td><td className="text-right tabular-nums">{c.APPROVED ?? ''}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                ) : <p className="text-sm text-[var(--ink-muted)]">Nothing open. Press Ctrl+K and type “new quotation” to start.</p>}
              </Panel>
              <Panel title="Machines">
                <ul className="space-y-1 text-[13px]">
                  {s.machines.sort((a, b) => b.count - a.count).map((m) => (
                    <li key={m.status} className="flex justify-between"><Link href={`/machines?status=${m.status}`} className="hover:text-[var(--navy)]">{MACHINE_STATUSES.find((o) => o.value === m.status)?.label ?? m.status}</Link><span className="tabular-nums">{m.count}</span></li>
                  ))}
                </ul>
              </Panel>
            </div>
          </>
        ) : null}
      </div>
      {connectModal ? (
        <ConnectChannelModal
          channel={connectModal}
          canEdit={can('settings:edit')}
          onClose={() => setConnectModal(null)}
          onChanged={loadConnections}
        />
      ) : null}
    </div>
  );
}
