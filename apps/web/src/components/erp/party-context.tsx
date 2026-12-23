'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { dmy, inr } from './kit';

type Context = {
  customer: {
    id: string; code: string; name: string; gstin: string | null; billingAddress: string; shippingAddress: string;
    email: string | null; phone: string | null; paymentTerms: string; creditDays: number | null; creditLimit: string;
  };
  contacts: { id: string; name: string; designation?: string | null; email?: string | null; phone?: string | null; mobile?: string | null }[];
  sites: { id: string; name: string; city?: string | null }[];
  recentQuotations: { id: string; docNo: string; docDate: string; status: string; grandTotal: string; href: string; label?: string }[];
  recentOrders: { id: string; docNo: string; docDate: string; status: string; grandTotal: string; href: string }[];
  earlierQuotations: { id: string; quotationNo: string; createdAt: string; status: string; totalAmount: string }[];
};

/** Shows the selected customer's saved details and previous documents so they are not typed again. */
export function PartyContext({ customerId, onLoaded }: { customerId: string | null; onLoaded?: (customer: Context['customer']) => void }) {
  const [data, setData] = useState<Context | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setData(null);
    if (!customerId) return;
    let cancelled = false;
    api<Context>(`/workspace/party/customer/${customerId}`).then((d) => { if (!cancelled) { setData(d); onLoaded?.(d.customer); } }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [customerId]);
  if (!customerId || !data) return null;
  const c = data.customer;
  const contact = data.contacts[0];
  return (
    <div className="rounded-md border border-teal-200 bg-teal-50/60 px-3 py-2 text-xs text-[var(--ink)]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">From customer master</span>
        <span><span className="text-[var(--ink-muted)]">Code</span> {c.code}</span>
        {c.gstin ? <span><span className="text-[var(--ink-muted)]">GSTIN</span> {c.gstin}</span> : null}
        {contact ? <span><span className="text-[var(--ink-muted)]">Contact</span> {contact.name}{contact.mobile || contact.phone ? ` · ${contact.mobile || contact.phone}` : ''}</span> : c.phone ? <span><span className="text-[var(--ink-muted)]">Phone</span> {c.phone}</span> : null}
        <span><span className="text-[var(--ink-muted)]">Payment terms</span> {String(c.paymentTerms).replaceAll('_', ' ')}</span>
        {data.sites.length ? <span><span className="text-[var(--ink-muted)]">Sites</span> {data.sites.map((s) => s.name).join(', ')}</span> : null}
        <button type="button" className="ml-auto text-teal-800 underline" onClick={() => setOpen((v) => !v)}>{open ? 'Hide details' : 'Addresses and history'}</button>
      </div>
      {open ? (
        <div className="mt-2 grid gap-3 border-t border-teal-200 pt-2 md:grid-cols-3">
          <div>
            <div className="font-medium">Billing address</div>
            <div className="text-[var(--ink-muted)]">{c.billingAddress || 'Not recorded'}</div>
            <div className="mt-1 font-medium">Shipping address</div>
            <div className="text-[var(--ink-muted)]">{c.shippingAddress || 'Not recorded'}</div>
          </div>
          <div>
            <div className="font-medium">Recent quotations</div>
            {data.recentQuotations.length ? data.recentQuotations.map((q) => (
              <div key={q.id}><Link className="text-[var(--navy)] hover:underline" href={q.href}>{q.label ?? 'Quotation'} {q.docNo}</Link> · {dmy(q.docDate)} · {inr(q.grandTotal)}</div>
            )) : <div className="text-[var(--ink-muted)]">None in the current document list</div>}
            {data.earlierQuotations.length ? (
              <div className="mt-1 text-[var(--ink-muted)]">Earlier records: {data.earlierQuotations.map((q) => `${q.quotationNo} (${q.status.toLowerCase()})`).join(', ')}</div>
            ) : null}
          </div>
          <div>
            <div className="font-medium">Recent sales orders</div>
            {data.recentOrders.length ? data.recentOrders.map((q) => (
              <div key={q.id}><Link className="text-[var(--navy)] hover:underline" href={q.href}>{q.docNo}</Link> · {dmy(q.docDate)} · {inr(q.grandTotal)}</div>
            )) : <div className="text-[var(--ink-muted)]">None</div>}
            <Link href={`/masters/customers/${customerId}`} className="mt-1 inline-block text-[var(--navy)] hover:underline">Open customer record</Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
