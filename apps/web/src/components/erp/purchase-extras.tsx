'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Download, Layers, Plus, ShoppingCart, Trophy, XCircle } from 'lucide-react';
import { DOC_TYPES } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, ErrorNote, Field, Panel, TextIn, dmy, inr, num } from './kit';
import { Picker } from './picker';
import { Modal } from './modal';
import { toast } from './toast';
import type { Loaded } from './doc-form';

type Match = { ok: boolean; summary: string; amountOver: string; lines: { lineId: string; description: string; ok: boolean; issues: string[] }[]; tolerance: { qtyPct: string; ratePct: string; amount: string }; refs: { grn: string[]; po: string[] } };
type Shortage = { itemId: string; code: string | null; description: string; uom: string; required: string; free: string; onOrder: string; indented: string; shortage: string; leadTimeDays: number | null };
type VendorHit = { vendorId: string; name: string; code: string; rate: string; leadDays: number | null; lastPo: string; lastDate: string; orders: number; avgRate: string; rank: number };
type Comparison = {
  quotes: { vendorId: string; lineId: string; rate: string; leadDays?: number | null; freight?: string | null }[];
  vendors: { id: string; companyName: string; vendorCode: string }[];
  lines: { lineId: string; description: string; qty: string; uom: string | null; ranked: { vendorId: string; rate: string; landed: string; leadDays: number | null; rank: number }[] }[];
  totals: { vendorId: string; name: string; code: string; total: string; linesQuoted: number; firstChoice: number }[];
  recommended: string | null;
};

/** Phase 3 panels on the document screen: 3-way match, order BOM / MRP, RFQ comparison, vendor history. */
export function PurchaseExtras({ doc, reload }: { doc: Loaded; reload: () => Promise<void> | void }) {
  const t = doc.docType;
  return (
    <>
      {t === 'PB' && doc.status !== 'CANCELLED' ? <MatchPanel doc={doc} /> : null}
      {t === 'OBOM' ? <ObomPanel doc={doc} reload={reload} /> : null}
      {t === 'RFQ' ? <RfqPanel doc={doc} /> : null}
      {(t === 'IND' || (t === 'PO' && doc.status === 'DRAFT')) ? <VendorHistory doc={doc} /> : null}
    </>
  );
}

function MatchPanel({ doc }: { doc: Loaded }) {
  const [m, setM] = useState<Match | null>(null);
  useEffect(() => { api<Match>(`/bills/purchase-bills/${doc.id}/match`).then(setM).catch(() => setM(null)); }, [doc.id, doc.status]);
  if (!m) return null;
  return (
    <Panel title="3-way match (PO ↔ GRN ↔ bill)">
      <div className={`mb-2 flex items-center gap-2 text-sm ${m.ok ? 'text-emerald-700' : 'text-red-700'}`}>
        {m.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}{m.summary}
      </div>
      <p className="mb-2 text-xs text-[var(--ink-muted)]">PO {m.refs.po.join(', ') || '—'} · GRN {m.refs.grn.join(', ') || '—'} · tolerance qty {m.tolerance.qtyPct}%, rate {m.tolerance.ratePct}%, amount {inr(m.tolerance.amount)} (Settings → Business rules)</p>
      {m.lines.some((l) => !l.ok) ? (
        <ul className="space-y-1 text-xs">
          {m.lines.filter((l) => !l.ok).map((l) => <li key={l.lineId}><b>{l.description}</b>: {l.issues.join('; ')}</li>)}
        </ul>
      ) : null}
    </Panel>
  );
}

