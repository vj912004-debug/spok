'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';

const LEVELS: { value: number; title: string; detail: string }[] = [
  { value: 1, title: 'Level 1 — Off / manual', detail: 'No AI suggestions; staff operate ERP only.' },
  { value: 2, title: 'Level 2 — Assist (default)', detail: 'Draft text, search, and recommendations; humans always confirm.' },
  { value: 3, title: 'Level 3 — Guided draft', detail: 'Stronger form drafts; never invents GST, stock, or money.' },
  { value: 4, title: 'Level 4 — Propose actions', detail: 'Can propose next workflow steps; still requires human approval.' },
  { value: 5, title: 'Level 5 — Autonomous (blocked)', detail: 'Not available in this deployment — cannot bypass approvals.' },
];

export default function AiSettingsPage() {
  const { hasPermission } = useAuth();
  const [settings, setSettings] = useState<any>(null);
  const [usage, setUsage] = useState<any>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  async function load() {
    try {
      setSettings(await api('/ai/settings'));
      setUsage(await api('/ai/usage'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (!hasPermission('roles:view')) return <p className="text-sm text-red-700">Admin access required</p>;

  async function save() {
    setMsg('');
    setError('');
    try {
      await api('/ai/settings', {
        method: 'POST',
        body: JSON.stringify({
          enabled: !!settings.enabled,
          extractionEnabled: settings.extractionEnabled !== false,
          retentionDays: Number(settings.retentionDays) || 90,
          monthlyBudgetUsd: settings.monthlyBudgetUsd ? Number(settings.monthlyBudgetUsd) : null,
          maxRequestsPerUser: settings.maxRequestsPerUser ? Number(settings.maxRequestsPerUser) : null,
          autonomyLevel: Number(settings.autonomyLevel) || 2,
        }),
      });
      setMsg('Saved. API keys remain in server environment only.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <p className="text-sm text-[var(--ink-muted)]">
        AI is optional. ERP stays fully functional when disabled. Secrets never appear in this UI. AI never invents
        money/stock/GST and never bypasses approvals.
      </p>
      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {msg ? <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p> : null}
      {settings ? (
        <div className="space-y-3 rounded-lg border border-[var(--border)] bg-white p-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!settings.enabled}
              onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
              disabled={!hasPermission('roles:edit')}
            />
            Enable AI features (org preference; still needs AI_ENABLED + AI_API_KEY on server)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.extractionEnabled !== false}
              onChange={(e) => setSettings({ ...settings, extractionEnabled: e.target.checked })}
              disabled={!hasPermission('roles:edit')}
            />
            Document extraction
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Autonomy level</legend>
            {LEVELS.map((l) => (
              <label key={l.value} className="flex items-start gap-2 text-sm">
                <input
                  type="radio"
                  className="mt-1"
                  name="autonomy"
                  checked={Number(settings.autonomyLevel || 2) === l.value}
                  onChange={() => setSettings({ ...settings, autonomyLevel: l.value })}
                  disabled={!hasPermission('roles:edit') || l.value === 5}
                />
                <span>
                  <span className="font-medium">{l.title}</span>
                  <span className="block text-xs text-[var(--ink-muted)]">{l.detail}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="block text-sm">
            Retention days
            <input
              type="number"
              className="mt-1 h-10 w-full rounded-md border px-3"
              value={settings.retentionDays ?? 90}
              onChange={(e) => setSettings({ ...settings, retentionDays: e.target.value })}
              disabled={!hasPermission('roles:edit')}
            />
          </label>
          <label className="block text-sm">
            Monthly budget (USD)
            <input
              type="number"
              className="mt-1 h-10 w-full rounded-md border px-3"
              value={settings.monthlyBudgetUsd ?? ''}
              onChange={(e) => setSettings({ ...settings, monthlyBudgetUsd: e.target.value })}
              disabled={!hasPermission('roles:edit')}
            />
          </label>
          <label className="block text-sm">
            Max requests per user / period
            <input
              type="number"
              className="mt-1 h-10 w-full rounded-md border px-3"
              value={settings.maxRequestsPerUser ?? ''}
              onChange={(e) => setSettings({ ...settings, maxRequestsPerUser: e.target.value })}
              disabled={!hasPermission('roles:edit')}
            />
          </label>
          <p className="text-xs text-[var(--ink-faint)]">{settings.note}</p>
          {hasPermission('roles:edit') ? <Button onClick={() => void save()}>Save</Button> : null}
        </div>
      ) : null}
      {usage ? (
        <div className="rounded-lg border border-[var(--border)] bg-white p-4 text-sm">
          <p className="font-semibold">Usage (last 30 days)</p>
          <p>
            Success {usage.success} · Failed {usage.failed}
          </p>
        </div>
      ) : null}

      <section className="space-y-3 rounded-lg border border-[var(--border)] bg-white p-4">
        <h3 className="text-sm font-semibold text-[var(--navy)]">AI security &amp; governance</h3>
        <p className="text-xs text-[var(--ink-muted)]">
          Catalogue V — policy is enforced in Nest (permissions, approvals, stock/finance guards). UI does not
          unlock Level-5 autonomy.
        </p>
        <ul className="space-y-2 text-sm">
          <li>
            <span className="font-medium">Expected business impact</span>
            <span className="block text-xs text-[var(--ink-muted)]">
              Assist drafts may save time; they never post GST/stock/money without a human save.
            </span>
          </li>
          <li>
            <span className="font-medium">Model gateway</span>
            <span className="block text-xs text-[var(--ink-muted)]">
              Provider keys live in server env only (`AI_ENABLED`, `AI_API_KEY`) — not editable here.
            </span>
          </li>
          <li>
            <span className="font-medium">Performance / cost</span>
            <span className="block text-xs text-[var(--ink-muted)]">
              Usage counters above; monthly budget soft-cap is advisory until billing integration.
            </span>
          </li>
          <li>
            <span className="font-medium">Engineering / quality / challan / rental enforcement</span>
            <span className="block text-xs text-[var(--ink-muted)]">
              Approvals, QC, challan custody, and rental conflict checks remain Nest-side — AI cannot bypass.
            </span>
          </li>
          <li>
            <span className="font-medium">Company data privacy</span>
            <span className="block text-xs text-[var(--ink-muted)]">
              Portal users only see linked `customerId` records; role permissions gate every module.
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}
