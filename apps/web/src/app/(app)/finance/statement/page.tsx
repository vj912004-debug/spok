'use client';

import { useEffect, useState } from 'react';
import { todayIst } from '@sumesh/domain';
import { api } from '@/lib/api';
import { DateIn, ErrorNote, Field, PageHeader, SelectIn, inr } from '@/components/erp/kit';
import { Picker } from '@/components/erp/picker';
import { LedgerTable, type Ledger } from '@/components/erp/ledger-table';

type Statement = Ledger & { party: { companyName: string; gstin: string | null }; depositHeld: string | null };

/** Customer or vendor statement of account from the debtors / creditors ledger. */
export default function PartyStatement() {
  const [type, setType] = useState<'CUSTOMER' | 'VENDOR'>('CUSTOMER');
  const [id, setId] = useState<string | null>(null);
  const [from, setFrom] = useState(`${Number(todayIst().slice(0, 4)) - (Number(todayIst().slice(5, 7)) < 4 ? 1 : 0)}-04-01`);
  const [to, setTo] = useState(todayIst());
  const [s, setS] = useState<Statement | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { if (!id) { setS(null); return; } setError(''); api<Statement>(`/finance/party/${type}/${id}?from=${from}&to=${to}`).then(setS).catch((e) => setError(e.message)); }, [type, id, from, to]);
  return (
    <div>
      <PageHeader title="Statement of account" sub={s ? `${s.party.companyName}${s.party.gstin ? ` · ${s.party.gstin}` : ''}` : 'Pick a customer or vendor'} />
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Party type" className="w-36"><SelectIn value={type} onChange={(e) => { setType((e.target.value || 'CUSTOMER') as 'CUSTOMER'); setId(null); }} options={[{ value: 'CUSTOMER', label: 'Customer' }, { value: 'VENDOR', label: 'Vendor' }]} /></Field>
          <Field label={type === 'CUSTOMER' ? 'Customer' : 'Vendor'} className="w-80"><Picker kind={type === 'CUSTOMER' ? 'customer' : 'vendor'} value={id} onChange={(v) => setId(v)} /></Field>
          <Field label="From"><DateIn value={from} onChange={setFrom} /></Field>
          <Field label="To"><DateIn value={to} onChange={setTo} /></Field>
        </div>
        <ErrorNote>{error}</ErrorNote>
        {s?.depositHeld && Number(s.depositHeld) ? <div className="text-xs text-[var(--ink-muted)]">Security deposit held (liability, not in this balance): <b>{inr(s.depositHeld)}</b></div> : null}
        {s ? <LedgerTable l={s} /> : null}
      </div>
    </div>
  );
}
