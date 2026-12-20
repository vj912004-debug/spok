'use client';

import { useCallback, useEffect, useState } from 'react';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextIn, dmy } from '@/components/erp/kit';
import { RTable, td, tdr } from '@/components/erp/report';
import { toast } from '@/components/erp/toast';

type Leave = { id: string; employee: string; code: string; leaveType: string; from: string; to: string; days: number; reason: string | null; status: string };
const ST: Record<string, string> = { PENDING: 'text-amber-800', APPROVED: 'text-emerald-700', REJECTED: 'text-red-700', CANCELLED: 'text-[var(--ink-muted)]' };

/** Leave requests: apply (yourself), approve or reject (HR). Approved leave marks attendance. */
export default function Leaves() {
  const { can } = useCompany();
  const [rows, setRows] = useState<Leave[] | null>(null);
  const [f, setF] = useState({ leaveType: 'CASUAL', from: todayIst(), to: todayIst(), halfDay: false, reason: '' });
  const [error, setError] = useState('');
  const load = useCallback(() => { api<Leave[]>('/hr/leaves').then(setRows).catch((e) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const apply = async () => {
    setError('');
    try { const r = await api<{ days: number }>('/hr/leaves', { method: 'POST', body: JSON.stringify(f) }); toast.ok(`Leave applied: ${r.days} day(s).`); load(); } catch (e) { setError((e as Error).message); }
  };
  const decide = async (id: string, approve: boolean) => {
    try { await api(`/hr/leaves/${id}/decide`, { method: 'POST', body: JSON.stringify({ approve }) }); toast.ok(approve ? 'Approved; attendance marked as leave.' : 'Rejected.'); load(); } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <div>
      <PageHeader title="Leave" />
      <div className="grid gap-4 p-4 xl:grid-cols-[1fr_2fr]">
        <Panel title="Apply for leave">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><SelectIn value={f.leaveType} onChange={(e) => setF({ ...f, leaveType: e.target.value || 'CASUAL' })} options={[{ value: 'CASUAL', label: 'Casual' }, { value: 'SICK', label: 'Sick' }, { value: 'EARNED', label: 'Earned' }, { value: 'UNPAID', label: 'Unpaid' }]} /></Field>
            <label className="flex items-end gap-2 pb-2 text-xs"><input type="checkbox" checked={f.halfDay} onChange={(e) => setF({ ...f, halfDay: e.target.checked })} />Half day</label>
            <Field label="From"><DateIn value={f.from} onChange={(v) => setF({ ...f, from: v, to: f.to < v ? v : f.to })} /></Field>
            <Field label="To"><DateIn value={f.to} onChange={(v) => setF({ ...f, to: v })} /></Field>
            <Field label="Reason" span={2}><TextIn value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          </div>
          <ErrorNote>{error}</ErrorNote>
          <div className="mt-3"><Btn kind="primary" onClick={apply}>Apply</Btn></div>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">Sundays and company holidays are not counted.</p>
        </Panel>
        <RTable head={['Employee', 'Type', 'From', 'To', 'Days', 'Reason', 'Status', '']} right={[4]}>
          {rows && !rows.length ? <tr><td colSpan={8}><Empty>No leave requests.</Empty></td></tr> : null}
          {rows?.map((r) => (
            <tr key={r.id} className="border-t border-[var(--border)]">
              <td className={td}>{r.employee}</td><td className={`${td} text-xs`}>{r.leaveType.toLowerCase()}</td><td className={td}>{dmy(r.from)}</td><td className={td}>{dmy(r.to)}</td><td className={tdr}>{r.days}</td>
              <td className={`${td} text-xs`}>{r.reason}</td><td className={`${td} text-xs font-medium ${ST[r.status]}`}>{r.status.toLowerCase()}</td>
              <td className={td}>{r.status === 'PENDING' && can('hr:approve') ? <div className="flex gap-1"><Btn size="xs" onClick={() => decide(r.id, true)}>Approve</Btn><Btn size="xs" kind="ghost" onClick={() => decide(r.id, false)}>Reject</Btn></div> : null}</td>
            </tr>
          ))}
        </RTable>
      </div>
    </div>
  );
}
