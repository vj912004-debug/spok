'use client';

import { useCallback, useEffect, useState } from 'react';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, TextIn } from '@/components/erp/kit';
import { RTable, td, tdr } from '@/components/erp/report';
import { toast } from '@/components/erp/toast';

type Att = { date: string; sunday: boolean; holiday: boolean; statuses: string[]; rows: { employeeId: string; code: string; name: string; designation: string | null; department: string | null; status: string | null; onLeave: string | null }[] };
type Sum = { month: string; workingDays: number; rows: { employeeId: string; code: string; name: string; present: number; halfDay: number; leave: number; absent: number; onDuty: number; days: number }[] };
const LABEL: Record<string, string> = { PRESENT: 'P', ABSENT: 'A', HALF_DAY: '½', LEAVE: 'L', ON_DUTY: 'OD' };
const CLS: Record<string, string> = { PRESENT: 'bg-emerald-600 text-white', ABSENT: 'bg-red-600 text-white', HALF_DAY: 'bg-amber-500 text-white', LEAVE: 'bg-sky-600 text-white', ON_DUTY: 'bg-violet-600 text-white' };

/** Daily attendance register (mark everyone in one go) and the month summary. */
export default function Attendance() {
  const { can } = useCompany();
  const [date, setDate] = useState(todayIst());
  const [a, setA] = useState<Att | null>(null);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [month, setMonth] = useState(todayIst().slice(0, 7));
  const [s, setS] = useState<Sum | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api<Att>(`/hr/attendance?date=${date}`).then((r) => { setA(r); setMarks(Object.fromEntries(r.rows.filter((x) => x.status).map((x) => [x.employeeId, x.status!]))); }).catch((e) => setError(e.message));
  }, [date]);
  useEffect(load, [load]);
  useEffect(() => { if (/^\d{4}-\d{2}$/.test(month)) api<Sum>(`/hr/attendance/summary?month=${month}`).then(setS).catch(() => setS(null)); }, [month, a]);
  const save = async () => {
    const entries = Object.entries(marks).map(([employeeId, status]) => ({ employeeId, status }));
    try { await api('/hr/attendance', { method: 'POST', body: JSON.stringify({ date, entries }) }); toast.ok(`Attendance saved for ${entries.length}.`); load(); } catch (e) { toast.error((e as Error).message); }
  };
  const editable = can('hr:create');
  return (
    <div>
      <PageHeader title="Attendance" sub={a ? (a.sunday ? 'Sunday — weekly off' : a.holiday ? 'Company holiday' : `${Object.keys(marks).length} of ${a.rows.length} marked`) : null}
        actions={editable ? <><Btn onClick={() => setMarks(Object.fromEntries((a?.rows ?? []).map((r) => [r.employeeId, marks[r.employeeId] ?? (r.onLeave ? 'LEAVE' : 'PRESENT')])))}>Mark rest present</Btn><Btn kind="primary" onClick={save}>Save</Btn></> : null} />
      <div className="grid gap-4 p-4 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-3">
          <Field label="Date" className="w-44"><DateIn value={date} onChange={setDate} /></Field>
          <ErrorNote>{error}</ErrorNote>
          <RTable head={['Code', 'Employee', 'Department', 'Status']}>
            {a && !a.rows.length ? <tr><td colSpan={4}><Empty>No active employees.</Empty></td></tr> : null}
            {a?.rows.map((r) => (
              <tr key={r.employeeId} className="border-t border-[var(--border)]">
                <td className={td}>{r.code}</td><td className={td}>{r.name}<div className="text-[11px] text-[var(--ink-muted)]">{r.designation}</div></td><td className={`${td} text-xs`}>{r.department}</td>
                <td className={td}>
                  <div className="flex gap-1">{a.statuses.map((st) => (
                    <button key={st} type="button" disabled={!editable} title={st.replace('_', ' ').toLowerCase()} onClick={() => setMarks({ ...marks, [r.employeeId]: st })}
                      className={`h-7 min-w-8 rounded border px-1.5 text-xs font-medium ${marks[r.employeeId] === st ? CLS[st] : 'border-[var(--border)] bg-white text-[var(--ink-muted)]'}`}>{LABEL[st]}</button>
                  ))}{r.onLeave ? <span className="ml-1 self-center text-[11px] text-sky-700">{r.onLeave.toLowerCase()} leave</span> : null}</div>
                </td>
              </tr>
            ))}
          </RTable>
        </div>
        <div className="space-y-3">
          <Field label="Month" className="w-44"><TextIn type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
          <RTable head={['Employee', 'P', '½', 'L', 'OD', 'A', 'Paid days']} right={[1, 2, 3, 4, 5, 6]}>
            {s?.rows.map((r) => <tr key={r.employeeId} className="border-t border-[var(--border)]"><td className={td}>{r.name}</td><td className={tdr}>{r.present}</td><td className={tdr}>{r.halfDay}</td><td className={tdr}>{r.leave}</td><td className={tdr}>{r.onDuty}</td><td className={tdr}>{r.absent}</td><td className={`${tdr} font-medium`}>{r.days}</td></tr>)}
          </RTable>
          {s ? <p className="text-xs text-[var(--ink-muted)]">{s.workingDays} working days in {s.month} (Sundays and company holidays excluded).</p> : null}
        </div>
      </div>
    </div>
  );
}
