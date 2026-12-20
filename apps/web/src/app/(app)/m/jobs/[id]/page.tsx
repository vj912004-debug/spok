'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, MapPin, Phone, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, ErrorNote, Field, TextIn } from '@/components/erp/kit';
import { LabelledPicker } from '@/components/erp/doc-form';
import { CoverageBanner } from '@/components/erp/service-extras';
import { toast } from '@/components/erp/toast';
import type { Job } from '../page';

type Spare = { itemId: string | null; qty: string };
const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });

/** One-screen visit report for the engineer on site: work done, spares from the van, oil readings. */
export default function JobVisit() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ workDone: '', arrivedAt: '', leftAt: '', litresFiltered: '', customerSignedBy: '', warehouseId: null as string | null });
  const [oil, setOil] = useState({ bdvBefore: '', bdvAfter: '', ppmBefore: '', ppmAfter: '' });
  const [spares, setSpares] = useState<Spare[]>([]);
  useEffect(() => {
    api<Job[]>('/service/my-jobs?all=1').catch(() => api<Job[]>('/service/my-jobs')).then((js) => {
      const j = js.find((x) => x.id === id);
      if (j) setJob(j); else setError('This job is not open (already reported, or not assigned to you).');
    }).catch((e) => setError(e.message));
  }, [id]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async () => {
    setError('');
    if (!f.workDone.trim()) { setError('Describe the work done.'); return; }
    const sp = spares.filter((s) => s.itemId && Number(s.qty) > 0).map((s) => ({ itemId: s.itemId!, qty: s.qty }));
    if (sp.length && !f.warehouseId) { setError('Choose the van / store the spares came from.'); return; }
    setBusy(true);
    try {
      const r = await api<{ svr: { id: string; docNo: string }; otr: { docNo: string } | null }>(`/service/tickets/${id}/visit`, {
        method: 'POST', timeoutMs: 30000,
        body: JSON.stringify({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), spares: sp, oil: { ...oil, transformerRef: job?.transformerRef ?? undefined } }),
      });
      toast.ok(`Visit report ${r.svr.docNo}${r.otr ? ` and oil test ${r.otr.docNo}` : ''} submitted.`);
      router.push('/m/jobs');
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-lg space-y-3 p-3 pb-24">
      <Link href="/m/jobs" className="flex items-center gap-1 text-xs text-[var(--accent)]"><ArrowLeft className="h-3.5 w-3.5" />My jobs</Link>
      {job ? (
        <div className="rounded-lg border border-[var(--border)] bg-white p-3">
          <div className="text-sm font-semibold">{job.customer}</div>
          <div className="text-xs text-[var(--ink-muted)]">{job.docNo}{job.machine ? ` · ${job.machine.serialNumber} ${job.machine.name}` : ''}{job.transformerRef ? ` · ${job.transformerRef}` : ''}</div>
          <p className="mt-1 text-[13px]">{job.complaint}</p>
          <div className="mt-1 flex flex-wrap gap-3 text-xs">
            {job.site ? <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{[job.site.name, job.site.address, job.site.city].filter(Boolean).join(', ')}</span> : null}
            {job.phone ? <a className="flex items-center gap-1 text-[var(--accent)] underline" href={`tel:${job.phone}`}><Phone className="h-3.5 w-3.5" />{job.site?.contactName ?? 'Call'} {job.phone}</a> : null}
          </div>
          {job.coverage ? <div className="mt-2"><CoverageBanner cover={job.coverage as never} /></div> : null}
        </div>
      ) : null}
      <ErrorNote>{error}</ErrorNote>
      {job ? (
        <div className="space-y-3 rounded-lg border border-[var(--border)] bg-white p-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Arrived"><div className="flex gap-1"><TextIn inputMode="numeric" placeholder="HH:MM" value={f.arrivedAt} onChange={set('arrivedAt')} /><Btn size="xs" onClick={() => setF({ ...f, arrivedAt: now() })}>Now</Btn></div></Field>
            <Field label="Left"><div className="flex gap-1"><TextIn inputMode="numeric" placeholder="HH:MM" value={f.leftAt} onChange={set('leftAt')} /><Btn size="xs" onClick={() => setF({ ...f, leftAt: now() })}>Now</Btn></div></Field>
          </div>
          <Field label="Work done" required>
            <textarea className="min-h-24 rounded-md border border-[var(--border)] px-2 py-1.5 text-sm" value={f.workDone} onChange={set('workDone')} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Litres filtered"><TextIn inputMode="decimal" value={f.litresFiltered} onChange={set('litresFiltered')} /></Field>
            <Field label="Signed by (customer)"><TextIn value={f.customerSignedBy} onChange={set('customerSignedBy')} /></Field>
          </div>
          <div>
            <div className="mb-1 text-xs font-medium">Oil readings (optional — makes an oil test report)</div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="BDV before (kV)"><TextIn inputMode="decimal" value={oil.bdvBefore} onChange={(e) => setOil({ ...oil, bdvBefore: e.target.value })} /></Field>
              <Field label="BDV after (kV)"><TextIn inputMode="decimal" value={oil.bdvAfter} onChange={(e) => setOil({ ...oil, bdvAfter: e.target.value })} /></Field>
              <Field label="Moisture before (ppm)"><TextIn inputMode="decimal" value={oil.ppmBefore} onChange={(e) => setOil({ ...oil, ppmBefore: e.target.value })} /></Field>
              <Field label="Moisture after (ppm)"><TextIn inputMode="decimal" value={oil.ppmAfter} onChange={(e) => setOil({ ...oil, ppmAfter: e.target.value })} /></Field>
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-medium">Spares used<Btn size="xs" onClick={() => setSpares([...spares, { itemId: null, qty: '1' }])}><Plus className="h-3.5 w-3.5" />Add</Btn></div>
            {spares.length ? <Field label="From van / store"><LabelledPicker kind="warehouse" value={f.warehouseId} onChange={(v) => setF({ ...f, warehouseId: v })} /></Field> : null}
            {spares.map((s, i) => (
              <div key={i} className="mt-2 flex items-end gap-2">
                <div className="min-w-0 flex-1"><LabelledPicker kind="product" value={s.itemId} onChange={(v) => setSpares(spares.map((x, j) => (j === i ? { ...x, itemId: v } : x)))} /></div>
                <TextIn className="w-16" inputMode="decimal" value={s.qty} onChange={(e) => setSpares(spares.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} />
                <button type="button" aria-label="Remove" onClick={() => setSpares(spares.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4 text-red-600" /></button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {job ? (
        <div className="fixed inset-x-0 bottom-0 border-t border-[var(--border)] bg-white p-3">
          <div className="mx-auto max-w-lg"><Btn kind="primary" className="w-full justify-center py-2" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit visit report'}</Btn></div>
        </div>
      ) : null}
    </div>
  );
}
