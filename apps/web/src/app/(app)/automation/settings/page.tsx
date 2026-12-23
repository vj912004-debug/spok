'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plug, Power, RefreshCw, Save, Unplug } from 'lucide-react';
import { api } from '@/lib/api';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextIn, dmy } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type IntegrationItem = {
  key: string;
  name: string;
  category: string;
  connected: boolean;
  enabled: boolean;
  detail: string;
  config: Record<string, unknown>;
  lastSync: { status: string; recordCount: number; error: string | null; startedAt: string } | null;
};

const FIELD_SPEC: Record<string, { field: string; label: string; secret?: boolean; placeholder?: string; kind?: 'select'; options?: string[] }[]> = {
  claude: [
    { field: 'model', label: 'Preferred Model', placeholder: 'claude-opus-5-5 / nvidia/nemotron-3.5-lightning-30b-a3b' },
    { field: 'monthlyLimitUsd', label: 'Monthly Usage Cap (USD)', placeholder: '50' },
  ],
  gmail: [
    { field: 'email', label: 'Mailbox Email', placeholder: 'office@sumeshpetroleum.com' },
    { field: 'clientId', label: 'Google OAuth Client ID' },
    { field: 'clientSecret', label: 'Google OAuth Client Secret', secret: true },
    { field: 'refreshToken', label: 'OAuth Refresh Token', secret: true },
    { field: 'syncFreqMin', label: 'Sync Frequency (minutes)', placeholder: '15' },
    { field: 'digestWhatsappTo', label: '9 AM Pending Digest WhatsApp No.', placeholder: '9825012345' },
  ],
  whatsapp: [
    { field: 'wabaId', label: 'Meta WABA ID' },
    { field: 'verifyToken', label: 'Webhook Verify Token', secret: true },
    { field: 'appSecret', label: 'Meta App Secret (HMAC)', secret: true },
  ],
  google_calendar: [
    { field: 'calendarId', label: 'Calendar ID', placeholder: 'primary' },
    { field: 'clientId', label: 'OAuth Client ID' },
    { field: 'clientSecret', label: 'OAuth Client Secret', secret: true },
    { field: 'refreshToken', label: 'OAuth Refresh Token', secret: true },
  ],
  outlook: [
    { field: 'email', label: 'Microsoft 365 Email' },
    { field: 'tenantId', label: 'Azure Tenant ID' },
    { field: 'clientId', label: 'Application Client ID' },
    { field: 'clientSecret', label: 'Client Secret', secret: true },
    { field: 'refreshToken', label: 'OAuth Refresh Token', secret: true },
  ],
  tally: [
    { field: 'host', label: 'Local Bridge / VPN Host', placeholder: '127.0.0.1' },
    { field: 'port', label: 'Tally XML Port', placeholder: '9000' },
    { field: 'companyName', label: 'Tally Company Name', placeholder: 'Sumesh Petroleum Pvt Ltd' },
    { field: 'connectionType', label: 'Method', kind: 'select', options: ['xml', 'odbc', 'local_bridge'] },
    { field: 'writeBackEnabled', label: 'Allow Write-Back Request (default false)', kind: 'select', options: ['false', 'true'] },
  ],
  shanti: [
    { field: 'method', label: 'Integration Method Priority', kind: 'select', options: ['csv_export', 'rest_api', 'db_view', 'rpa'] },
    { field: 'endpointUrl', label: 'Official API / DB View URL (if available)' },
    { field: 'apiKey', label: 'API Key / Token', secret: true },
  ],
  workflows: [
    { field: 'n8nWebhookUrl', label: 'n8n Webhook URL (optional)' },
    { field: 'makeWebhookUrl', label: 'Make.com Webhook URL (optional)' },
    { field: 'webhookSecret', label: 'Webhook Signing Secret', secret: true },
  ],
  clickup_trello: [
    { field: 'provider', label: 'Provider', kind: 'select', options: ['disabled', 'clickup', 'trello'] },
    { field: 'workspaceId', label: 'List / Board ID' },
    { field: 'token', label: 'API Token', secret: true },
  ],
};

