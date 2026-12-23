'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Btn, SelectIn, dmy, inr } from './kit';
import { toast } from './toast';
import type { Line } from './doc-form';

type Template = {
  id: string; code: string; name: string; validTo: string | null;
  lines: { itemId: string | null; itemLabel: string | null; description: string; hsn: string; uom: string; qty: string; rate: string; taxRatePct: string; source: string }[];
};
type Previous = { id: string; docNo: string; docDate: string; status: string; grandTotal: string; label?: string };
type Copied = {
  source: { docNo: string; docDate: string };
  warning: string | null;
  lines: { itemId: string | null; itemLabel: string | null; description: string; hsn: string; uom: string; qty: string; rate: string; discountPct: string; taxRatePct: string; machineId: string | null; machineLabel: string | null }[];
};

let seq = 0;
const key = () => `reuse${Date.now()}_${++seq}`;

/** Adds lines from an approved price list or from an earlier quotation of the selected customer. */
export function ReuseLines({ type, customerId, lines, onChange }: {
  type: string; customerId: string | null; lines: Line[]; onChange: (lines: Line[]) => void;
}) {
  const [previous, setPrevious] = useState<Previous[]>([]);
  useEffect(() => {
    setPrevious([]);
    setPreviousId('');
    if (!customerId) return;
    api<{ recentQuotations: Previous[] }>(`/workspace/party/customer/${customerId}`).then((r) => setPrevious(r.recentQuotations)).catch(() => undefined);
  }, [customerId]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [previousId, setPreviousId] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<Template[]>('/workspace/charge-templates').then(setTemplates).catch(() => setTemplates([])); }, []);

  const append = (added: Line[]) => {
    const kept = lines.filter((l) => l.description.trim() || l.itemId);
    onChange([...kept, ...added]);
  };

  const addCharges = () => {
    const t = templates.find((x) => x.id === templateId);
    if (!t) return;
    const existing = new Set(lines.map((l) => l.description.trim().toLowerCase()));
    const fresh = t.lines.filter((l) => !existing.has(l.description.trim().toLowerCase()));
    if (!fresh.length) { toast.error('Those charges are already on this document.'); return; }
    append(fresh.map((l) => ({
      key: key(), itemId: l.itemId, itemLabel: l.itemLabel, description: l.description, hsn: l.hsn, uom: l.uom || 'NOS', qty: l.qty, rate: l.rate,
      discountPct: '0', taxRatePct: l.taxRatePct, machineId: null, warehouseId: null, serialNo: '', batchNo: '', data: { source: l.source, standardCharge: true },
    })));
    toast.ok(`Added ${fresh.length} charge line(s) from ${t.name}. ${t.lines.length - fresh.length ? `${t.lines.length - fresh.length} duplicate line(s) skipped.` : ''}`.trim());
  };

  const copyPrevious = async () => {
    if (!customerId || !previousId) return;
    setBusy(true);
    try {
      const r = await api<Copied>(`/workspace/party/customer/${customerId}/copy-quotation`, { method: 'POST', body: JSON.stringify({ quotationId: previousId, docType: type }) });
      append(r.lines.map((l) => ({
        key: key(), itemId: l.itemId, itemLabel: l.itemLabel, description: l.description, hsn: l.hsn, uom: l.uom || 'NOS', qty: l.qty, rate: l.rate,
        discountPct: l.discountPct, taxRatePct: l.taxRatePct, machineId: l.machineId, machineLabel: l.machineLabel, warehouseId: null, serialNo: '', batchNo: '',
        data: { source: `Copied from ${r.source.docNo}` },
      })));
      if (r.warning) toast.error(r.warning);
      else toast.ok(`Copied ${r.lines.length} line(s) from ${r.source.docNo} into this new draft. Review the rates before saving.`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  if (!templates.length && !(customerId && previous.length)) return null;
  const template = templates.find((t) => t.id === templateId);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-[var(--border)] bg-white px-3 py-2 text-xs">
      {templates.length ? (
        <>
          <span className="font-medium text-[var(--ink-muted)]">Standard charges</span>
          <SelectIn aria-label="Standard charge template" value={templateId} onChange={(e) => setTemplateId(e.target.value)} placeholder="Choose a price list" options={templates.map((t) => ({ value: t.id, label: `${t.name} (${t.lines.length})` }))} className="!w-56" />
          <Btn size="xs" disabled={!templateId} onClick={addCharges}>Add charges</Btn>
          {template ? <span className="text-[var(--ink-muted)]">{template.lines.map((l) => `${l.description} ${inr(l.rate)}`).join(' · ')}</span> : null}
        </>
      ) : null}
      {customerId && previous.length ? (
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <span className="font-medium text-[var(--ink-muted)]">Previous quotation</span>
          <SelectIn aria-label="Previous quotation" value={previousId} onChange={(e) => setPreviousId(e.target.value)} placeholder="Choose" options={previous.map((q) => ({ value: q.id, label: `${q.label ?? 'Quotation'} ${q.docNo} · ${dmy(q.docDate)} · ${inr(q.grandTotal)}` }))} className="!w-72" />
          <Btn size="xs" disabled={!previousId || busy} onClick={() => void copyPrevious()}>Copy lines</Btn>
        </span>
      ) : null}
    </div>
  );
}
