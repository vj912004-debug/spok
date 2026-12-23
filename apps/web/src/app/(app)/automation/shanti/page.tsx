'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Upload } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, TextArea, inr } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type ShantiSummary = {
  integrationStatus: string;
  externalPendingPos: { id: string; externalKey: string; displayName: string | null; payload: Record<string, string>; syncedAt: string }[];
  erpOpenPurchaseOrders: { id: string; docNo: string; docDate: string; vendor: string | null; total: string; dueDate: string | null }[];
  dailySummaryText: string;
};

export default function ShantiErpIntegrationPage() {
  const [data, setData] = useState<ShantiSummary | null>(null);
  const [csvText, setCsvText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<ShantiSummary>('/automation/shanti/pending-pos').then(setData).catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const importCsv = async () => {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      toast.error('Paste header row (poNo,vendor,item,pendingQty,value) plus at least 1 data row.');
      return;
    }
    const headers = lines[0]!.split(',').map((h) => h.trim());
    const rows = lines.slice(1).map((ln) => {
      const cols = ln.split(',');
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => { obj[h] = (cols[i] ?? '').trim(); });
      return obj;
    });
    setBusy(true);
    try {
      const r = await api<{ imported: number }>('/automation/shanti/import-pos', { method: 'POST', body: JSON.stringify({ rows }) });
      toast.ok(`Imported ${r.imported} Shanti PO line(s)`);
      setCsvText('');
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Shanti ERP Integration"
        sub={data ? `Adapter status: ${data.integrationStatus === 'active' ? 'Configured' : 'Pending vendor API documentation & credentials'} · ${data.dailySummaryText}` : 'Configurable adapter for Shanti ERP pending POs'}
        actions={<>
          <Link href="/automation/settings"><Btn size="sm" kind="secondary">Adapter Settings</Btn></Link>
          <Btn size="sm" kind="ghost" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>

        <Panel title="Authorized Pending PO CSV Import (When Scheduled Export Is Enabled)">
          <Field label="Paste CSV lines (poNo,vendor,item,qty,pendingQty,value)" help="Integration remains inactive until explicitly enabled in Integration Settings; zero fake records are generated.">
            <TextArea rows={3} value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="poNo,vendor,item,qty,pendingQty,value" />
          </Field>
          <div className="mt-2"><Btn size="xs" kind="primary" disabled={busy || !csvText.trim()} onClick={() => void importCsv()}><Upload className="h-3.5 w-3.5" />Import Pending PO Export</Btn></div>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title={`Open Sumesh ERP Purchase Orders (${data?.erpOpenPurchaseOrders.length ?? 0})`}>
            {!data?.erpOpenPurchaseOrders.length ? <Empty>No open ERP purchase orders.</Empty> : (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[var(--border)] text-left text-[11px] text-[var(--ink-muted)]"><th className="py-1">PO No</th><th>Vendor</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {data.erpOpenPurchaseOrders.map((p) => (
                    <tr key={p.id} className="border-b border-[var(--border)]">
                      <td className="py-1.5"><Link href={`/purchase/purchase-orders/${p.id}`} className="font-medium text-[var(--navy)] hover:underline">{p.docNo}</Link></td>
                      <td>{p.vendor}</td>
                      <td className="text-right tabular-nums">{inr(p.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>

          <Panel title={`Synced Shanti ERP Pending POs (${data?.externalPendingPos.length ?? 0})`}>
            {!data?.externalPendingPos.length ? <Empty>No Shanti ERP PO rows synced yet (waiting on vendor export/API).</Empty> : (
              <ul className="divide-y divide-[var(--border)] text-xs">
                {data.externalPendingPos.map((x) => (
                  <li key={x.id} className="py-1.5"><b>{x.displayName}</b> · Qty: {x.payload.pendingQty || x.payload.qty || '—'}</li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
