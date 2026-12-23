'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextArea, TextIn, dmy, inr } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Suggestion = { id: string; docType: string; docNo: string; date: string; party: string | null; amount: string; daysApart: number; referenceMatch: boolean };
type Line = { id: string; bankAccountCode: string; txnDate: string; description: string; reference: string; amount: string; direction: string; status: string; matchedDocNo: string | null; matchedDocId: string | null; suggestions: Suggestion[] };

function parseDate(v: string) {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(v.trim());
  if (m) return `${m[3]!.length === 2 ? `20${m[3]}` : m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`;
  return v.trim();
}

function parseCsv(text: string) {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).filter((l, i) => !(i === 0 && /date/i.test(l))).map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const [date = '', description = '', reference = '', amount = '', direction = ''] = cols;
    let dir = direction.toUpperCase();
    let amt = amount.replace(/[₹,\s]/g, '');
    if (!dir && amt.startsWith('-')) dir = 'DEBIT';
    if (!dir) dir = 'CREDIT';
    if (dir === 'CR') dir = 'CREDIT';
    if (dir === 'DR') dir = 'DEBIT';
    amt = amt.replace(/^-/, '');
    return { date: parseDate(date), description, reference, amount: amt, direction: dir };
  });
}

export default function BankReconciliationPage() {
  const { can } = useCompany();
  const [lines, setLines] = useState<Line[] | null>(null);
  const [status, setStatus] = useState('');
  const [account, setAccount] = useState('BANK');
  const [csv, setCsv] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api<Line[]>(`/finance/bank-reconciliation${status ? `?status=${status}` : ''}`).then((r) => { setLines(r); setError(''); }).catch((e) => setError((e as Error).message));
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const importRows = async () => {
    const rows = parseCsv(csv);
    setBusy(true); setError('');
    try {
      const r = await api<{ received: number; imported: number; skippedDuplicates: number }>('/finance/bank-reconciliation/import', { method: 'POST', body: JSON.stringify({ bankAccountCode: account, rows }) });
      toast.ok(`Imported ${r.imported} of ${r.received} lines. ${r.skippedDuplicates} duplicates skipped.`);
      setCsv('');
      load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const match = async (line: Line, docId: string) => {
    try { await api(`/finance/bank-reconciliation/${line.id}/match`, { method: 'POST', body: JSON.stringify({ docId }) }); toast.ok('Match confirmed'); load(); }
    catch (e) { toast.error((e as Error).message); }
  };
  const unmatch = async (line: Line) => {
    try { await api(`/finance/bank-reconciliation/${line.id}/unmatch`, { method: 'POST' }); toast.ok('Match removed'); load(); }
    catch (e) { toast.error((e as Error).message); }
  };
  const preview = csv.trim() ? parseCsv(csv) : [];

  return (
    <>
      <PageHeader title="Bank reconciliation" sub="Statement lines are compared with approved receipts and payments. Suggested matches are confirmed by an authorised user." />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {can('finance:create') ? (
          <Panel title="Import statement lines">
            <div className="grid gap-3 md:grid-cols-[14rem_1fr]">
              <Field label="Bank account"><TextIn value={account} onChange={(e) => setAccount(e.target.value)} /></Field>
              <Field label="Statement lines" help="One line per row: date, description, reference, amount, CREDIT or DEBIT. Dates can be DD-MM-YYYY.">
                <TextArea rows={5} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder={'15-12-2026, NEFT from customer, UTR123, 118000, CREDIT'} />
              </Field>
            </div>
            {preview.length ? <p className="mt-2 text-xs text-[var(--ink-muted)]">Preview: {preview.length} line(s). First: {preview[0]!.date} · {preview[0]!.description} · {preview[0]!.amount} · {preview[0]!.direction}</p> : null}
            <div className="mt-2"><Btn kind="primary" disabled={busy || !preview.length} onClick={() => void importRows()}>Import {preview.length || ''} line(s)</Btn></div>
          </Panel>
        ) : null}
        <div className="flex items-center gap-2">
          <SelectIn aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All lines" options={[{ value: 'UNMATCHED', label: 'Unmatched' }, { value: 'MATCHED', label: 'Matched' }]} className="!w-44" />
          {lines ? <span className="text-xs text-[var(--ink-muted)]">{lines.filter((l) => l.status === 'MATCHED').length} matched · {lines.filter((l) => l.status !== 'MATCHED').length} unmatched</span> : null}
        </div>
        <Panel>
          {lines === null ? <Empty>Loading…</Empty> : !lines.length ? <Empty>No statement lines imported yet.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Date</th><th>Account</th><th>Description</th><th>Reference</th><th className="text-right">Amount</th><th>Direction</th><th>Match</th></tr></thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.id} className="border-b border-[var(--border)] align-top">
                      <td className="py-1.5 whitespace-nowrap">{dmy(l.txnDate)}</td>
                      <td>{l.bankAccountCode}</td>
                      <td>{l.description}</td>
                      <td>{l.reference}</td>
                      <td className="text-right tabular-nums">{inr(l.amount)}</td>
                      <td>{l.direction === 'CREDIT' ? 'Credit' : 'Debit'}</td>
                      <td className="min-w-[16rem]">
                        {l.status === 'MATCHED' ? (
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-700">Matched {l.matchedDocNo ?? ''}</span>
                            {can('finance:approve') ? <Btn size="xs" onClick={() => void unmatch(l)}>Unmatch</Btn> : null}
                          </div>
                        ) : l.suggestions.length ? (
                          <div className="space-y-1">
                            {l.suggestions.map((s) => (
                              <div key={s.id} className="flex flex-wrap items-center gap-2 text-xs">
                                <Link href={`${s.docType === 'RCPT' ? '/finance/receipts' : '/finance/payments'}/${s.id}`} className="text-[var(--navy)] hover:underline">{s.docNo}</Link>
                                <span className="text-[var(--ink-muted)]">{s.party ?? ''} · {dmy(s.date)}{s.referenceMatch ? ' · reference matches' : ''}</span>
                                {can('finance:approve') ? <Btn size="xs" kind="primary" onClick={() => void match(l, s.id)}>Confirm</Btn> : <span className="text-[var(--ink-faint)]">Suggested</span>}
                              </div>
                            ))}
                          </div>
                        ) : <span className="text-xs text-[var(--ink-muted)]">No suggested match</span>}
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
