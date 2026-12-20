'use client';

import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { DOC_TYPES, docHref, MACHINE_STATUSES, MACHINE_OWNERSHIP } from '@sumesh/domain';
import { Pencil, QrCode, ShieldCheck, ShieldOff } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, ErrorNote, PageHeader, Panel, StatusBadge, dmy, inr, num } from '@/components/erp/kit';
import { Attachments } from '@/components/erp/attachments';
import { useCompany } from '@/lib/company';

type Ev = { id: string; eventType: string; title: string; detail: string | null; occurredAt: string; docNo: string | null; entityType: string | null; entityId: string | null; amount: string | null; amountKind: string | null };
type Rec = {
  machine: Record<string, unknown> & { id: string; serialNumber: string | null; equipmentCode: string; name: string; status: string; ownershipType: string | null; capacityLph: number | null; model: string | null; yearOfMfg: number | null;
    currentSiteName: string | null; warrantyEnd: string | null; installedAt: string | null; monthlyRate: string; hourMeter: string;
    product: { name: string } | null; currentCustomer: { id: string; companyName: string } | null; warehouse: { name: string; kind: string } | null; events: Ev[] };
  coverage: { warranty: 'ACTIVE' | 'EXPIRED' | 'NONE'; warrantyEnd: string | null; amc: { id: string; docNo: string; to: string | null } | null };
  totals: { revenue: string; cost: string; margin: string };
  openService: number;
  lastOilTest: { id: string; docNo: string; date: string; data: Record<string, unknown> } | null;
  docs: { id: string; docType: string; docNo: string; revision: number; docDate: string; status: string; partyName: string | null; grandTotal: string }[];
};

type Costing = { buildCost: string; buildSource: string; income: { name: string; amount: string }[]; totalIncome: string; expenses: { name: string; amount: string }[]; totalExpense: string; operatingMargin: string; paybackPct: string | null };

const label = (opts: { value: string; label: string }[], v: string | null) => opts.find((o) => o.value === v)?.label ?? v ?? '—';

