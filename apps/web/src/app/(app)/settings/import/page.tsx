'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api, apiDownload, apiUpload } from '@/lib/api';
import { Btn, DateIn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';
import { docHref, todayIst } from '@sumesh/domain';

type Kind = { kind: string; label: string; help: string; perm: string; allowed: boolean; columns: string[] };
type Result = { kind: string; dryRun: boolean; total: number; ready: number; written: number; errors: { row: number; errors: string[] }[]; created?: { ref: string; id: string; docNo: string }[]; note?: string };
type Legacy = { dryRun: boolean; written: number; byTable: Record<string, { found: number; toCopy: number }> };

/** Phase 10 — bring data in from ST-ERP / Excel: download a template, check it (dry run), then import. */
export default function DataImport() {
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [kind, setKind] = useState('opening-stock');
  const [cutOver, setCutOver] = useState(todayIst());
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [legacy, setLegacy] = useState<Legacy | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { api<Kind[]>('/import/kinds').then(setKinds).catch((e) => setError(e.message)); }, []);
  const def = kinds.find((k) => k.kind === kind);

  const send = async (dryRun: boolean) => {
    if (!file) return;
    setBusy(true); setError('');
    const fd = new FormData();
    fd.append('file', file);
    try {
      const r = await apiUpload<Result>(`/import/${kind}?dryRun=${dryRun}${kind.startsWith('opening-') ? `&cutOver=${cutOver}` : ''}`, fd);
      setResult(r);
      if (!dryRun && r.written) { toast.ok(`${r.written} row(s) imported`); setFile(null); if (input.current) input.current.value = ''; }
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const runLegacy = async (dryRun: boolean) => {
    setBusy(true);
    try { const r = await api<Legacy>(`/import/legacy?dryRun=${dryRun}`, { method: 'POST' }); setLegacy(r); if (!dryRun) toast.ok(`${r.written} old record(s) copied to the archive`); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const canImport = result?.dryRun && !result.errors.length && result.ready > 0;

  return (
    <div>
      <PageHeader title="Data import" sub="Bring opening stock, outstanding bills and open documents in from ST-ERP or Excel" crumbs={[{ label: 'Settings' }, { label: 'Data import' }]} />
      <div className="grid gap-3 p-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <Panel title="1. Choose what to import">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Import">
                <SelectIn aria-label="What to import" value={kind} onChange={(e) => { setKind(e.target.value); setResult(null); }} options={kinds.map((k) => ({ value: k.kind, label: k.allowed ? k.label : `${k.label} (no permission)` }))} />
              </Field>
              {kind === 'opening-balances' || kind === 'opening-stock' ? <Field label="Cut-over date" help={kind === 'opening-stock' ? 'The stock is entered on this date.' : 'Balances as on this date; bills dated after it are refused.'}><DateIn value={cutOver} onChange={setCutOver} aria-label="Cut-over date" /></Field> : null}
            </div>
            {def ? <p className="mt-2 text-xs text-[var(--muted)]">{def.help}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Btn onClick={() => void apiDownload(`/import/template/${kind}`).catch((e) => toast.error(e.message))}>Download template (.xlsx)</Btn>
              <span className="text-xs text-[var(--muted)]">Columns marked * are required. Dates DD-MM-YYYY. Amounts may use Indian commas.</span>
            </div>
          </Panel>
          <Panel title="2. Upload and check">
            <div className="flex flex-wrap items-center gap-2">
              <input ref={input} type="file" accept=".xlsx,.csv" aria-label="File to import" className="text-sm" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
              <Btn kind="primary" disabled={!file || busy || !def?.allowed} onClick={() => void send(true)}>{busy ? 'Checking…' : 'Check file'}</Btn>
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">Checking writes nothing. If any row has a problem, nothing is imported.</p>
            {error ? <div className="mt-2"><ErrorNote>{error}</ErrorNote></div> : null}
          </Panel>
          {result ? (
            <Panel title={result.dryRun ? '3. Check result' : 'Import result'} actions={canImport ? <Btn kind="primary" disabled={busy} onClick={() => void send(false)}>Import {result.ready} {result.kind.startsWith('doc-') ? 'document(s)' : 'row(s)'}</Btn> : null}>
              <div className="flex flex-wrap gap-4 text-sm">
                <span>Rows read: <b>{result.total}</b></span>
                <span className="text-[var(--ok,#15803d)]">Ready: <b>{result.ready}</b></span>
                <span className={result.errors.length ? 'text-[var(--danger,#b91c1c)]' : ''}>With problems: <b>{result.errors.length}</b></span>
                {!result.dryRun ? <span>Written: <b>{result.written}</b></span> : null}
              </div>
              {result.note ? <p className="mt-2 text-sm">{result.note}</p> : null}
              {result.errors.length ? (
                <table className="mt-3 w-full text-sm">
                  <thead><tr className="text-left text-xs text-[var(--muted)]"><th className="w-20 py-1">Row</th><th>Problem</th></tr></thead>
                  <tbody>{result.errors.map((e) => <tr key={e.row} className="border-t border-[var(--line)] align-top"><td className="py-1 tabular-nums">{e.row}</td><td className="py-1">{e.errors.join(' ')}</td></tr>)}</tbody>
                </table>
              ) : null}
              {result.created?.length ? (
                <ul className="mt-3 space-y-1 text-sm">{result.created.map((c) => <li key={c.id}>{c.ref} → <Link className="text-[var(--navy)] hover:underline" href={docHref(result.kind.slice(4), c.id)}>{c.docNo}</Link></li>)}</ul>
              ) : null}
            </Panel>
          ) : null}
        </div>
        <div className="space-y-3">
          <Panel title="Template columns">
            {def ? <ul className="space-y-0.5 text-xs">{def.columns.map((c) => <li key={c} className="font-mono">{c}</li>)}</ul> : <Empty>Loading…</Empty>}
          </Panel>
          <Panel title="Old records in this database">
            <p className="text-xs text-[var(--muted)]">Copies leads, quotations, sales orders, invoices and purchase orders from the earlier version into the archive (numbers start with L/). They are searchable and show on the customer, but post nothing and are not in GST returns. Safe to run again.</p>
            <div className="mt-2 flex gap-2">
              <Btn disabled={busy} onClick={() => void runLegacy(true)}>Count</Btn>
              {legacy && Object.values(legacy.byTable).some((t) => t.toCopy) ? <Btn kind="primary" disabled={busy} onClick={() => void runLegacy(false)}>Copy to archive</Btn> : null}
            </div>
            {legacy ? (
              <table className="mt-2 w-full text-xs">
                <thead><tr className="text-left text-[var(--muted)]"><th>Table</th><th className="text-right">Found</th><th className="text-right">To copy</th></tr></thead>
                <tbody>{Object.entries(legacy.byTable).map(([t, v]) => <tr key={t} className="border-t border-[var(--line)]"><td>{t}</td><td className="text-right tabular-nums">{v.found}</td><td className="text-right tabular-nums">{v.toCopy}</td></tr>)}</tbody>
              </table>
            ) : null}
          </Panel>
        </div>
      </div>
    </div>
  );
}
