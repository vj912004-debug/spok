'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, Loader2, Sparkles, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

type AssistType =
  | 'customer_organize'
  | 'quotation_description'
  | 'service_report'
  | 'followup_message'
  | 'purchase_description'
  | 'lead_score'
  | 'payment_reminder';

export type LeadScoreSuggestion = {
  id: string;
  leadCode: string;
  company: string;
  status: string;
  priority: string;
  suggestedScore: number;
  suggestedPriority?: string;
  rationale: string;
};

type Props = {
  assistType: AssistType;
  getInput: () => string;
  /** Called with editable plain text for text drafts. */
  onApply: (draft: string) => void;
  /** Structured apply for lead scoring (preferred over dumping JSON). */
  onApplyLeadScores?: (rows: LeadScoreSuggestion[]) => void | Promise<void>;
  label?: string;
  module?: string;
};

function parseLeadScores(draft: unknown): LeadScoreSuggestion[] | null {
  let value = draft;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(value) || value.length === 0) return null;
  if (!value.every((row) => row && typeof row === 'object' && 'leadCode' in row && 'suggestedScore' in row)) {
    return null;
  }
  return value as LeadScoreSuggestion[];
}

function priorityFromScore(score: number, existing?: string) {
  if (existing && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(existing)) return existing;
  if (score >= 80) return 'URGENT';
  if (score >= 65) return 'HIGH';
  if (score >= 50) return 'MEDIUM';
  return 'LOW';
}

function scoreTone(score: number) {
  if (score >= 75) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (score >= 55) return 'bg-amber-50 text-amber-900 border-amber-200';
  return 'bg-[var(--surface-muted)] text-[var(--ink-muted)] border-[var(--border)]';
}

