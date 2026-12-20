'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { todayIst } from '@sumesh/domain';
import { api, apiDownload } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, TextIn, dmy, inr } from '@/components/erp/kit';
import { RTable, td, tdr } from '@/components/erp/report';
import { toast } from '@/components/erp/toast';

type T = { taxable: string; cgst: string; sgst: string; igst: string; tax: string };
type Inv = { gstin: string; party: string; docNo: string; docDate: string; value: string; pos: string; rates: ({ rate: string } & T)[] };
type G1 = { month: string; gstin: string; b2b: Inv[]; b2cl: Inv[]; b2cs: ({ pos: string; rate: string } & T)[]; cdn: { kind: string; registered: boolean; gstin: string | null; party: string; docNo: string; docDate: string; value: string; taxable: string; tax: string }[]; hsn: ({ hsn: string; uom: string; qty: string; rate: string } & T)[]; total: T };
type G3 = { outward: T; reverseCharge: T; itc: T; cashPayable: { igst: string; cgst: string; sgst: string; total: string }; creditCarriedForward: { igst: string; cgst: string; sgst: string } };
type Tds = { receivable: { id: string; docNo: string; date: string; party: string; gross: string; tds: string }[]; payable: { id: string; docNo: string; date: string; party: string; gross: string; tds: string; section: string | null }[]; totalReceivable: string; totalPayable: string };
const sumT = (rs: T[], k: keyof T) => rs.reduce((s, r) => s + Number(r[k]), 0);