export default function AutomationIntegrationSettingsPage() {
  const [items, setItems] = useState<IntegrationItem[]>([]);
  const [masterEnabled, setMasterEnabled] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const res = await api<{ masterEnabled: boolean; integrations: IntegrationItem[] }>('/automation/integrations');
      setMasterEnabled(res.masterEnabled);
      setItems(res.integrations);
      const init: Record<string, Record<string, string>> = {};
      for (const it of res.integrations) {
        const row: Record<string, string> = {};
        for (const spec of FIELD_SPEC[it.key] ?? []) {
          if (!spec.secret && it.config[spec.field] !== undefined) row[spec.field] = String(it.config[spec.field]);
        }
        init[it.key] = row;
      }
      setDrafts(init);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const act = async (key: string, op: 'save' | 'test' | 'toggle' | 'disconnect', currentEnabled?: boolean) => {
    setBusy(`${key}:${op}`);
    try {
      if (op === 'save') {
        await api(`/automation/integrations/${key}`, { method: 'PUT', body: JSON.stringify(drafts[key] ?? {}) });
        toast.ok('Credentials & settings encrypted and saved');
      } else if (op === 'test') {
        const r = await api<{ ok: boolean; detail: string }>(`/automation/integrations/${key}/test`, { method: 'POST', body: '{}' });
        if (r.ok) toast.ok(r.detail);
        else toast.error(r.detail);
      } else if (op === 'toggle') {
        await api(`/automation/integrations/${key}/toggle`, { method: 'POST', body: JSON.stringify({ enabled: !currentEnabled }) });
        toast.ok(`${!currentEnabled ? 'Enabled' : 'Disabled'} ${key}`);
      } else if (op === 'disconnect') {
        await api(`/automation/integrations/${key}/disconnect`, { method: 'POST', body: '{}' });
        toast.ok(`Disconnected ${key}`);
      }
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <PageHeader
        title="Integration Settings"
        sub={`Encrypted server-side credentials & connection lifecycle. Master switch: ${masterEnabled ? 'Enabled' : 'Disabled'}.`}
        actions={<>
          <Link href="/integrations"><Btn size="sm" kind="secondary">SMTP / QR / GSTIN Settings →</Btn></Link>
          <Btn size="sm" kind="ghost" onClick={() => void load()}><RefreshCw className="h-3.5 w-3.5" /></Btn>
        </>}
      />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>
        {!items.length && !error ? <Empty>Loading integrations…</Empty> : null}
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((it) => {
            const specs = FIELD_SPEC[it.key] ?? [];
            const form = drafts[it.key] ?? {};
            return (
              <Panel
                key={it.key}
                title={<span className="flex items-center gap-2"><Plug className="h-4 w-4 text-[var(--navy)]" />{it.name}</span>}
                actions={<span className={`rounded px-2 py-0.5 text-[11px] font-medium ${it.connected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{it.connected ? 'Connected' : 'Pending config'}</span>}
              >
                <p className="mb-2 text-xs text-[var(--ink-muted)]">{it.detail}</p>
                {it.lastSync ? (
                  <div className="mb-3 rounded bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--ink-muted)]">
                    Last sync: <b>{it.lastSync.status}</b> ({it.lastSync.recordCount} records) on {dmy(it.lastSync.startedAt)}{it.lastSync.error ? ` · ${it.lastSync.error}` : ''}
                  </div>
                ) : null}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {specs.map((sp) => (
                    <Field key={sp.field} label={sp.secret && it.config[`has${sp.field[0]!.toUpperCase()}${sp.field.slice(1)}`] ? `${sp.label} (saved)` : sp.label}>
                      {sp.kind === 'select' ? (
                        <SelectIn
                          value={form[sp.field] ?? sp.options?.[0] ?? ''}
                          onChange={(e) => setDrafts({ ...drafts, [it.key]: { ...form, [sp.field]: e.target.value } })}
                          options={(sp.options ?? []).map((o) => ({ value: o, label: o }))}
                        />
                      ) : (
                        <TextIn
                          type={sp.secret ? 'password' : 'text'}
                          value={form[sp.field] ?? ''}
                          placeholder={sp.secret && it.config[`has${sp.field[0]!.toUpperCase()}${sp.field.slice(1)}`] ? '••••••••' : sp.placeholder}
                          onChange={(e) => setDrafts({ ...drafts, [it.key]: { ...form, [sp.field]: e.target.value } })}
                        />
                      )}
                    </Field>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-2.5">
                  <Btn size="xs" kind="primary" disabled={!!busy} onClick={() => void act(it.key, 'save')}><Save className="h-3 w-3" />Save</Btn>
                  <Btn size="xs" kind="secondary" disabled={!!busy} onClick={() => void act(it.key, 'test')}><CheckCircle2 className="h-3 w-3" />Test</Btn>
                  <Btn size="xs" kind="ghost" disabled={!!busy} onClick={() => void act(it.key, 'toggle', it.enabled)}><Power className="h-3 w-3" />{it.enabled ? 'Disable' : 'Enable'}</Btn>
                  <Btn size="xs" kind="danger" disabled={!!busy} onClick={() => void act(it.key, 'disconnect')}><Unplug className="h-3 w-3" />Disconnect</Btn>
                </div>
              </Panel>
            );
          })}
        </div>
      </div>
    </div>
  );
}
