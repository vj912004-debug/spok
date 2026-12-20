'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, PageHeader, dmy, inr } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Item = { id: string; docType: string; docNo: string; docDate: string; partyName: string | null; grandTotal: string; label: string; href: string; reasons: string[]; roles: string[]; submittedAt: string | null };

export default function Approvals() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { api<Item[]>('/approvals/inbox').then(setItems).catch((e) => setError(e.message)); }, []);
  useEffect(load, [load]);
  const approve = async (i: Item) => {
    try { await api(`/docs/${i.docType}/${i.id}/approve`, { method: 'POST', body: '{}' }); toast.ok(`${i.docNo} approved`); load(); } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <div>
      <PageHeader title="My approvals" sub={items ? `${items.length} waiting` : null} />
      <div className="p-4">
        <ErrorNote>{error}</ErrorNote>
        <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Document</th><th className="px-3 py-2">Party</th><th className="px-3 py-2">Why approval</th><th className="px-3 py-2">Submitted</th><th className="px-3 py-2 text-right">Amount</th><th /></tr></thead>
            <tbody>
              {items && !items.length ? <tr><td colSpan={6}><Empty>Nothing waiting for you.</Empty></td></tr> : null}
              {items?.map((i) => (
                <tr key={i.id} className="border-t border-[var(--border)]">
                  <td className="px-3 py-1.5"><Link href={i.href} className="font-medium text-[var(--navy)] hover:underline">{i.label} {i.docNo}</Link><div className="text-[11px] text-[var(--ink-muted)]">{dmy(i.docDate)}</div></td>
                  <td className="px-3 py-1.5">{i.partyName}</td>
                  <td className="px-3 py-1.5 text-xs text-[var(--ink-muted)]">{i.reasons.join('; ') || 'Approval workflow'}</td>
                  <td className="px-3 py-1.5 text-xs">{dmy(i.submittedAt)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{inr(i.grandTotal)}</td>
                  <td className="px-3 py-1.5 text-right"><Btn size="xs" kind="primary" onClick={() => approve(i)}>Approve</Btn> <Link href={i.href}><Btn size="xs">Open</Btn></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
