'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, MapPin, Phone } from 'lucide-react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Empty, ErrorNote, dmy } from '@/components/erp/kit';

export type Job = {
  id: string; docNo: string; docDate: string; stage: string | null; kind: string | null; priority: string; complaint: string | null; transformerRef: string | null; visitDate: string | null;
  coverage: { kind: string; label: string } | null; customer: string | null; phone: string | null;
  site: { name: string; city: string | null; address: string | null; contactName: string | null } | null; machine: { id: string; serialNumber: string | null; name: string } | null;
};

/** Engineer's phone screen: today's and upcoming jobs, biggest first. */
export default function MyJobs() {
  const { can } = useCompany();
  const [all, setAll] = useState(false);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { setError(''); api<Job[]>(`/service/my-jobs${all ? '?all=1' : ''}`).then(setJobs).catch((e) => setError(e.message)); }, [all]);
  return (
    <div className="mx-auto max-w-lg space-y-3 p-3">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">{all ? 'All open jobs' : 'My jobs'}</h1>
        {can('service:approve') ? <button type="button" className="text-xs text-[var(--accent)] underline" onClick={() => setAll(!all)}>{all ? 'Only mine' : 'All open jobs'}</button> : null}
      </div>
      <ErrorNote>{error}</ErrorNote>
      {jobs && !jobs.length ? <Empty>No open jobs assigned to you.</Empty> : null}
      {jobs?.map((j) => (
        <Link key={j.id} href={`/m/jobs/${j.id}`} className="block rounded-lg border border-[var(--border)] bg-white p-3 shadow-sm active:bg-[var(--surface-muted)]">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-semibold">{j.customer}</div>
            <div className="flex items-center gap-1">
              {j.priority !== 'NORMAL' ? <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${j.priority === 'CRITICAL' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'}`}>{j.priority.toLowerCase()}</span> : null}
              <ChevronRight className="h-4 w-4 text-[var(--ink-muted)]" />
            </div>
          </div>
          <div className="mt-0.5 text-xs text-[var(--ink-muted)]">{j.docNo} · {(j.kind ?? '').replace(/_/g, ' ').toLowerCase()}{j.visitDate ? ` · visit ${dmy(j.visitDate)}` : ''}</div>
          <div className="mt-1 line-clamp-2 text-[13px]">{j.complaint}</div>
          <div className="mt-1 flex flex-wrap gap-3 text-xs text-[var(--ink-muted)]">
            {j.site ? <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{j.site.name}{j.site.city ? `, ${j.site.city}` : ''}</span> : null}
            {j.phone ? <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{j.phone}</span> : null}
            {j.machine ? <span>{j.machine.serialNumber}</span> : null}
          </div>
        </Link>
      ))}
    </div>
  );
}
