'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CalendarOff } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, PageHeader, Panel, TextIn, dmy } from '@/components/erp/kit';

type Employee = {
  id: string; employeeCode: string; name: string; email: string; phone: string | null; designation: string | null;
  employmentType: string; joinDate: string | null; reportingManager: string | null; branch: string | null; skills: string | null;
  isActive: boolean; department: string | null;
};

export default function EmployeesPage() {
  const [rows, setRows] = useState<Employee[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { api<Employee[]>('/hr/employees').then(setRows).catch((e) => setError((e as Error).message)); }, []);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (rows ?? []).filter((e) => !term || [e.employeeCode, e.name, e.email, e.designation, e.department, e.skills].some((v) => v?.toLowerCase().includes(term)));
  }, [rows, q]);
  return (
    <>
      <PageHeader title="Employee master" sub="Employee details used by attendance, leave and task assignment. Salary and bank details are not shown here."
        actions={<span className="flex gap-2 text-xs"><Link className="text-[var(--navy)] underline" href="/hr/attendance">Attendance</Link><Link className="text-[var(--navy)] underline" href="/hr/leaves">Leave</Link></span>} />
      <div className="space-y-3 p-4">
        <TextIn aria-label="Search employees" placeholder="Search by name, code, department or skill" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" />
        <ErrorNote>{error}</ErrorNote>
        <Panel title={`Employees${rows ? ` · ${shown.length}` : ''}`}>
          {rows === null && !error ? <Empty>Loading…</Empty> : !shown.length ? <Empty>No employees match.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]">
                    <th className="py-1.5">Code</th><th>Name</th><th>Department</th><th>Designation</th><th>Contact</th><th>Joined</th><th>Reporting manager</th><th>Skills</th><th>Status</th><th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((e) => (
                    <tr key={e.id} className="border-b border-[var(--border)] hover:bg-[var(--surface)]">
                      <td className="py-1.5 font-mono text-xs">{e.employeeCode}</td>
                      <td className="font-medium">{e.name}</td>
                      <td>{e.department ?? ''}</td>
                      <td>{e.designation ?? ''}</td>
                      <td className="text-xs">{e.email}{e.phone ? <div className="text-[var(--ink-muted)]">{e.phone}</div> : null}</td>
                      <td>{e.joinDate ? dmy(e.joinDate) : ''}</td>
                      <td>{e.reportingManager ?? ''}</td>
                      <td className="text-xs">{e.skills ?? ''}</td>
                      <td>{e.isActive ? 'Active' : 'Inactive'}</td>
                      <td className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Link href="/hr/attendance"><Btn size="xs" kind="ghost" title="Attendance"><CalendarCheck className="h-3.5 w-3.5" /></Btn></Link>
                          <Link href="/hr/leaves"><Btn size="xs" kind="ghost" title="Leaves"><CalendarOff className="h-3.5 w-3.5" /></Btn></Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
