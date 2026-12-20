'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Panel, dmy, inr } from './kit';
import type { Loaded } from './doc-form';

type Summary = {
  dispatches: { id: string; docNo: string; start?: string; billedUpTo: string | null; returnDate: string | null; duePeriods: { from: string; to: string; amount: string }[]; machines: { id?: string; serialNumber?: string | null; status?: string; returnedOn: string | null }[] }[];
  invoices: { id: string; docNo: string; docDate: string; status: string; grandTotal: string; balanceDue: string; periodFrom: string | null; periodTo: string | null }[];
  deposits: { id: string; docNo: string; docDate: string; status: string; kind: string | null; amount: string }[];
  depositHeld: string; depositAgreed: string | null;
};

/** Phase 5 panel on a rental agreement: machines out and back, billed up to, rent invoices, security deposit held. */
export function RentalExtras({ doc }: { doc: Loaded }) {
  const [s, setS] = useState<Summary | null>(null);
  useEffect(() => {
    if (doc.docType !== 'RA' || doc.status === 'DRAFT') return;
    api<Summary>(`/rental/agreements/${doc.id}/summary`).then(setS).catch(() => setS(null));
  }, [doc.docType, doc.id, doc.status, doc.stage]);
  if (doc.docType !== 'RA' || !s) return null;
  return (
    <Panel title="Rental status">
      <div className="grid gap-4 text-xs md:grid-cols-3">
        <div>
          <div className="mb-1 text-[10px] uppercase text-[var(--ink-muted)]">Dispatches</div>
          {s.dispatches.length ? s.dispatches.map((d) => (
            <div key={d.id} className="mb-1">
              <Link className="underline" href={`/rental/challans/${d.id}`}>{d.docNo}</Link> from {dmy(d.start)} · billed up to {d.billedUpTo ? dmy(d.billedUpTo) : '—'}
              {d.machines.map((m) => <div key={m.id} className="text-[var(--ink-muted)]">{m.serialNumber}: {m.returnedOn ? `returned ${dmy(m.returnedOn)}` : 'on rent'} ({(m.status ?? '').toLowerCase().replace(/_/g, ' ')})</div>)}
              {d.duePeriods.length ? <div className="text-amber-800">{d.duePeriods.length} period(s) due — <Link className="underline" href="/rental/billing">Rent billing</Link></div> : null}
            </div>
          )) : <span className="text-[var(--ink-muted)]">Not dispatched yet (Convert → Dispatch machine).</span>}
        </div>
        <div>
          <div className="mb-1 text-[10px] uppercase text-[var(--ink-muted)]">Rent / damage invoices</div>
          {s.invoices.length ? s.invoices.map((i) => (
            <div key={i.id}><Link className="underline" href={`/billing/invoices/${i.id}`}>{i.docNo}</Link> {i.periodFrom ? `${dmy(i.periodFrom)}–${dmy(i.periodTo)}` : 'damage'} · {inr(i.grandTotal)} · {i.status.toLowerCase()}{Number(i.balanceDue) > 0 && i.status !== 'DRAFT' ? ` · due ${inr(i.balanceDue)}` : ''}</div>
          )) : <span className="text-[var(--ink-muted)]">None yet.</span>}
        </div>
        <div>
          <div className="mb-1 text-[10px] uppercase text-[var(--ink-muted)]">Security deposit (held as a liability)</div>
          <div className="text-sm font-semibold tabular-nums">{inr(s.depositHeld)} held{s.depositAgreed ? <span className="ml-1 text-xs font-normal text-[var(--ink-muted)]">of {inr(s.depositAgreed)} agreed</span> : null}</div>
          {s.deposits.map((d) => <div key={d.id}><Link className="underline" href={`/rental/deposits/${d.id}`}>{d.docNo}</Link> {dmy(d.docDate)} · {(d.kind ?? '').toLowerCase()} {inr(d.amount)} · {d.status.toLowerCase()}</div>)}
        </div>
      </div>
    </Panel>
  );
}
