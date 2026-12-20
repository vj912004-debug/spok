'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { DateIn, ErrorNote, Field, PageHeader } from '@/components/erp/kit';
import { LedgerTable, type Ledger } from '@/components/erp/ledger-table';

/** One ledger account with opening, every voucher and running balance. */
export default function AccountLedger() {
  const { code } = useParams<{ code: string }>();
  const sp = useSearchParams();
  const [from, setFrom] = useState(sp.get('from') ?? `${todayIst().slice(0, 4)}-04-01`);
  const [to, setTo] = useState(sp.get('to') ?? todayIst());
  const [l, setL] = useState<Ledger | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { setError(''); api<Ledger>(`/finance/ledger/${code}?from=${from}&to=${to}`).then(setL).catch((e) => setError(e.message)); }, [code, from, to]);
  return (
    <div>
      <PageHeader crumbs={[{ label: 'Trial balance', href: '/finance/trial-balance' }]} title={l?.account ? `${l.account.code} · ${l.account.name}` : 'Ledger'} />
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3"><Field label="From"><DateIn value={from} onChange={setFrom} /></Field><Field label="To"><DateIn value={to} onChange={setTo} /></Field></div>
        <ErrorNote>{error}</ErrorNote>
        {l ? <LedgerTable l={l} /> : null}
      </div>
    </div>
  );
}
