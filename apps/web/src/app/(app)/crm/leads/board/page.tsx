'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Phone, Plus, Upload } from 'lucide-react';
import { LEAD_STAGES } from '@sumesh/domain';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, ErrorNote, PageHeader, SelectIn, dmy, inr } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Card = { id: string; docNo: string; docDate: string; stage: string; name: string; contact: string | null; phone: string | null; city: string | null; source: string | null; requirement: string | null; expectedValue: string | null; nextFollowUp: string | null };
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const MOVABLE = new Set(['NEW', 'CONTACTED', 'QUALIFIED']);

/** Lead kanban: drag a card (or use its stage menu) to move it. Enquiry / lost are set by converting / marking lost. */
export default function LeadBoard() {
  const { can } = useCompany();
  const [cards, setCards] = useState<Card[] | null>(null);
  const [mine, setMine] = useState(false);
  const [error, setError] = useState('');
  const [drag, setDrag] = useState<string | null>(null);
  const load = useCallback(() => { api<Card[]>(`/crm/leads/board?mine=${mine}`).then(setCards).catch((e) => setError(e.message)); }, [mine]);
  useEffect(load, [load]);

  const move = async (id: string, stage: string) => {
    const c = cards?.find((x) => x.id === id);
    if (!c || c.stage === stage) return;
    if (!MOVABLE.has(stage)) { toast.error(stage === 'LOST' ? 'Open the lead and use “Mark lost” so the reason is recorded.' : 'Convert the lead to an enquiry from the lead screen (F9).'); return; }
    setCards((cs) => cs?.map((x) => (x.id === id ? { ...x, stage } : x)) ?? null);
    try { await api(`/crm/leads/${id}/stage`, { method: 'POST', body: JSON.stringify({ stage }) }); }
    catch (e) { toast.error((e as Error).message); load(); }
  };

  return (
    <div>
      <PageHeader crumbs={[{ label: 'Leads', href: '/crm/leads' }]} title="Lead board" sub={cards ? `${cards.length} leads` : null} actions={<>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />Only mine</label>
        {can('crm:create') ? <Link href="/crm/leads/import"><Btn><Upload className="h-3.5 w-3.5" />Import IndiaMART</Btn></Link> : null}
        {can('crm:create') ? <Link href="/crm/leads/new"><Btn kind="primary"><Plus className="h-3.5 w-3.5" />New lead</Btn></Link> : null}
      </>} />
      <div className="p-4">
        <ErrorNote>{error}</ErrorNote>
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
          {LEAD_STAGES.map((st) => {
            const list = (cards ?? []).filter((c) => c.stage === st.value);
            return (
              <section key={st.value} aria-label={st.label} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) void move(drag, st.value); setDrag(null); }}
                className={`flex min-h-40 flex-col rounded-md border border-[var(--border)] ${st.value === 'LOST' ? 'bg-red-50/40' : 'bg-[var(--surface-muted)]'}`}>
                <h2 className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2 text-xs font-semibold uppercase text-[var(--ink-muted)]">{st.label}<span className="rounded bg-white px-1.5 text-[11px]">{list.length}</span></h2>
                <ul className="flex-1 space-y-2 p-2">
                  {list.map((c) => (
                    <li key={c.id} draggable={MOVABLE.has(c.stage)} onDragStart={() => setDrag(c.id)} className="rounded border border-[var(--border)] bg-white p-2 text-xs shadow-sm">
                      <Link href={`/crm/leads/${c.id}`} className="block font-medium text-[var(--navy)] hover:underline">{c.name || c.docNo}</Link>
                      <div className="text-[var(--ink-muted)]">{c.docNo} · {dmy(c.docDate)}{c.source ? ` · ${c.source}` : ''}</div>
                      {c.requirement ? <p className="mt-1 line-clamp-2">{c.requirement}</p> : null}
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[var(--ink-muted)]">
                        {c.phone ? <a href={`tel:${c.phone}`} className="flex items-center gap-0.5 hover:text-[var(--navy)]"><Phone className="h-3 w-3" />{c.phone}</a> : null}
                        {c.city ? <span>{c.city}</span> : null}
                        {c.expectedValue ? <span>{inr(c.expectedValue, 0)}</span> : null}
                      </div>
                      {c.nextFollowUp ? <div className={`mt-1 ${c.nextFollowUp <= today() ? 'font-medium text-amber-700' : 'text-[var(--ink-muted)]'}`}>Follow up {dmy(c.nextFollowUp)}</div> : null}
                      {MOVABLE.has(c.stage) ? (
                        <SelectIn aria-label="Move to stage" className="mt-1.5 h-7 text-xs" value={c.stage} options={LEAD_STAGES.filter((s) => MOVABLE.has(s.value)).map((s) => ({ value: s.value, label: s.label }))} onChange={(e) => void move(c.id, e.target.value)} />
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
