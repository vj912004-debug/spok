'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { History, ShoppingCart } from 'lucide-react';
import { DOC_TYPES } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, Empty, ErrorNote, PageHeader, TextIn, dmy, inr, num } from '@/components/erp/kit';
import { LabelledPicker } from '@/components/erp/doc-form';
import { Modal } from '@/components/erp/modal';
import { toast } from '@/components/erp/toast';
import { useRouter } from 'next/navigation';

type Row = { itemId: string; code: string; name: string; uom: string; warehouseId: string; warehouse: string; warehouseKind: string; qty: string; reserved: string; free: string; value: string; avgRate: string; reorderLevel: string; below: boolean };
type Move = { id: string; date: string; docType: string | null; docNo: string | null; docId: string | null; warehouse: string; qtyIn: string; qtyOut: string; rate: string; value: string; balance: string };
type Reorder = { itemId: string; code: string; name: string; uom: string; reorderLevel: string; projected: string; suggest: string; onHand?: string; onOrder?: string; indented?: string; rate: string };

/** Stock balance by item and store, with the item ledger and the reorder list. */
export default function StockPage() {
  const { can } = useCompany();
  const router = useRouter();
  const [tab, setTab] = useState<'balance' | 'reorder'>('balance');
  const [wh, setWh] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [below, setBelow] = useState(false);
  const [data, setData] = useState<{ rows: Row[]; totalValue: string } | null>(null);
  const [reorder, setReorder] = useState<Reorder[] | null>(null);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [ledger, setLedger] = useState<Row | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (wh) p.set('warehouseId', wh);
    if (q) p.set('q', q);
    if (below) p.set('below', 'true');
    api<{ rows: Row[]; totalValue: string }>(`/stores/stock?${p}`).then(setData).catch((e) => setError(e.message));
  }, [wh, q, below]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => {
    if (tab !== 'reorder') return;
    api<Reorder[]>('/mrp/reorder').then((r) => { setReorder(r); setPick(Object.fromEntries(r.map((x) => [x.itemId, x.suggest]))); }).catch((e) => setError(e.message));
  }, [tab]);

  const raise = async () => {
    try {
      const items = Object.entries(pick).filter(([, v]) => Number(v) > 0).map(([itemId, qty]) => ({ itemId, qty: Number(qty).toFixed(3) }));
      const r = await api<{ id: string; docNo: string }>('/mrp/reorder/indent', { method: 'POST', body: JSON.stringify({ items }) });
      toast.ok(`Indent ${r.docNo} created`);
      router.push(`${DOC_TYPES.IND!.route}/${r.id}`);
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div>
      <PageHeader title="Stock" sub={data && tab === 'balance' ? `${data.rows.length} lines · value ${inr(data.totalValue)}` : null} actions={<>
        <div role="tablist" className="flex rounded border border-[var(--border)] text-xs">
          {(['balance', 'reorder'] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} className={`px-3 py-1.5 ${tab === t ? 'bg-[var(--navy)] text-white' : ''}`}>{t === 'balance' ? 'Balance' : 'Reorder'}</button>)}
        </div>
      </>} />
      <div className="space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {tab === 'balance' ? (
          <>
            <div className="flex flex-wrap items-end gap-2">
              <div className="w-60"><LabelledPicker kind="warehouse" value={wh} onChange={(v) => setWh(v)} placeholder="All stores" /></div>
              <div className="w-60"><TextIn placeholder="Item name or code" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search items" /></div>
              <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={below} onChange={(e) => setBelow(e.target.checked)} />Below reorder level</label>
            </div>
            <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-white">
              <table className="w-full text-[13px]">
                <thead className="bg-[var(--surface-muted)] text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Item</th><th className="px-3 py-2">Store</th><th className="px-3 py-2 text-right">On hand</th><th className="px-3 py-2 text-right">Reserved</th><th className="px-3 py-2 text-right">Free</th><th className="px-3 py-2 text-right">Avg rate</th><th className="px-3 py-2 text-right">Value</th><th /></tr></thead>
                <tbody>
                  {data && !data.rows.length ? <tr><td colSpan={8}><Empty>No stock matches.</Empty></td></tr> : null}
                  {data?.rows.map((r) => (
                    <tr key={r.itemId + r.warehouseId} className="border-t border-[var(--border)]">
                      <td className="px-3 py-1.5"><span className="text-[var(--ink-muted)]">{r.code}</span> {r.name}{r.below ? <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-800">reorder</span> : null}</td>
                      <td className="px-3 py-1.5">{r.warehouse}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{num(r.qty, 3)} {r.uom}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{Number(r.reserved) ? num(r.reserved, 3) : ''}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{num(r.free, 3)}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{inr(r.avgRate)}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{inr(r.value)}</td>
                      <td className="px-3 py-1.5 text-right"><Btn size="xs" kind="ghost" onClick={() => setLedger(r)} title="Item ledger"><History className="h-3 w-3" />Ledger</Btn></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="rounded-md border border-[var(--border)] bg-white">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2 text-xs text-[var(--ink-muted)]">
              <span>Items at or below reorder level (free stock + open POs + open indents). Set levels in Masters → Items.</span>
              {can('mrp:create') && reorder?.length ? <Btn kind="primary" onClick={raise}><ShoppingCart className="h-3.5 w-3.5" />Raise indent</Btn> : null}
            </div>
            <table className="w-full text-[13px]">
              <thead className="text-left text-[11px] uppercase text-[var(--ink-muted)]"><tr><th className="px-3 py-2">Item</th><th className="px-3 py-2 text-right">Free</th><th className="px-3 py-2 text-right">On order + indented</th><th className="px-3 py-2 text-right">Reorder level</th><th className="px-3 py-2 text-right">Order qty</th></tr></thead>
              <tbody>
                {reorder && !reorder.length ? <tr><td colSpan={5}><Empty>Nothing below reorder level.</Empty></td></tr> : null}
                {reorder?.map((r) => (
                  <tr key={r.itemId} className="border-t border-[var(--border)]">
                    <td className="px-3 py-1.5"><span className="text-[var(--ink-muted)]">{r.code}</span> {r.name}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{num(Number(r.onHand ?? 0), 3)}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{num(Number(r.onOrder ?? 0) + Number(r.indented ?? 0), 3)}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{num(r.reorderLevel, 3)}</td>
                    <td className="px-3 py-1.5 text-right"><TextIn aria-label={`Order qty ${r.name}`} value={pick[r.itemId] ?? ''} onChange={(e) => setPick({ ...pick, [r.itemId]: e.target.value.replace(/[^0-9.]/g, '') })} className="ml-auto h-7 w-24 text-right text-xs" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {ledger ? <LedgerModal row={ledger} onClose={() => setLedger(null)} /> : null}
    </div>
  );
}

function LedgerModal({ row, onClose }: { row: Row; onClose: () => void }) {
  const [moves, setMoves] = useState<Move[] | null>(null);
  useEffect(() => { api<Move[]>(`/stores/stock/ledger?itemId=${row.itemId}&warehouseId=${row.warehouseId}`).then(setMoves).catch(() => setMoves([])); }, [row]);
  const route = (t: string | null) => (t && DOC_TYPES[t.replace(/-REV$/, '')]?.route) || null;
  return (
    <Modal title={`${row.code} ${row.name} — ${row.warehouse}`} wide onClose={onClose} footer={<Btn onClick={onClose}>Close</Btn>}>
      <div className="max-h-[60vh] overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-white text-left text-[10px] uppercase text-[var(--ink-muted)]"><tr><th className="py-1">Date</th><th>Document</th><th className="text-right">In</th><th className="text-right">Out</th><th className="text-right">Rate</th><th className="text-right">Balance</th></tr></thead>
          <tbody>
            {moves?.map((m) => {
              const r = route(m.docType);
              return (
                <tr key={m.id} className="border-t border-[var(--border)]">
                  <td className="py-1">{dmy(m.date)}</td>
                  <td>{r && m.docId ? <Link className="text-[var(--navy)] hover:underline" href={`${r}/${m.docId}`}>{m.docType} {m.docNo}</Link> : <span>{m.docType} {m.docNo}</span>}</td>
                  <td className="text-right tabular-nums">{Number(m.qtyIn) ? num(m.qtyIn, 3) : ''}</td>
                  <td className="text-right tabular-nums">{Number(m.qtyOut) ? num(m.qtyOut, 3) : ''}</td>
                  <td className="text-right tabular-nums">{inr(m.rate)}</td>
                  <td className="text-right tabular-nums">{num(m.balance, 3)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {moves && !moves.length ? <Empty>No movements.</Empty> : null}
      </div>
    </Modal>
  );
}
