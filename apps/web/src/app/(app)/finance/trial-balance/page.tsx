'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, Panel, inr } from '@/components/erp/kit';
import { RTable, td, tdr } from '@/components/erp/report';
import { toast } from '@/components/erp/toast';

type Row = { code: string; name: string; type: string; debit: string; credit: string; balance: string; side: 'Dr' | 'Cr' };
type TB = {
  from: string; to: string; rows: Row[]; totalDebit: string; totalCredit: string; balanced: boolean;
  pnl: { income: { code: string; name: string; amount: string }[]; expense: { code: string; name: string; amount: string }[]; totalIncome: string; totalExpense: string; profit: string };
};
type Centres = { centres: { centre: string; income: string; expense: string; margin: string }[] };
const CENTRE: Record<string, string> = { MFG: 'Manufacturing & sales', RENTAL: 'Rental', SERVICE: 'Service & AMC', ADMIN: 'Administration' };

/** Trial balance, profit and loss and cost-centre margins, all from the ledger postings. */
export default function TrialBalance() {
  const { can } = useCompany();
  const [from, setFrom] = useState(() => { const t = todayIst(); const y = Number(t.slice(0, 4)) - (Number(t.slice(5, 7)) < 4 ? 1 : 0); return `${y}-04-01`; });
  const [to, setTo] = useState(todayIst());
  const [tb, setTb] = useState<TB | null>(null);
  const [cc, setCc] = useState<Centres | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    api<TB>(`/finance/trial-balance?from=${from}&to=${to}`).then(setTb).catch((e) => setError(e.message));
    api<Centres>(`/finance/cost-centres?from=${from}&to=${to}`).then(setCc).catch(() => setCc(null));
  }, [from, to]);
  useEffect(load, [load]);
  const repost = async () => {
    try { const r = await api<{ posted: number; errors: string[] }>('/finance/repost', { method: 'POST', timeoutMs: 120000 }); toast.ok(`${r.posted} document(s) posted${r.errors.length ? `; ${r.errors.length} failed` : ''}.`); load(); } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <div>
      <PageHeader title="Trial balance & profit and loss" sub={tb ? (tb.balanced ? 'Debits equal credits' : 'Out of balance — check the ledger') : null}
        actions={can('finance:approve') ? <Btn onClick={repost} title="Post approved documents that have no ledger entry yet"><RefreshCw className="h-3.5 w-3.5" />Post missing entries</Btn> : null} />
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From"><DateIn value={from} onChange={setFrom} /></Field>
          <Field label="To"><DateIn value={to} onChange={setTo} /></Field>
        </div>
        <ErrorNote>{error}</ErrorNote>
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <RTable head={['Code', 'Account', 'Debit', 'Credit', 'Balance']} right={[2, 3, 4]}
            foot={tb ? <tr><td className={td} colSpan={2}>Total</td><td className={tdr}>{inr(tb.totalDebit)}</td><td className={tdr}>{inr(tb.totalCredit)}</td><td className={tdr}>{tb.balanced ? 'Balanced' : 'Difference'}</td></tr> : null}>
            {tb && !tb.rows.length ? <tr><td colSpan={5}><Empty>No postings in this period.</Empty></td></tr> : null}
            {tb?.rows.map((r) => (
              <tr key={r.code} className="border-t border-[var(--border)]">
                <td className={td}>{r.code}</td>
                <td className={td}><Link className="text-[var(--accent)] underline" href={`/finance/ledgers/${r.code}?from=${from}&to=${to}`}>{r.name}</Link></td>
                <td className={tdr}>{inr(r.debit)}</td><td className={tdr}>{inr(r.credit)}</td><td className={tdr}>{inr(r.balance)} {r.side}</td>
              </tr>
            ))}
          </RTable>
          <div className="space-y-4">
            {tb ? (
              <Panel title="Profit and loss">
                <div className="space-y-1 text-[13px]">
                  {tb.pnl.income.map((i) => <div key={i.code} className="flex justify-between"><span>{i.name}</span><span className="tabular-nums">{inr(i.amount)}</span></div>)}
                  <div className="flex justify-between border-t border-[var(--border)] pt-1 font-medium"><span>Income</span><span className="tabular-nums">{inr(tb.pnl.totalIncome)}</span></div>
                  {tb.pnl.expense.map((i) => <div key={i.code} className="flex justify-between text-[var(--ink-muted)]"><span>{i.name}</span><span className="tabular-nums">{inr(i.amount)}</span></div>)}
                  <div className="flex justify-between border-t border-[var(--border)] pt-1 font-medium"><span>Expenses</span><span className="tabular-nums">{inr(tb.pnl.totalExpense)}</span></div>
                  <div className={`flex justify-between border-t-2 border-[var(--border)] pt-1 text-sm font-semibold ${Number(tb.pnl.profit) < 0 ? 'text-red-700' : 'text-emerald-700'}`}><span>{Number(tb.pnl.profit) < 0 ? 'Loss' : 'Profit'}</span><span className="tabular-nums">{inr(tb.pnl.profit)}</span></div>
                  <p className="pt-1 text-[11px] text-[var(--ink-muted)]">Purchases are expensed when billed; closing stock and depreciation are not adjusted here.</p>
                </div>
              </Panel>
            ) : null}
            {cc ? (
              <Panel title="By cost centre">
                <table className="w-full text-[13px]">
                  <thead className="text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Centre</th><th className="py-1 text-right">Income</th><th className="py-1 text-right">Expense</th><th className="py-1 text-right">Margin</th></tr></thead>
                  <tbody>{cc.centres.map((c) => <tr key={c.centre} className="border-t border-[var(--border)]"><td className="py-1">{CENTRE[c.centre]}</td><td className="py-1 text-right tabular-nums">{inr(c.income, 0)}</td><td className="py-1 text-right tabular-nums">{inr(c.expense, 0)}</td><td className={`py-1 text-right tabular-nums ${Number(c.margin) < 0 ? 'text-red-700' : ''}`}>{inr(c.margin, 0)}</td></tr>)}</tbody>
                </table>
              </Panel>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