export function AiAssistButton({
  assistType,
  getInput,
  onApply,
  onApplyLeadScores,
  label = 'AI Assist',
  module,
}: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [draftData, setDraftData] = useState<unknown>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [confidence, setConfidence] = useState<number | null>(null);
  const [confidenceLabel, setConfidenceLabel] = useState('');
  const [sources, setSources] = useState<Array<{ type: string; label: string; detail?: string }>>([]);

  const leadScores = useMemo(() => parseLeadScores(draftData ?? draftText), [draftData, draftText]);
  const isLeadScore = assistType === 'lead_score' && Boolean(leadScores?.length);

  async function run() {
    const input = getInput().trim();
    if (!input) {
      setError('Add some notes or context first.');
      setOpen(true);
      return;
    }
    setOpen(true);
    setBusy(true);
    setError('');
    setDraftText('');
    setDraftData(null);
    setSelected({});
    setConfidence(null);
    setConfidenceLabel('');
    setSources([]);
    try {
      const res = await api<{
        draft: string | object | null;
        note?: string;
        error?: string;
        confidence?: number;
        confidenceLabel?: string;
        sources?: Array<{ type: string; label: string; detail?: string }>;
      }>('/ai/assist', {
        method: 'POST',
        timeoutMs: 60000,
        body: JSON.stringify({ assistType, input, module }),
      });
      const raw = res.draft;
      const scores = parseLeadScores(raw);
      if (scores) {
        setDraftData(scores);
        setDraftText('');
        setSelected(Object.fromEntries(scores.map((s) => [s.id, true])));
      } else if (typeof raw === 'string') {
        setDraftText(raw);
        setDraftData(null);
      } else if (raw && typeof raw === 'object') {
        // Prefer readable text for object drafts; keep structured data for copy.
        setDraftData(raw);
        setDraftText(JSON.stringify(raw, null, 2));
      } else {
        setDraftText('');
        setDraftData(null);
      }
      setNote(res.note || 'Draft only — review before saving.');
      setConfidence(typeof res.confidence === 'number' ? res.confidence : null);
      setConfidenceLabel(res.confidenceLabel || '');
      setSources(Array.isArray(res.sources) ? res.sources : []);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI assist failed');
    } finally {
      setBusy(false);
    }
  }

  async function applyLeadScores(rows: LeadScoreSuggestion[]) {
    if (!rows.length) return;
    setApplying(true);
    setError('');
    try {
      if (onApplyLeadScores) {
        await onApplyLeadScores(rows);
      } else {
        onApply(JSON.stringify(rows, null, 2));
      }
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply suggestions');
    } finally {
      setApplying(false);
    }
  }

  const copyPayload = isLeadScore
    ? (leadScores || [])
        .map(
          (s) =>
            `${s.leadCode}\t${s.company}\t${s.suggestedScore}\t${priorityFromScore(s.suggestedScore, s.suggestedPriority)}\t${s.rationale}`,
        )
        .join('\n')
    : draftText;

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={() => void run()}>
        <Sparkles className="h-3.5 w-3.5" />
        {label}
      </Button>

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="max-h-[85vh] w-full max-w-xl overflow-auto rounded-lg bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  {isLeadScore ? 'AI lead scores' : 'AI suggestion'}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">{note || 'Review before applying.'}</p>
                {confidence != null ? (
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Confidence:{' '}
                    <Badge tone={confidence >= 0.65 ? 'success' : confidence >= 0.5 ? 'warning' : 'neutral'}>
                      {Math.round(confidence * 100)}%{confidenceLabel ? ` · ${confidenceLabel}` : ''}
                    </Badge>
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                className="rounded-md p-1 hover:bg-[var(--surface-muted)]"
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!busy && sources.length ? (
              <div className="mb-3 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
                <p className="text-[10px] font-medium uppercase text-[var(--ink-muted)]">Sources</p>
                <ul className="mt-1 space-y-0.5 text-xs text-[var(--ink-muted)]">
                  {sources.map((s, i) => (
                    <li key={`${s.type}-${i}`}>
                      <span className="font-medium text-[var(--ink)]">{s.label}</span>
                      {s.detail ? ` — ${s.detail}` : ''}
                      <span className="text-[var(--ink-faint)]"> ({s.type})</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {busy ? (
              <p className="flex items-center gap-2 text-sm text-[var(--ink-muted)]">
                <Loader2 className="h-4 w-4 animate-spin" /> Generating draft…
              </p>
            ) : null}
            {error ? <p className="mb-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p> : null}

            {!busy && isLeadScore && leadScores ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                  <span>{leadScores.length} open lead(s)</span>
                  <button
                    type="button"
                    className="text-[var(--navy)] hover:underline"
                    onClick={() => {
                      const allOn = leadScores.every((s) => selected[s.id]);
                      setSelected(Object.fromEntries(leadScores.map((s) => [s.id, !allOn])));
                    }}
                  >
                    {leadScores.every((s) => selected[s.id]) ? 'Clear all' : 'Select all'}
                  </button>
                </div>
                <ul className="max-h-[50vh] space-y-2 overflow-auto pr-1">
                  {leadScores.map((row) => {
                    const nextPriority = priorityFromScore(row.suggestedScore, row.suggestedPriority);
                    const changed = nextPriority !== row.priority;
                    return (
                      <li
                        key={row.id}
                        className={`rounded-md border p-3 ${scoreTone(row.suggestedScore)}`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            className="mt-1"
                            checked={Boolean(selected[row.id])}
                            onChange={(e) =>
                              setSelected((prev) => ({ ...prev, [row.id]: e.target.checked }))
                            }
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-[var(--ink)]">{row.leadCode}</p>
                              <Badge>{row.status}</Badge>
                              <span className="text-lg font-bold tabular-nums">{row.suggestedScore}</span>
                            </div>
                            <p className="truncate text-sm text-[var(--ink)]">{row.company}</p>
                            <p className="mt-1 text-xs text-[var(--ink-muted)]">{row.rationale}</p>
                            <p className="mt-2 text-xs">
                              Priority:{' '}
                              <span className="font-medium">{row.priority}</span>
                              {changed ? (
                                <>
                                  {' → '}
                                  <span className="font-semibold text-[var(--navy)]">{nextPriority}</span>
                                </>
                              ) : (
                                <span className="text-[var(--ink-muted)]"> (unchanged)</span>
                              )}
                            </p>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={applying || !changed}
                            onClick={() => void applyLeadScores([{ ...row, suggestedPriority: nextPriority }])}
                          >
                            Apply
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {!busy && !isLeadScore && draftText ? (
              <textarea
                className="min-h-[160px] w-full rounded-md border border-[var(--border)] p-3 text-sm outline-none focus:border-[var(--navy)]"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
              />
            ) : null}

            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Dismiss
              </Button>
              {(draftText || isLeadScore) && !busy ? (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void navigator.clipboard.writeText(copyPayload)}
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                  {isLeadScore && leadScores ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={applying || !leadScores.some((s) => selected[s.id])}
                      onClick={() => {
                        const rows = leadScores
                          .filter((s) => selected[s.id])
                          .map((s) => ({
                            ...s,
                            suggestedPriority: priorityFromScore(s.suggestedScore, s.suggestedPriority),
                          }));
                        void applyLeadScores(rows);
                      }}
                    >
                      {applying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      Apply selected priorities
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        onApply(draftText);
                        setOpen(false);
                      }}
                    >
                      <Check className="h-3.5 w-3.5" /> Apply draft
                    </Button>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
