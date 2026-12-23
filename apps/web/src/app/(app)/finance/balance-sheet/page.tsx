'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { DateIn, Empty, ErrorNote, Field, PageHeader, Panel, inr } from '@/components/erp/kit';

type Line = { code: string; name: string; amount: string };
type Sheet = {
  asOf: string;
  assets: Line[]; liabilities: Line[]; equity: Line[];
  totalAssets: string; totalLiabilities: string; totalEquity: string; retainedResult: string;
  totalLiabilitiesAndEquity: string; difference: string; balanced: boolean;
  stockValue: string | null;
  notes: string[];
  chartConflicts: { code: string; name: string; systemKey: string; expectedName: string; journalLines: number }[];
};

function Lines({ rows, from, to }: { rows: Line[]; from: string; to: string }) {
  if (!rows.length) return <Empty>No balance.</Empty>;
  return (
    <table className="w-full text-[13px]">
      <tbody>
        {rows.map((r) => (
          <tr key={r.code} className="border-t border-[var(--border)]">
            <td className="py-1 pr-2 font-mono text-xs text-[var(--ink-muted)]">{r.code}</td>
            <td className="py-1"><Link className="text-[var(--accent)] underline" href={`/finance/ledgers/${r.code}?from=${from}&to=${to}`}>{r.name}</Link></td>
            <td className="py-1 text-right tabular-nums">{inr(r.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Balance sheet from posted ledger balances up to the selected date. */
export default function BalanceSheetPage() {
  const [asOf, setAsOf] = useState(todayIst());
  const [data, setData] = useState<Sheet | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setError('');
    api<Sheet>(`/finance/balance-sheet?asOf=${asOf}`).then(setData).catch((e) => setError((e as Error).message));
  }, [asOf]);
  const yearStart = `${Number(asOf.slice(0, 4)) - (Number(asOf.slice(5, 7)) < 4 ? 1 : 0)}-04-01`;
  return (
    <>
      <PageHeader title="Balance sheet" sub={data ? (data.balanced ? 'Assets equal liabilities and equity' : `Difference ${inr(data.difference)}`) : null} />
      <div className="space-y-4 p-4">
        <Field label="As of"><DateIn value={asOf} onChange={setAsOf} /></Field>
        <ErrorNote>{error}</ErrorNote>
        {data ? (
          <>
            {data.chartConflicts.length ? (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                <div className="font-semibold">Ledger accounts need accountant review</div>
                <p className="mt-1 text-xs">Automatic postings use these accounts for a control purpose whose name differs from the stored account name. Earlier postings are unchanged. An accountant should confirm the mapping before any reclassification.</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                  {data.chartConflicts.map((c) => (
                    <li key={c.code}>
                      <Link className="underline" href={`/finance/ledgers/${c.code}`}>{c.code} {c.name}</Link>
                      {' '}receives postings for “{c.expectedName}” ({c.systemKey}); {c.journalLines} journal line(s).
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Assets">
                <Lines rows={data.assets} from={yearStart} to={asOf} />
                <div className="mt-2 flex justify-between border-t-2 border-[var(--border)] pt-1 text-sm font-semibold"><span>Total assets</span><span className="tabular-nums">{inr(data.totalAssets)}</span></div>
                {data.stockValue != null ? <p className="mt-2 text-[11px] text-[var(--ink-muted)]">Stock value in the stores for reference: {inr(data.stockValue)}. This value is not posted to a ledger inventory account.</p> : null}
              </Panel>
              <Panel title="Liabilities and equity">
                <div className="text-xs font-semibold uppercase text-[var(--ink-muted)]">Liabilities</div>
                <Lines rows={data.liabilities} from={yearStart} to={asOf} />
                <div className="mt-1 flex justify-between border-t border-[var(--border)] pt-1 font-medium"><span>Total liabilities</span><span className="tabular-nums">{inr(data.totalLiabilities)}</span></div>
                <div className="mt-3 text-xs font-semibold uppercase text-[var(--ink-muted)]">Equity</div>
                <Lines rows={data.equity} from={yearStart} to={asOf} />
                <div className="flex justify-between border-t border-[var(--border)] py-1"><span>Accumulated result (income less expenses)</span><span className="tabular-nums">{inr(data.retainedResult)}</span></div>
                <div className="mt-2 flex justify-between border-t-2 border-[var(--border)] pt-1 text-sm font-semibold"><span>Total liabilities and equity</span><span className="tabular-nums">{inr(data.totalLiabilitiesAndEquity)}</span></div>
              </Panel>
            </div>
            <Panel title="Basis of this statement">
              <ul className="list-disc space-y-1 pl-5 text-xs text-[var(--ink-muted)]">
                {data.notes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </Panel>
          </>
        ) : !error ? <Empty>Loading…</Empty> : null}
      </div>
    </>
  );
}
