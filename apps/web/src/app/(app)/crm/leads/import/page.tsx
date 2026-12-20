'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FileSpreadsheet, RefreshCw } from 'lucide-react';
import { LEAD_SOURCES } from '@sumesh/domain';
import { api, apiDownload, apiUpload } from '@/lib/api';
import { Btn, ErrorNote, Field, PageHeader, Panel, SelectIn } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Result = { dryRun: boolean; total: number; willCreate?: number; created?: number; skipped: { row: number; reason: string }[]; preview?: { row: number; name: string; phone?: string; email?: string; city?: string; requirement?: string }[]; rows?: { row: number; id: string; docNo: string }[] };

/** Import leads from an IndiaMART / TradeIndia export (CSV or Excel) or our template; duplicates are skipped. */
export default function LeadImport() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState('INDIAMART');
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (dryRun: boolean) => {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await apiUpload<Result>(`/crm/leads/import?dryRun=${dryRun}&source=${source}`, fd);
      setRes(r);
      if (!dryRun) toast.ok(`${r.created} lead(s) created`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const pull = async () => {
    setBusy(true); setError('');
    try { const r = await api<Result>('/crm/leads/pull-indiamart?dryRun=false', { method: 'POST', body: '{}' }); setRes(r); toast.ok(`${r.created ?? 0} lead(s) pulled from IndiaMART`); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div>
      <PageHeader crumbs={[{ label: 'Leads', href: '/crm/leads' }, { label: 'Board', href: '/crm/leads/board' }]} title="Import leads" actions={<Btn onClick={pull} disabled={busy} title="Uses the IndiaMART CRM key configured on the server"><RefreshCw className="h-3.5 w-3.5" />Pull last 24 h from IndiaMART</Btn>} />
      <div className="space-y-3 p-4">
        <Panel>
          <ol className="mb-3 list-decimal space-y-1 pl-4 text-sm text-[var(--ink-muted)]">
            <li>In IndiaMART Lead Manager, export your enquiries (CSV or Excel). Or <button type="button" className="text-[var(--navy)] underline" onClick={() => apiDownload('/crm/leads/template.xlsx')}><FileSpreadsheet className="mr-1 inline h-3.5 w-3.5" />download our template</button>.</li>
            <li>Choose the file and press <b>Check file</b>. Leads with a phone or e-mail already in the system are skipped.</li>
            <li>Press <b>Import</b>. Leads are created as drafts with stage “New”.</li>
          </ol>
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Source"><SelectIn value={source} options={LEAD_SOURCES} onChange={(e) => setSource(e.target.value)} /></Field>
            <input type="file" accept=".csv,.xlsx" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setRes(null); }} className="text-sm" aria-label="Lead file" />
            <Btn disabled={!file || busy} onClick={() => run(true)}>Check file</Btn>
            <Btn kind="primary" disabled={!file || busy || !res?.dryRun || !res.willCreate} onClick={() => run(false)}>Import {res?.willCreate ?? ''}</Btn>
          </div>
          <ErrorNote>{error}</ErrorNote>
        </Panel>
        {res ? (
          <Panel title={res.dryRun ? `${res.total} rows · ${res.willCreate} new · ${res.skipped.length} skipped` : `${res.created} created · ${res.skipped.length} skipped`}>
            {res.preview?.length ? (
              <table className="mb-3 w-full text-xs">
                <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th>Row</th><th>Name</th><th>Phone</th><th>E-mail</th><th>City</th><th>Requirement</th></tr></thead>
                <tbody>{res.preview.map((p) => <tr key={p.row} className="border-t border-[var(--border)]"><td className="py-1">{p.row}</td><td>{p.name}</td><td>{p.phone}</td><td>{p.email}</td><td>{p.city}</td><td className="max-w-xs truncate">{p.requirement}</td></tr>)}</tbody>
              </table>
            ) : null}
            {res.rows?.length ? <p className="mb-2 text-xs">Created: {res.rows.map((r) => <Link key={r.id} href={`/crm/leads/${r.id}`} className="mr-2 text-[var(--navy)] hover:underline">{r.docNo}</Link>)}</p> : null}
            {res.skipped.length ? <ul className="max-h-60 overflow-y-auto text-xs text-amber-800">{res.skipped.map((s) => <li key={s.row}>Row {s.row}: {s.reason}</li>)}</ul> : null}
          </Panel>
        ) : null}
      </div>
    </div>
  );
}
