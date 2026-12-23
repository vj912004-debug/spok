'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, PageHeader, Panel, inr } from '@/components/erp/kit';

type ReportsData = {
  month: string;
  monthlySales: { count: number; taxable: string; total: string };
  monthlyPurchases: { count: number; taxable: string; total: string };
  employeeWorkload: { employee: string; pending: number; inProgress: number; completed: number }[];
};

export default function AiReportsAnalyticsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<ReportsData>('/automation/reports/summary').then(setData).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const exportCsv = () => {
    if (!data) return;
    const lines = [
      'Employee,Pending,In Progress,Completed',
      ...data.employeeWorkload.map((w) => `"${w.employee}",${w.pending},${w.inProgress},${w.completed}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sumesh-analytics-${data.month}.csv`;
    a.click();
  };

  return (
    <div>
      <PageHeader
        title="AI Reports & Analytics"
        sub="Deterministic monthly sales, purchases, and employee task productivity reports."
        actions={<>
          <Btn size="sm" kind="secondary" disabled={!data} onClick={exportCsv}><Download className="h-3.5 w-3.5" />Export CSV</Btn>
          <Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>
        {!data ? <Empty>Loading reports…</Empty> : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-[var(--border)] bg-white p-3">
                <div className="text-[11px] uppercase text-[var(--ink-muted)]">Sales This Month ({data.month})</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">{inr(data.monthlySales.total)}</div>
                <div className="text-xs text-[var(--ink-muted)]">{data.monthlySales.count} invoice(s) · taxable {inr(data.monthlySales.taxable)}</div>
              </div>
              <div className="rounded-md border border-[var(--border)] bg-white p-3">
                <div className="text-[11px] uppercase text-[var(--ink-muted)]">Purchases This Month</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">{inr(data.monthlyPurchases.total)}</div>
                <div className="text-xs text-[var(--ink-muted)]">{data.monthlyPurchases.count} bill(s) · taxable {inr(data.monthlyPurchases.taxable)}</div>
              </div>
            </div>

            <Panel title="Employee Task Progress & Workload">
              {!data.employeeWorkload.length ? <Empty>No task activity recorded yet.</Empty> : (
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Employee</th><th className="text-right">Pending</th><th className="text-right">In Progress</th><th className="text-right">Completed</th></tr></thead>
                  <tbody>
                    {data.employeeWorkload.map((w) => (
                      <tr key={w.employee} className="border-b border-[var(--border)]">
                        <td className="py-2 font-medium">{w.employee}</td>
                        <td className="text-right tabular-nums">{w.pending}</td>
                        <td className="text-right tabular-nums text-amber-700">{w.inProgress}</td>
                        <td className="text-right tabular-nums text-emerald-700">{w.completed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Panel>
          </>
        )}
      </div>
    </div>
  );
}
