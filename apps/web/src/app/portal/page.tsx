'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, apiDownload } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Btn, Empty, ErrorNote, Field, Panel, SelectIn, StatusBadge, TextArea, TextIn, dmy, inr } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Doc = { id: string; docType: string; label: string; docNo: string; docDate: string; status: string; grandTotal: string; balanceDue: string };
type Summary = {
  kind: 'CUSTOMER' | 'VENDOR';
  party: { companyName: string; customerCode?: string; vendorCode?: string; gstin?: string | null } | null;
  user: { name: string; email: string };
  documents: Doc[];
  legacyInvoices?: { id: string; invoiceNo: string; invoiceDate: string; status: string; totalAmount: string; amountPaid: string }[];
  legacyQuotations?: { id: string; quotationNo: string; createdAt: string; status: string; totalAmount: string }[];
};

export default function PortalPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [req, setReq] = useState({ type: 'SERVICE', subject: '', details: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace('/login'); return; }
    api<Summary>('/portal/summary').then(setData).catch((e) => setError((e as Error).message));
  }, [loading, user, router]);

  const pdf = async (id: string) => {
    try { await apiDownload(`/portal/documents/${id}/pdf`, { open: true }); } catch (e) { toast.error((e as Error).message); }
  };
  const submit = async () => {
    setBusy(true);
    try {
      const r = await api<{ docNo: string; message: string }>('/portal/requests', { method: 'POST', body: JSON.stringify(req) });
      toast.ok(`${r.message} Reference ${r.docNo}.`);
      setReq({ type: data?.kind === 'VENDOR' ? 'RFQ_RESPONSE' : 'SERVICE', subject: '', details: '' });
      api<Summary>('/portal/summary').then(setData).catch(() => undefined);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  const docs = (data?.documents ?? []).filter((d) => !filter || d.docType === filter);
  const types = Array.from(new Set((data?.documents ?? []).map((d) => d.docType)));

  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <header className="flex h-14 items-center gap-3 bg-[var(--navy-deep)] px-4 text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded bg-teal-500 text-xs font-bold">SP</span>
        <div className="leading-tight">
          <div className="text-sm font-semibold">Sumesh Petroleum</div>
          <div className="text-[10px] uppercase tracking-wider text-teal-200">{data?.kind === 'VENDOR' ? 'Vendor portal' : 'Customer portal'}</div>
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs">
          <span className="hidden sm:inline">{data?.user.name || user?.email}</span>
          <Btn size="xs" onClick={() => { logout(); router.replace('/login'); }}>Sign out</Btn>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-3 p-4">
        <ErrorNote>{error}</ErrorNote>
        {data?.party ? (
          <div className="rounded-md border border-[var(--border)] bg-white p-4">
            <h1 className="text-lg font-semibold">{data.party.companyName}</h1>
            <p className="text-xs text-[var(--ink-muted)]">{data.party.customerCode ?? data.party.vendorCode}{data.party.gstin ? ` · GSTIN ${data.party.gstin}` : ''}</p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">This portal shows only documents linked to your account.</p>
          </div>
        ) : null}
        <Panel title="Documents" actions={<SelectIn aria-label="Document type" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="All types" options={types.map((t) => ({ value: t, label: data?.documents.find((d) => d.docType === t)?.label ?? t }))} className="!w-52" />}>
          {!data && !error ? <Empty>Loading…</Empty> : !docs.length ? <Empty>No documents are available yet.</Empty> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Document</th><th>Number</th><th>Date</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Balance</th><th /></tr></thead>
                <tbody>{docs.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--border)]">
                    <td className="py-1.5">{d.label}</td><td className="font-medium">{d.docNo}</td><td>{dmy(d.docDate)}</td><td><StatusBadge status={d.status} /></td>
                    <td className="text-right tabular-nums">{inr(d.grandTotal)}</td><td className="text-right tabular-nums">{inr(d.balanceDue)}</td>
                    <td className="text-right"><Btn size="xs" onClick={() => void pdf(d.id)}>PDF</Btn></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </Panel>
        {data?.legacyInvoices?.length ? (
          <Panel title="Earlier invoices">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Invoice</th><th>Date</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Paid</th></tr></thead>
              <tbody>{data.legacyInvoices.map((i) => <tr key={i.id} className="border-b border-[var(--border)]"><td className="py-1.5">{i.invoiceNo}</td><td>{dmy(i.invoiceDate)}</td><td>{i.status.toLowerCase()}</td><td className="text-right">{inr(i.totalAmount)}</td><td className="text-right">{inr(i.amountPaid)}</td></tr>)}</tbody>
            </table>
          </Panel>
        ) : null}
        {data?.legacyQuotations?.length ? (
          <Panel title="Earlier quotations">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Quotation</th><th>Date</th><th>Status</th><th className="text-right">Total</th></tr></thead>
              <tbody>{data.legacyQuotations.map((q) => <tr key={q.id} className="border-b border-[var(--border)]"><td className="py-1.5">{q.quotationNo}</td><td>{dmy(q.createdAt)}</td><td>{q.status.toLowerCase()}</td><td className="text-right">{inr(q.totalAmount)}</td></tr>)}</tbody>
            </table>
          </Panel>
        ) : null}
        {data ? (
          <Panel title={data.kind === 'VENDOR' ? 'Send an update to Sumesh Petroleum' : 'Raise a request'}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Request type"><SelectIn value={req.type} onChange={(e) => setReq({ ...req, type: e.target.value })} options={data.kind === 'VENDOR'
                ? [{ value: 'RFQ_RESPONSE', label: 'RFQ response' }, { value: 'DELIVERY', label: 'Delivery confirmation' }, { value: 'INVOICE', label: 'Invoice submission' }, { value: 'CONTACT', label: 'Contact or document update' }]
                : [{ value: 'SERVICE', label: 'Service request or complaint' }, { value: 'QUOTATION', label: 'Quotation request' }, { value: 'RENTAL', label: 'Rental inquiry' }]} /></Field>
              <Field label="Subject" span={2}><TextIn value={req.subject} onChange={(e) => setReq({ ...req, subject: e.target.value })} /></Field>
              <Field label="Details" required span={3}><TextArea value={req.details} onChange={(e) => setReq({ ...req, details: e.target.value })} /></Field>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Btn kind="primary" disabled={busy || req.details.trim().length < 5} onClick={() => void submit()}>Send request</Btn>
              <span className="text-xs text-[var(--ink-muted)]">{data.kind === 'VENDOR' ? 'Updates are sent for review and do not change purchase orders, receipts or payments.' : 'Requests are saved as drafts for the Sumesh team to review.'}</span>
            </div>
          </Panel>
        ) : null}
      </main>
    </div>
  );
}
