'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, ErrorNote, Field, PageHeader, Panel, SelectIn, TextIn } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

const RULES: { key: string; label: string; help: string; options?: { value: string; label: string }[] }[] = [
  { key: 'stock.allowNegative', label: 'Allow negative stock', help: 'When off, an issue or dispatch that would take stock below zero is refused.', options: [{ value: 'false', label: 'No — block' }, { value: 'true', label: 'Yes — allow' }] },
  { key: 'credit.mode', label: 'Credit limit check', help: 'What happens when a sales order takes the customer over the credit limit.', options: [{ value: 'WARN', label: 'Warn and send for approval' }, { value: 'BLOCK', label: 'Block' }, { value: 'OFF', label: 'Off' }] },
  { key: 'match.qtyTolerancePct', label: '3-way match: quantity tolerance %', help: 'Bill qty may exceed GRN accepted qty by this %.' },
  { key: 'match.rateTolerancePct', label: '3-way match: rate tolerance %', help: 'Bill rate may exceed PO rate by this %.' },
  { key: 'match.amountTolerance', label: '3-way match: amount tolerance ₹', help: 'Total difference allowed per bill.' },
  { key: 'crm.quoteFollowUpDays', label: 'Quotation follow-up after (days)', help: 'A follow-up task is raised when a sent quotation gets no reply.' },
  { key: 'amc.renewalNoticeDays', label: 'AMC renewal notice (days)', help: 'Days before AMC expiry to remind.' },
  { key: 'oil.bdvMinKv', label: 'Oil test: minimum BDV (kV)', help: 'Below this the report is flagged.' },
  { key: 'oil.ppmMax', label: 'Oil test: maximum moisture (ppm)', help: 'Above this the report is flagged.' },
  { key: 'service.posRule', label: 'Service place of supply', help: 'GST place of supply for on-site service.', options: [{ value: 'SITE', label: 'Site state' }, { value: 'BILLING', label: 'Billing state' }] },
];

export default function Rules() {
  const { can } = useCompany();
  const [vals, setVals] = useState<Record<string, string>>({});
  const [orig, setOrig] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  useEffect(() => { api<Record<string, string>>('/settings/rules').then((r) => { setVals(r); setOrig(r); }).catch((e) => setError(e.message)); }, []);
  const save = async (k: string) => {
    try { const r = await api<Record<string, string>>(`/settings/rules/${k}`, { method: 'PUT', body: JSON.stringify({ value: vals[k] }) }); setVals(r); setOrig(r); toast.ok('Saved'); } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <div>
      <PageHeader title="Business rules" sub="Apply to both companies. Every change is in the audit log." />
      <div className="max-w-3xl space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        <Panel>
          <div className="space-y-3">
            {RULES.map((r) => (
              <div key={r.key} className="flex items-end gap-2">
                <Field label={r.label} help={r.help} className="flex-1">
                  {r.options ? <SelectIn value={vals[r.key] ?? ''} options={r.options} disabled={!can('settings:edit')} onChange={(e) => setVals({ ...vals, [r.key]: e.target.value })} />
                    : <TextIn value={vals[r.key] ?? ''} disabled={!can('settings:edit')} onChange={(e) => setVals({ ...vals, [r.key]: e.target.value })} className="w-32" />}
                </Field>
                {vals[r.key] !== orig[r.key] ? <Btn kind="primary" onClick={() => save(r.key)} className="mb-5">Save</Btn> : null}
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