function ObomPanel({ doc, reload }: { doc: Loaded; reload: () => Promise<void> | void }) {
  const router = useRouter();
  const { can } = useCompany();
  const [rows, setRows] = useState<Shortage[] | null>(null);
  const [load, setLoad] = useState(false);
  const refresh = useCallback(() => { api<Shortage[]>(`/mrp/order-boms/${doc.id}/shortages`).then(setRows).catch(() => setRows(null)); }, [doc.id]);
  useEffect(refresh, [refresh, doc.status]);
  const raise = async () => {
    try {
      const r = await api<{ id: string; docNo: string }>(`/docs/OBOM/${doc.id}/convert`, { method: 'POST', body: JSON.stringify({ target: 'IND' }) });
      toast.ok(`Indent ${r.docNo} created for the shortages`);
      router.push(`${DOC_TYPES.IND!.route}/${r.id}`);
    } catch (e) { toast.error((e as Error).message); }
  };
  return (
    <Panel title="Material requirement (MRP)" actions={<>
      {doc.status === 'DRAFT' && can('engineering:edit') ? <Btn size="xs" onClick={() => setLoad(true)}><Layers className="h-3 w-3" />Load from BOM master</Btn> : null}
      {doc.status === 'APPROVED' && rows?.length && can('mrp:create') ? <Btn size="xs" kind="primary" onClick={raise}><ShoppingCart className="h-3 w-3" />Raise indent for shortages</Btn> : null}
    </>}>
      {rows === null ? <p className="text-xs text-[var(--ink-muted)]">Checking stock…</p> : rows.length ? (
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Component</th><th className="text-right">Required</th><th className="text-right">Free stock</th><th className="text-right">On order</th><th className="text-right">Indented</th><th className="text-right">Short</th><th className="text-right">Lead</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.itemId} className="border-t border-[var(--border)]">
                <td className="py-1">{r.code ? <span className="text-[var(--ink-muted)]">{r.code} </span> : null}{r.description}</td>
                <td className="text-right tabular-nums">{num(r.required, 3)}</td><td className="text-right tabular-nums">{num(r.free, 3)}</td>
                <td className="text-right tabular-nums">{num(r.onOrder, 3)}</td><td className="text-right tabular-nums">{num(r.indented, 3)}</td>
                <td className="text-right font-semibold tabular-nums text-red-700">{num(r.shortage, 3)} {r.uom}</td>
                <td className="text-right">{r.leadTimeDays ? `${r.leadTimeDays} d` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="text-xs text-emerald-700">Every component is covered by free stock, open POs or open indents.</p>}
      {load ? <LoadBomModal doc={doc} onClose={() => setLoad(false)} onDone={async () => { await reload(); refresh(); }} /> : null}
    </Panel>
  );
}

function LoadBomModal({ doc, onClose, onDone }: { doc: Loaded; onClose: () => void; onDone: () => Promise<void> }) {
  const [productId, setProductId] = useState<string | null>(null);
  const [qty, setQty] = useState('1');
  const [error, setError] = useState('');
  const go = async () => {
    if (!productId) return;
    try {
      const r = await api<{ bomNo: string; productName: string; lines: { itemId: string | null; description: string; uom: string; qty: string; unitCost: string }[] }>(`/engineering/boms/${productId}/explode?qty=${encodeURIComponent(qty)}`);
      await api(`/docs/OBOM/${doc.id}`, {
        method: 'PUT', body: JSON.stringify({
          fields: { ...doc.fields, modelName: doc.fields.modelName || r.productName },
          lines: r.lines.map((l) => ({ itemId: l.itemId, description: l.description, uom: l.uom, qty: l.qty, rate: l.unitCost, taxRatePct: '0' })),
        }),
      });
      toast.ok(`${r.lines.length} components loaded from ${r.bomNo}`);
      onClose();
      await onDone();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <Modal title="Load components from the BOM master" onClose={onClose} footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="primary" onClick={go} disabled={!productId}><Download className="h-3.5 w-3.5" />Load</Btn></>}>
      <p className="mb-3 text-sm text-[var(--ink-muted)]">Replaces the component lines with the approved BOM of the machine, multiplied by the quantity (wastage included).</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Machine / product" required span={2}><Picker kind="product" value={productId} onChange={(v) => setProductId(v)} /></Field>
        <Field label="Machines to build"><TextIn value={qty} onChange={(e) => setQty(e.target.value.replace(/[^0-9.]/g, ''))} className="text-right" /></Field>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </Modal>
  );
}

function RfqPanel({ doc }: { doc: Loaded }) {
  const router = useRouter();
  const { can } = useCompany();
  const [c, setC] = useState<Comparison | null>(null);
  const [edit, setEdit] = useState(false);
  const load = useCallback(() => { api<Comparison>(`/purchase/rfqs/${doc.id}/comparison`).then(setC).catch(() => setC(null)); }, [doc.id]);
  useEffect(load, [load]);
  const makePo = async (vendorId: string) => {
    try {
      const r = await api<{ id: string; docNo: string }>(`/docs/RFQ/${doc.id}/convert`, { method: 'POST', body: JSON.stringify({ target: 'PO', fields: { vendorId } }) });
      toast.ok(`PO ${r.docNo} created as draft`);
      router.push(`${DOC_TYPES.PO!.route}/${r.id}`);
    } catch (e) { toast.error((e as Error).message); }
  };
  if (!c) return null;
  const vname = (id: string) => c.vendors.find((v) => v.id === id)?.companyName ?? id;
  return (
    <Panel title="Vendor quotes and comparison" actions={can('purchase:edit') && ['DRAFT', 'APPROVED'].includes(doc.status) ? <Btn size="xs" onClick={() => setEdit(true)}><Plus className="h-3 w-3" />Enter quotes</Btn> : null}>
      {c.totals.length ? (
        <>
          <table className="mb-3 w-full text-xs">
            <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Vendor</th><th className="text-right">Lines quoted</th><th className="text-right">Lowest on</th><th className="text-right">Total (landed)</th><th /></tr></thead>
            <tbody>
              {c.totals.map((x) => (
                <tr key={x.vendorId} className="border-t border-[var(--border)]">
                  <td className="py-1">{x.vendorId === c.recommended ? <Trophy className="mr-1 inline h-3 w-3 text-amber-500" aria-label="Recommended" /> : null}{x.name} <span className="text-[var(--ink-muted)]">{x.code}</span></td>
                  <td className="text-right">{x.linesQuoted} / {c.lines.length}</td><td className="text-right">{x.firstChoice}</td>
                  <td className="text-right tabular-nums">{inr(x.total)}</td>
                  <td className="text-right">{doc.status === 'APPROVED' && can('purchase:create') ? <Btn size="xs" kind={x.vendorId === c.recommended ? 'primary' : 'secondary'} onClick={() => makePo(x.vendorId)}>Create PO</Btn> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="w-full text-xs">
            <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Item</th><th>Best</th><th>Next</th></tr></thead>
            <tbody>
              {c.lines.map((l) => (
                <tr key={l.lineId} className="border-t border-[var(--border)]">
                  <td className="py-1">{l.description} <span className="text-[var(--ink-muted)]">× {num(l.qty, 3)}</span></td>
                  <td>{l.ranked[0] ? <span className="text-emerald-700">{vname(l.ranked[0].vendorId)} {inr(l.ranked[0].landed)}{l.ranked[0].leadDays != null ? ` · ${l.ranked[0].leadDays} d` : ''}</span> : '—'}</td>
                  <td className="text-[var(--ink-muted)]">{l.ranked[1] ? `${vname(l.ranked[1].vendorId)} ${inr(l.ranked[1].landed)}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {doc.status !== 'APPROVED' ? <p className="mt-2 text-xs text-[var(--ink-muted)]">Submit the RFQ to create a PO from a vendor&apos;s quote.</p> : null}
        </>
      ) : <p className="text-xs text-[var(--ink-muted)]">No quotes entered yet. Send the RFQ, then enter each vendor&apos;s rates here.</p>}
      {edit ? <QuotesModal doc={doc} c={c} onClose={() => setEdit(false)} onSaved={(n) => { setC(n); setEdit(false); }} /> : null}
    </Panel>
  );
}

function QuotesModal({ doc, c, onClose, onSaved }: { doc: Loaded; c: Comparison; onClose: () => void; onSaved: (c: Comparison) => void }) {
  const [vendors, setVendors] = useState<{ id: string; name: string }[]>(c.vendors.map((v) => ({ id: v.id, name: v.companyName })));
  const [rates, setRates] = useState<Record<string, string>>(() => Object.fromEntries(c.quotes.map((q) => [`${q.vendorId}|${q.lineId}`, q.rate])));
  const [lead, setLead] = useState<Record<string, string>>(() => Object.fromEntries(c.quotes.map((q) => [q.vendorId, String(q.leadDays ?? '')])));
  const [error, setError] = useState('');
  const save = async () => {
    try {
      const quotes = vendors.flatMap((v) => doc.lines.map((l) => ({ vendorId: v.id, lineId: String(l.id), rate: rates[`${v.id}|${l.id}`] || '0', ...(lead[v.id] ? { leadDays: Number(lead[v.id]) } : {}) }))).filter((q) => Number(q.rate) > 0);
      const r = await api<Comparison>(`/purchase/rfqs/${doc.id}/quotes`, { method: 'PUT', body: JSON.stringify({ quotes }) });
      toast.ok('Quotes saved');
      onSaved(r);
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <Modal title={`Quotes for ${doc.docNo}`} wide onClose={onClose} footer={<><Btn onClick={onClose}>Back</Btn><Btn kind="primary" onClick={save}>Save quotes</Btn></>}>
      <div className="mb-3 max-w-sm"><Field label="Add vendor"><Picker kind="vendor" value={null} onChange={(v, h) => { if (v && !vendors.some((x) => x.id === v)) setVendors([...vendors, { id: v, name: h?.label ?? v }]); }} /></Field></div>
      {vendors.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Item</th>{vendors.map((v) => <th key={v.id} className="px-1 text-right">{v.name}</th>)}</tr></thead>
            <tbody>
              {doc.lines.map((l) => (
                <tr key={String(l.id)} className="border-t border-[var(--border)]">
                  <td className="py-1">{String(l.description)} <span className="text-[var(--ink-muted)]">× {num(l.qty, 3)}</span></td>
                  {vendors.map((v) => <td key={v.id} className="px-1 py-1"><TextIn aria-label={`${v.name} rate`} value={rates[`${v.id}|${l.id}`] ?? ''} onChange={(e) => setRates({ ...rates, [`${v.id}|${l.id}`]: e.target.value.replace(/[^0-9.]/g, '') })} className="ml-auto h-7 w-24 text-right text-xs" /></td>)}
                </tr>
              ))}
              <tr className="border-t border-[var(--border)]">
                <td className="py-1 text-[var(--ink-muted)]">Lead time (days)</td>
                {vendors.map((v) => <td key={v.id} className="px-1 py-1"><TextIn aria-label={`${v.name} lead time`} value={lead[v.id] ?? ''} onChange={(e) => setLead({ ...lead, [v.id]: e.target.value.replace(/\D/g, '') })} className="ml-auto h-7 w-16 text-right text-xs" /></td>)}
              </tr>
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-[var(--ink-muted)]">Add the vendors who quoted.</p>}
      <ErrorNote>{error}</ErrorNote>
    </Modal>
  );
}

function VendorHistory({ doc }: { doc: Loaded }) {
  const items = [...new Map(doc.lines.filter((l) => l.itemId).map((l) => [String(l.itemId), String(l.description)])).entries()].slice(0, 8);
  const [data, setData] = useState<Record<string, VendorHit[]>>({});
  useEffect(() => {
    let live = true;
    Promise.all(items.map(([id]) => api<VendorHit[]>(`/purchase/items/${id}/vendors`).then((r) => [id, r] as const).catch(() => [id, []] as const)))
      .then((pairs) => { if (live) setData(Object.fromEntries(pairs)); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.id, items.map((i) => i[0]).join(',')]);
  if (!items.length || !Object.values(data).some((v) => v.length)) return null;
  return (
    <Panel title="Past vendors (best first)">
      <table className="w-full text-xs">
        <tbody>
          {items.map(([id, desc]) => (
            <tr key={id} className="border-t border-[var(--border)] align-top">
              <td className="w-1/3 py-1">{desc}</td>
              <td className="py-1">{(data[id] ?? []).slice(0, 3).map((v) => (
                <span key={v.vendorId} className="mr-3 inline-block">{v.rank === 1 ? <Trophy className="mr-0.5 inline h-3 w-3 text-amber-500" /> : null}{v.name}: {inr(v.rate)} <span className="text-[var(--ink-muted)]">({v.lastPo}, {dmy(v.lastDate)}{v.leadDays != null ? `, ${v.leadDays} d` : ''})</span></span>
              ))}{!(data[id] ?? []).length ? <span className="text-[var(--ink-muted)]">No purchase history</span> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
