'use client';

import { useEffect, useState } from 'react';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { DOC_TYPES } from '@sumesh/domain';
import { DateIn, Empty, ErrorNote, Field, PageHeader, Panel, inr } from '@/components/erp/kit';
import { RTable, td, tdr } from '@/components/erp/report';

type Flow = {
  from: string; to: string;
  accounts: { code: string; name: string }[];
  opening: string; closing: string;
  rows: { source: string; inflow: string; outflow: string; net: string }[];
  inflow: string; outflow: string; net: string;
  note: string;
  chartConflicts: { code: string; name: string; expectedName: string; journalLines: number }[];
};

const fyStart = () => {
  const t = todayIst();
  return `${Number(t.slice(0, 4)) - (Number(t.slice(5, 7)) < 4 ? 1 : 0)}-04-01`;
};

export default function CashFlowPage() {
  const [from, setFrom] = useState(fyStart);
  const [to, setTo] = useState(todayIst());
  const [data, setData] = useState<Flow | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setError('');
    api<Flow>(`/finance/cash-flow?from=${from}&to=${to}`).then(setData).catch((e) => setError((e as Error).message));
  }, [from, to]);
  return (
    <>
      <PageHeader title="Cash and bank movement" sub={data?.accounts.length ? `Accounts: ${data.accounts.map((a) => `${a.code} ${a.name}`).join(', ')}` : null} />
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From"><DateIn value={from} onChange={setFrom} /></Field>
          <Field label="To"><DateIn value={to} onChange={setTo} /></Field>
        </div>
        <ErrorNote>{error}</ErrorNote>
        {data ? (
          <>
            {data.chartConflicts.length ? (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                {data.chartConflicts.map((c) => <div key={c.code}>Account {c.code} is named “{c.name}”, and it receives postings for “{c.expectedName}” ({c.journalLines} journal line(s)). An accountant should confirm this mapping. See the balance sheet for all account conflicts.</div>)}
              </div>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-4">
              {[['Opening balance', data.opening], ['Inflow', data.inflow], ['Outflow', data.outflow], ['Closing balance', data.closing]].map(([k, v]) => (
                <div key={k} className="rounded-md border border-[var(--border)] bg-white p-3">
                  <div className="text-xs text-[var(--ink-muted)]">{k}</div>
                  <div className="mt-1 text-lg font-semibold tabular-nums">{inr(v!)}</div>
                </div>
              ))}
            </div>
            <Panel title="By source document">
              <RTable head={['Source', 'Inflow', 'Outflow', 'Net']} right={[1, 2, 3]}
                foot={<tr><td className={td}>Total</td><td className={tdr}>{inr(data.inflow)}</td><td className={tdr}>{inr(data.outflow)}</td><td className={tdr}>{inr(data.net)}</td></tr>}>
                {!data.rows.length ? <tr><td colSpan={4}><Empty>No cash or bank movement in this period.</Empty></td></tr> : null}
                {data.rows.map((r) => (
                  <tr key={r.source} className="border-t border-[var(--border)]">
                    <td className={td}>{DOC_TYPES[r.source]?.label ?? r.source}</td>
                    <td className={tdr}>{inr(r.inflow)}</td>
                    <td className={tdr}>{inr(r.outflow)}</td>
                    <td className={tdr}>{inr(r.net)}</td>
                  </tr>
                ))}
              </RTable>
            </Panel>
            <p className="text-xs text-[var(--ink-muted)]">{data.note}</p>
          </>
        ) : !error ? <Empty>Loading…</Empty> : null}
      </div>
    </>
  );
}