/** One serial's whole life: build, FAT, sale, install, warranty/AMC, rentals, service, oil tests, money. */
export default function MachineRecord({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { can } = useCompany();
  const [r, setR] = useState<Rec | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'timeline' | 'docs' | 'costing'>('timeline');
  const [cost, setCost] = useState<Costing | null>(null);
  useEffect(() => { api<Costing>(`/costing/machines/${id}`).then(setCost).catch(() => setCost(null)); }, [id]);
  useEffect(() => { api<Rec>(`/machines/${id}/record`).then(setR).catch((e) => setError(e.message)); }, [id]);
  if (error) return <div className="p-4"><ErrorNote>{error}</ErrorNote></div>;
  if (!r) return <div className="p-6 text-sm text-[var(--ink-muted)]">Loading…</div>;
  const m = r.machine;
  const cov = r.coverage;
  return (
    <div>
      <PageHeader crumbs={[{ label: 'Machines', href: '/machines' }]} title={`${m.serialNumber ?? m.equipmentCode} · ${m.name}`}
        sub={<span>{label(MACHINE_STATUSES, m.status)} · {label(MACHINE_OWNERSHIP, m.ownershipType)}</span>}
        actions={<>
          {can('machines:edit') ? <Link href={`/machines/${id}/edit`}><Btn><Pencil className="h-3.5 w-3.5" />Edit</Btn></Link> : null}
          <Btn kind="ghost" onClick={() => window.open(`/machines/find?serial=${encodeURIComponent(m.serialNumber ?? '')}`, '_blank')} title="Link printed on the name-plate QR"><QrCode className="h-3.5 w-3.5" />QR link</Btn>
        </>} />
      <div className="space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <Panel title="Coverage">
            <div className={`flex items-center gap-1.5 text-sm font-medium ${cov.warranty === 'ACTIVE' ? 'text-emerald-700' : 'text-[var(--ink-muted)]'}`}>
              {cov.warranty === 'ACTIVE' ? <ShieldCheck className="h-4 w-4" /> : <ShieldOff className="h-4 w-4" />}
              Warranty {cov.warranty === 'ACTIVE' ? `till ${dmy(cov.warrantyEnd)}` : cov.warranty === 'EXPIRED' ? `ended ${dmy(cov.warrantyEnd)}` : 'not set'}
            </div>
            <div className="mt-1 text-sm">{cov.amc ? <>AMC <Link className="text-[var(--navy)] hover:underline" href={docHref('AMC', cov.amc.id)}>{cov.amc.docNo}</Link>{cov.amc.to ? ` till ${dmy(cov.amc.to)}` : ''}</> : <span className="text-[var(--ink-muted)]">No active AMC</span>}</div>
          </Panel>
          <Panel title="Where">
            <div className="text-sm">{m.currentCustomer ? <Link className="text-[var(--navy)] hover:underline" href={`/masters/customers/${m.currentCustomer.id}`}>{m.currentCustomer.companyName}</Link> : m.warehouse ? `${m.warehouse.name}` : '—'}</div>
            <div className="text-xs text-[var(--ink-muted)]">{m.currentSiteName ?? ''}{m.installedAt ? ` · installed ${dmy(m.installedAt)}` : ''}</div>
          </Panel>
          <Panel title="Spec">
            <div className="text-sm">{m.capacityLph ? `${num(m.capacityLph, 0)} LPH` : '—'} {m.model ? `· ${m.model}` : ''}</div>
            <div className="text-xs text-[var(--ink-muted)]">{m.product?.name ?? ''}{m.yearOfMfg ? ` · ${m.yearOfMfg}` : ''} · hour meter {num(m.hourMeter, 0)}</div>
          </Panel>
          <Panel title="Money over its life">
            <div className="grid grid-cols-3 gap-1 text-xs"><span className="text-[var(--ink-muted)]">Revenue</span><span className="text-[var(--ink-muted)]">Cost</span><span className="text-[var(--ink-muted)]">Margin</span>
              {(() => {
                // ledger-based when available (income and direct costs booked to the machine + its build cost), else timeline amounts
                const rev = cost ? Number(cost.totalIncome) : Number(r.totals.revenue);
                const cst = cost ? Number(cost.buildCost) + Number(cost.totalExpense) : Number(r.totals.cost);
                return <><span className="font-semibold tabular-nums">{inr(rev, 0)}</span><span className="font-semibold tabular-nums">{inr(cst, 0)}</span><span className={`font-semibold tabular-nums ${rev - cst < 0 ? 'text-red-700' : 'text-emerald-700'}`}>{inr(rev - cst, 0)}</span></>;
              })()}</div>
            <div className="mt-1 text-xs text-[var(--ink-muted)]">{r.openService} open service job(s){r.lastOilTest ? ` · last oil test ${dmy(r.lastOilTest.date)}` : ''}</div>
          </Panel>
        </div>
        <div className="flex gap-1 border-b border-[var(--border)]">
          {(['timeline', 'docs', 'costing'] as const).map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={`border-b-2 px-3 py-1.5 text-xs font-medium ${tab === t ? 'border-[var(--navy)] text-[var(--navy)]' : 'border-transparent text-[var(--ink-muted)]'}`}>{t === 'timeline' ? `Timeline (${m.events.length})` : t === 'docs' ? `Documents (${r.docs.length})` : 'Costing'}</button>)}
        </div>
        {tab === 'costing' ? (cost ? (
          <div className="grid max-w-3xl gap-3 md:grid-cols-2">
            <Panel title="Income (ledger)">
              {cost.income.length ? cost.income.map((i) => <div key={i.name} className="flex justify-between text-[13px]"><span>{i.name}</span><span className="tabular-nums">{inr(i.amount)}</span></div>) : <div className="text-xs text-[var(--ink-muted)]">No income booked to this machine.</div>}
              <div className="mt-1 flex justify-between border-t border-[var(--border)] pt-1 text-[13px] font-medium"><span>Total</span><span className="tabular-nums">{inr(cost.totalIncome)}</span></div>
            </Panel>
            <Panel title="Direct costs">
              {cost.expenses.length ? cost.expenses.map((i) => <div key={i.name} className="flex justify-between text-[13px]"><span>{i.name}</span><span className="tabular-nums">{inr(i.amount)}</span></div>) : <div className="text-xs text-[var(--ink-muted)]">No costs booked to this machine.</div>}
              <div className="mt-1 flex justify-between border-t border-[var(--border)] pt-1 text-[13px] font-medium"><span>Total</span><span className="tabular-nums">{inr(cost.totalExpense)}</span></div>
            </Panel>
            <Panel title="Result" className="md:col-span-2">
              <div className="grid grid-cols-3 gap-2 text-[13px]"><span className="text-xs text-[var(--ink-muted)]">Cost of machine ({cost.buildSource})</span><span className="text-xs text-[var(--ink-muted)]">Operating margin</span><span className="text-xs text-[var(--ink-muted)]">Cost recovered</span>
                <span className="font-semibold tabular-nums">{inr(cost.buildCost)}</span><span className={`font-semibold tabular-nums ${Number(cost.operatingMargin) < 0 ? 'text-red-700' : 'text-emerald-700'}`}>{inr(cost.operatingMargin)}</span><span className="font-semibold tabular-nums">{cost.paybackPct != null ? `${cost.paybackPct}%` : '—'}</span></div>
            </Panel>
          </div>
        ) : <div className="text-sm text-[var(--ink-muted)]">Loading…</div>) : tab === 'timeline' ? (
          <ol className="relative ml-2 border-l border-[var(--border)]">
            {m.events.map((e) => (
              <li key={e.id} className="mb-3 ml-4">
                <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-[var(--navy)]" />
                <div className="text-xs text-[var(--ink-muted)]">{dmy(e.occurredAt)} · {e.eventType.replace(/_/g, ' ')}</div>
                <div className="text-sm text-[var(--ink)]">{e.title}{e.amount ? <span className={`ml-2 text-xs ${e.amountKind === 'COST' ? 'text-red-700' : 'text-emerald-700'}`}>{e.amountKind === 'COST' ? '−' : '+'}{inr(e.amount, 0)}</span> : null}</div>
                {e.detail ? <div className="text-xs text-[var(--ink-muted)]">{e.detail}</div> : null}
                {e.entityId && e.entityType && DOC_TYPES[e.entityType] ? <Link className="text-xs text-[var(--navy)] hover:underline" href={docHref(e.entityType, e.entityId)}>{e.docNo}</Link> : null}
              </li>
            ))}
          </ol>
        ) : (
          <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
            <table className="w-full text-[13px]">
              <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Document</th><th className="px-3 py-2">No.</th><th className="px-3 py-2">Date</th><th className="px-3 py-2">Party</th><th className="px-3 py-2">Status</th><th className="px-3 py-2 text-right">Amount</th></tr></thead>
              <tbody>{r.docs.map((d) => (
                <tr key={d.id} className="border-t border-[var(--border)]">
                  <td className="px-3 py-1.5">{DOC_TYPES[d.docType]?.label}</td>
                  <td className="px-3 py-1.5"><Link className="text-[var(--navy)] hover:underline" href={docHref(d.docType, d.id)}>{d.docNo}</Link></td>
                  <td className="px-3 py-1.5">{dmy(d.docDate)}</td><td className="px-3 py-1.5">{d.partyName}</td><td className="px-3 py-1.5"><StatusBadge status={d.status} /></td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{Number(d.grandTotal) ? inr(d.grandTotal) : ''}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <Attachments entityType="Machine" entityId={m.id} canEdit={can('machines:edit')} />
      </div>
    </div>
  );
}
