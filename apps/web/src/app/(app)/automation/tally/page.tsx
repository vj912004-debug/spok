'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Database, RefreshCw, ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, PageHeader, Panel, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type SyncRec = { id: string; entityKind: string; externalKey: string; displayName: string | null; syncedAt: string };
type Recon = {
  mode: string;
  writeBackEnabled: boolean;
  tally: { ledgers: number; vouchers: number; stockItems: number };
  erp: { customers: number; vendors: number; approvedInvoices: number };
  matchedPartyLedgers: number;
  unmatchedTallyLedgers: number;
  authoritativeSourcePolicy: Record<string, string>;
};

export default function TallyIntegrationPage() {
  const [recon, setRecon] = useState<Recon | null>(null);
  const [records, setRecords] = useState<SyncRec[]>([]);
  const [kind, setKind] = useState('LEDGER');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const [r, rec] = await Promise.all([
        api<Recon>('/automation/tally/reconciliation'),
        api<SyncRec[]>(`/automation/tally/records?entityKind=${kind}`),
      ]);
      setRecon(r);
      setRecords(rec);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [kind]);

  useEffect(() => { void load(); }, [load]);

  const syncReadOnly = async () => {
    setBusy(true);
    try {
      const res = await api<{ companyName: string; total: number }>('/automation/tally/sync', { method: 'POST', body: '{}' });
      toast.ok(`Read-only Tally sync complete: ${res.total} record(s) from ${res.companyName}`);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Tally ERP 9 Integration"
        sub="Read-only bridge (XML / ODBC / local VPN tunnel). Never overwrites existing ERP accounting records; write-back disabled by default."
        actions={<>
          <Link href="/automation/settings"><Btn size="sm" kind="secondary">Tally Host &amp; Port</Btn></Link>
          <Btn size="sm" kind="primary" disabled={busy} onClick={() => void syncReadOnly()}><RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />Sync Read-Only</Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>
        {recon ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Reconciliation Summary (Sumesh ERP vs Tally ERP 9)">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><b>Sync Mode:</b> {recon.mode}</div>
                <div><b>Write-Back:</b> <span className={recon.writeBackEnabled ? 'text-amber-700' : 'text-emerald-700'}>{recon.writeBackEnabled ? 'Approval-Gated' : 'Locked OFF (Safe)'}</span></div>
                <div><b>Tally Ledgers:</b> {recon.tally.ledgers}</div>
                <div><b>Matched ERP Parties:</b> {recon.matchedPartyLedgers}</div>
                <div><b>Tally Vouchers:</b> {recon.tally.vouchers}</div>
                <div><b>ERP Approved Invoices:</b> {recon.erp.approvedInvoices}</div>
              </div>
            </Panel>
            <Panel title={<span className="flex items-center gap-1.5"><ShieldAlert className="h-4 w-4 text-[var(--navy)]" />Authoritative Source Policy</span>}>
              <ul className="space-y-1 text-xs text-[var(--ink-muted)]">
                {Object.entries(recon.authoritativeSourcePolicy).map(([k, v]) => (
                  <li key={k}><b className="text-[var(--ink)]">{k}:</b> {v}</li>
                ))}
              </ul>
            </Panel>
          </div>
        ) : null}

        <div className="flex gap-1.5">
          {['LEDGER', 'GROUP', 'VOUCHER', 'STOCK'].map((k) => (
            <button key={k} type="button" onClick={() => setKind(k)} className={`rounded px-3 py-1.5 text-xs font-medium ${kind === k ? 'bg-[var(--navy)] text-white' : 'border border-[var(--border)] bg-white'}`}>{k}</button>
          ))}
        </div>

        <Panel title={<span className="flex items-center gap-1.5"><Database className="h-4 w-4" />Synced Tally {kind} Records ({records.length})</span>}>
          {!records.length ? <Empty>No read-only {kind} records synced yet. Configure Tally local bridge IP/port (e.g. 127.0.0.1:9000) in Integration Settings and click Sync Read-Only.</Empty> : (
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1.5">Name</th><th>External Key</th><th>Last Synced</th></tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--border)]">
                    <td className="py-1.5 font-medium">{r.displayName}</td>
                    <td className="font-mono text-[var(--ink-muted)]">{r.externalKey}</td>
                    <td>{dmy(r.syncedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}