/** GSTR-1, GSTR-3B and TDS for a month, from approved documents of the selected GSTIN. */
export default function GstReturns() {
  const [month, setMonth] = useState(todayIst().slice(0, 7));
  const [tab, setTab] = useState<'g1' | 'g3' | 'tds'>('g1');
  const [g1, setG1] = useState<G1 | null>(null);
  const [g3, setG3] = useState<G3 | null>(null);
  const [tds, setTds] = useState<Tds | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!/^\d{4}-\d{2}$/.test(month)) return;
    setError('');
    api<G1>(`/statutory/gstr1?month=${month}`).then(setG1).catch((e) => setError(e.message));
    api<G3>(`/statutory/gstr3b?month=${month}`).then(setG3).catch(() => setG3(null));
    api<Tds>(`/statutory/tds?month=${month}`).then(setTds).catch(() => setTds(null));
  }, [month]);
  const tabs = [['g1', 'GSTR-1'], ['g3', 'GSTR-3B'], ['tds', 'TDS']] as const;
  return (
    <div>
      <PageHeader title="GST returns & TDS" sub={g1 ? `GSTIN ${g1.gstin} · ${month}` : null}
        actions={<Btn onClick={() => apiDownload(`/statutory/gstr1.json?month=${month}`).catch((e) => toast.error(e.message))}><Download className="h-3.5 w-3.5" />GSTR-1 JSON</Btn>} />
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Month (YYYY-MM)" className="w-40"><TextIn type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
          <p className="pb-2 text-xs text-[var(--ink-muted)]">Only approved documents count. Switch company (top bar) for the other GSTIN.</p>
        </div>
        <ErrorNote>{error}</ErrorNote>
        <div className="flex gap-1 border-b border-[var(--border)]">
          {tabs.map(([k, l]) => <button key={k} type="button" onClick={() => setTab(k)} className={`border-b-2 px-3 py-1.5 text-xs font-medium ${tab === k ? 'border-[var(--navy)] text-[var(--navy)]' : 'border-transparent text-[var(--ink-muted)]'}`}>{l}</button>)}
        </div>
        {tab === 'g1' && g1 ? (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-4">
              {[['Taxable value', g1.total.taxable], ['CGST', g1.total.cgst], ['SGST', g1.total.sgst], ['IGST', g1.total.igst]].map(([l, v]) => <Panel key={l} title={l}><div className="text-lg font-semibold tabular-nums">{inr(v)}</div></Panel>)}
            </div>
            <h3 className="text-sm font-semibold">B2B — registered buyers ({g1.b2b.length})</h3>
            <RTable head={['GSTIN', 'Buyer', 'Invoice', 'Date', 'POS', 'Value', 'Taxable', 'Tax']} right={[5, 6, 7]}>
              {!g1.b2b.length ? <tr><td colSpan={8}><Empty>None.</Empty></td></tr> : null}
              {g1.b2b.map((i) => <tr key={i.docNo} className="border-t border-[var(--border)]"><td className={td}>{i.gstin}</td><td className={td}>{i.party}</td><td className={td}>{i.docNo}</td><td className={td}>{dmy(i.docDate)}</td><td className={td}>{i.pos}</td><td className={tdr}>{inr(i.value)}</td><td className={tdr}>{inr(sumT(i.rates, 'taxable'))}</td><td className={tdr}>{inr(sumT(i.rates, 'tax'))}</td></tr>)}
            </RTable>
            {g1.b2cl.length ? <><h3 className="text-sm font-semibold">B2CL — inter-state to unregistered above ₹1,00,000 ({g1.b2cl.length})</h3>
              <RTable head={['Invoice', 'Date', 'POS', 'Value', 'Taxable', 'IGST']} right={[3, 4, 5]}>{g1.b2cl.map((i) => <tr key={i.docNo} className="border-t border-[var(--border)]"><td className={td}>{i.docNo}</td><td className={td}>{dmy(i.docDate)}</td><td className={td}>{i.pos}</td><td className={tdr}>{inr(i.value)}</td><td className={tdr}>{inr(sumT(i.rates, 'taxable'))}</td><td className={tdr}>{inr(sumT(i.rates, 'igst'))}</td></tr>)}</RTable></> : null}
            <h3 className="text-sm font-semibold">B2CS — other unregistered, by place of supply and rate</h3>
            <RTable head={['POS', 'Rate %', 'Taxable', 'CGST', 'SGST', 'IGST']} right={[2, 3, 4, 5]}>
              {!g1.b2cs.length ? <tr><td colSpan={6}><Empty>None.</Empty></td></tr> : null}
              {g1.b2cs.map((r) => <tr key={`${r.pos}-${r.rate}`} className="border-t border-[var(--border)]"><td className={td}>{r.pos}</td><td className={td}>{r.rate}</td><td className={tdr}>{inr(r.taxable)}</td><td className={tdr}>{inr(r.cgst)}</td><td className={tdr}>{inr(r.sgst)}</td><td className={tdr}>{inr(r.igst)}</td></tr>)}
            </RTable>
            <h3 className="text-sm font-semibold">Credit / debit notes ({g1.cdn.length})</h3>
            <RTable head={['Type', 'Party', 'GSTIN', 'Note', 'Date', 'Taxable', 'Tax']} right={[5, 6]}>
              {!g1.cdn.length ? <tr><td colSpan={7}><Empty>None.</Empty></td></tr> : null}
              {g1.cdn.map((c) => <tr key={c.docNo} className="border-t border-[var(--border)]"><td className={td}>{c.kind === 'CN' ? 'Credit' : 'Debit'}{c.registered ? '' : ' (unregistered)'}</td><td className={td}>{c.party}</td><td className={td}>{c.gstin ?? '—'}</td><td className={td}>{c.docNo}</td><td className={td}>{dmy(c.docDate)}</td><td className={tdr}>{inr(c.taxable)}</td><td className={tdr}>{inr(c.tax)}</td></tr>)}
            </RTable>
            <h3 className="text-sm font-semibold">HSN / SAC summary</h3>
            <RTable head={['HSN / SAC', 'UQC', 'Qty', 'Rate %', 'Taxable', 'CGST', 'SGST', 'IGST']} right={[2, 4, 5, 6, 7]}>
              {g1.hsn.map((h) => <tr key={`${h.hsn}-${h.rate}`} className="border-t border-[var(--border)]"><td className={td}>{h.hsn}</td><td className={td}>{h.uom}</td><td className={tdr}>{Number(h.qty)}</td><td className={td}>{h.rate}</td><td className={tdr}>{inr(h.taxable)}</td><td className={tdr}>{inr(h.cgst)}</td><td className={tdr}>{inr(h.sgst)}</td><td className={tdr}>{inr(h.igst)}</td></tr>)}
            </RTable>
          </div>
        ) : null}
        {tab === 'g3' && g3 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <RTable head={['Section', 'Taxable', 'IGST', 'CGST', 'SGST']} right={[1, 2, 3, 4]}>
              {([['3.1(a) Outward taxable supplies', g3.outward], ['3.1(d) Inward supplies under reverse charge', g3.reverseCharge], ['4(A) ITC available (net of debit notes)', g3.itc]] as const).map(([l, t]) => (
                <tr key={l} className="border-t border-[var(--border)]"><td className={td}>{l}</td><td className={tdr}>{inr(t.taxable)}</td><td className={tdr}>{inr(t.igst)}</td><td className={tdr}>{inr(t.cgst)}</td><td className={tdr}>{inr(t.sgst)}</td></tr>
              ))}
            </RTable>
            <Panel title="Tax payable in cash (after ITC set-off)">
              <div className="grid grid-cols-4 gap-2 text-sm"><span className="text-xs text-[var(--ink-muted)]">IGST</span><span className="text-xs text-[var(--ink-muted)]">CGST</span><span className="text-xs text-[var(--ink-muted)]">SGST</span><span className="text-xs text-[var(--ink-muted)]">Total</span>
                <span className="tabular-nums">{inr(g3.cashPayable.igst)}</span><span className="tabular-nums">{inr(g3.cashPayable.cgst)}</span><span className="tabular-nums">{inr(g3.cashPayable.sgst)}</span><span className="font-semibold tabular-nums">{inr(g3.cashPayable.total)}</span></div>
              <div className="mt-2 text-xs text-[var(--ink-muted)]">Credit carried forward: IGST {inr(g3.creditCarriedForward.igst)} · CGST {inr(g3.creditCarriedForward.cgst)} · SGST {inr(g3.creditCarriedForward.sgst)}. Reverse-charge tax is paid in cash. Check against GSTR-2B before filing.</div>
            </Panel>
          </div>
        ) : null}
        {tab === 'tds' && tds ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2"><h3 className="text-sm font-semibold">Deducted by customers (receivable) — {inr(tds.totalReceivable)}</h3>
              <RTable head={['Receipt', 'Date', 'Customer', 'Gross', 'TDS']} right={[3, 4]}>{!tds.receivable.length ? <tr><td colSpan={5}><Empty>None.</Empty></td></tr> : null}{tds.receivable.map((r) => <tr key={r.id} className="border-t border-[var(--border)]"><td className={td}>{r.docNo}</td><td className={td}>{dmy(r.date)}</td><td className={td}>{r.party}</td><td className={tdr}>{inr(r.gross)}</td><td className={tdr}>{inr(r.tds)}</td></tr>)}</RTable></div>
            <div className="space-y-2"><h3 className="text-sm font-semibold">Deducted by us on payments (pay by the 7th) — {inr(tds.totalPayable)}</h3>
              <RTable head={['Payment', 'Date', 'Vendor', 'Section', 'Gross', 'TDS']} right={[4, 5]}>{!tds.payable.length ? <tr><td colSpan={6}><Empty>None.</Empty></td></tr> : null}{tds.payable.map((r) => <tr key={r.id} className="border-t border-[var(--border)]"><td className={td}>{r.docNo}</td><td className={td}>{dmy(r.date)}</td><td className={td}>{r.party}</td><td className={td}>{r.section ?? '—'}</td><td className={tdr}>{inr(r.gross)}</td><td className={tdr}>{inr(r.tds)}</td></tr>)}</RTable></div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
