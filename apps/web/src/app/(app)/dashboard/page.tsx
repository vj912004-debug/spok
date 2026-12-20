'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DOC_TYPES, MACHINE_STATUSES } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { ErrorNote, PageHeader, Panel, inr } from '@/components/erp/kit';

type Sum = { fy: string | null; salesFy: string; receivable: string; openQuotes: { count: number; value: string }; awaitingApproval: number; drafts: number; open: { docType: string; status: string; count: number }[]; machines: { status: string; count: number }[] };

export default function Dashboard() {
  const { ctx } = useCompany();
  const [s, setS] = useState<Sum | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<Sum>('/dashboard/summary').then(setS).catch((e) => setError(e.message)); }, []);
  const byType = new Map<string, Record<string, number>>();
  for (const r of s?.open ?? []) byType.set(r.docType, { ...(byType.get(r.docType) ?? {}), [r.status]: r.count });
  const tile = (label: string, value: string, href?: string, tone = '') => (
    <div className="rounded-md border border-[var(--border)] bg-white p-3">
      <div className="text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">{label}</div>
      <div className={`mt-1 font-[family-name:var(--font-display)] text-xl font-semibold tabular-nums ${tone}`}>{href ? <Link href={href} className="hover:underline">{value}</Link> : value}</div>
    </div>
  );
  return (
    <div>
      <PageHeader title="Dashboard" sub={ctx ? `${ctx.company.legalName} · GSTIN ${ctx.company.gstin}${s?.fy ? ` · FY ${s.fy}` : ''}` : null} />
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
    </div>
  );
}
