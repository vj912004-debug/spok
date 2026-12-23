'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Mail, MessageCircle, Save, Search, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { useCompany } from '@/lib/company';
import { Btn, Empty, ErrorNote, Field, PageHeader, Panel, SelectIn, TextIn } from '@/components/erp/kit';
import { toast } from '@/components/erp/toast';

type Row = { name: string; configured: boolean; detail: string };

type IntegrationConfig = {
  smtp: { configured: boolean; host: string; port: number; secure: boolean; user: string; from: string; hasPass: boolean };
  whatsapp: { configured: boolean; apiUrl: string; phoneNumberId: string; hasToken: boolean };
  gst: { configured: boolean; provider: string; apiUrl: string; hasApiKey: boolean };
};

type GstLookupTest = {
  valid: boolean;
  gstin?: string;
  pan?: string;
  stateName?: string;
  source?: string;
  legalName?: string;
  tradeName?: string;
  status?: string;
  constitution?: string;
  address?: string;
  city?: string;
  pincode?: string;
  note?: string;
  liveError?: string;
  error?: string;
};

export default function IntegrationsPage() {
  const { can } = useCompany();
  const canEdit = can('settings:edit');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');

  // Editable config states (secrets are write-only)
  const [smtp, setSmtp] = useState({ host: '', port: '587', secure: false, user: '', pass: '', from: '', hasPass: false });
  const [wa, setWa] = useState({ apiUrl: 'https://graph.facebook.com/v20.0', phoneNumberId: '', apiToken: '', hasToken: false });
  const [gst, setGst] = useState({ provider: 'auto', apiUrl: '', apiKey: '', hasApiKey: false });
  const [busy, setBusy] = useState('');

  // Test inputs
  const [testEmailTo, setTestEmailTo] = useState('');
  const [testWaTo, setTestWaTo] = useState('');
  const [testGstin, setTestGstin] = useState('');
  const [gstTestRes, setGstTestRes] = useState<GstLookupTest | null>(null);

  const applyData = (statusRows: Row[], cfg: IntegrationConfig) => {
    setRows(statusRows);
    setSmtp((p) => ({ ...p, host: cfg.smtp.host, port: String(cfg.smtp.port || 587), secure: cfg.smtp.secure, user: cfg.smtp.user, from: cfg.smtp.from, hasPass: cfg.smtp.hasPass, pass: '' }));
    setWa((p) => ({ ...p, apiUrl: cfg.whatsapp.apiUrl || 'https://graph.facebook.com/v20.0', phoneNumberId: cfg.whatsapp.phoneNumberId, hasToken: cfg.whatsapp.hasToken, apiToken: '' }));
    setGst((p) => ({ ...p, provider: cfg.gst.provider || 'auto', apiUrl: cfg.gst.apiUrl, hasApiKey: cfg.gst.hasApiKey, apiKey: '' }));
  };

  const load = useCallback(async () => {
    try {
      const [statusRows, cfg] = await Promise.all([
        api<Row[]>('/integrations/status'),
        api<IntegrationConfig>('/integrations/config'),
      ]);
      applyData(statusRows, cfg);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      api<Row[]>('/integrations/status'),
      api<IntegrationConfig>('/integrations/config'),
    ])
      .then(([statusRows, cfg]) => { if (active) applyData(statusRows, cfg); })
      .catch((e) => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);

  const saveSmtp = async () => {
    setBusy('smtp');
    try {
      const res = await api<{ smtpVerified?: boolean; smtpError?: string }>('/integrations/config', {
        method: 'PUT',
        body: JSON.stringify({
          smtp: { host: smtp.host, port: Number(smtp.port) || 587, secure: smtp.secure, user: smtp.user, from: smtp.from || smtp.user, ...(smtp.pass ? { pass: smtp.pass } : {}) },
        }),
      });
      await load();
      if (res.smtpVerified === false) {
        toast.error(`SMTP saved, but verification failed: ${res.smtpError ?? 'Check username and App password'}`);
      } else {
        toast.ok('Email (SMTP) verified & saved');
      }
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(''); }
  };

  const saveWa = async () => {
    setBusy('wa');
    try {
      await api('/integrations/config', {
        method: 'PUT',
        body: JSON.stringify({
          whatsapp: { apiUrl: wa.apiUrl, phoneNumberId: wa.phoneNumberId, ...(wa.apiToken ? { apiToken: wa.apiToken } : {}) },
        }),
      });
      toast.ok('WhatsApp Cloud API settings saved');
      await load();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(''); }
  };

  const saveGst = async () => {
    setBusy('gst');
    try {
      await api('/integrations/config', {
        method: 'PUT',
        body: JSON.stringify({
          gst: { provider: gst.provider, apiUrl: gst.apiUrl, ...(gst.apiKey ? { apiKey: gst.apiKey } : {}) },
        }),
      });
      toast.ok('GSTIN lookup settings saved');
      await load();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(''); }
  };

  const runTestEmail = async () => {
    setBusy('testEmail');
    try {
      await api('/integrations/test-email', { method: 'POST', body: JSON.stringify({ to: testEmailTo }) });
      toast.ok(`Test email sent${testEmailTo ? ` to ${testEmailTo}` : ''}`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(''); }
  };

  const runTestWa = async () => {
    setBusy('testWa');
    try {
      await api('/integrations/test-whatsapp', { method: 'POST', body: JSON.stringify({ to: testWaTo }) });
      toast.ok(`Test WhatsApp sent to ${testWaTo}`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(''); }
  };

  const runTestGst = async () => {
    if (!testGstin.trim()) return;
    setBusy('testGst');
    try {
      const r = await api<GstLookupTest>(`/gstin/${encodeURIComponent(testGstin.trim().toUpperCase())}`);
      setGstTestRes(r);
      if (!r.valid) toast.error(r.error ?? 'Invalid GSTIN');
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(''); }
  };

  return (
    <>
      <PageHeader title="Integrations" sub="Configure Email (SMTP), WhatsApp Business API, and GSTIN live lookup. Secrets are stored encrypted/masked on the server and never sent back to the browser." />
      <div className="space-y-4 p-4">
        <ErrorNote>{error}</ErrorNote>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title={<span className="flex items-center gap-1.5"><Mail className="h-4 w-4 text-[var(--navy)]" />Email (SMTP)</span>}
            actions={canEdit ? <Btn size="xs" kind="primary" disabled={busy === 'smtp'} onClick={() => void saveSmtp()}><Save className="h-3.5 w-3.5" />Save SMTP</Btn> : null}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="SMTP host"><TextIn value={smtp.host} disabled={!canEdit} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} placeholder="smtp.gmail.com" /></Field>
              <Field label="Port"><TextIn value={smtp.port} disabled={!canEdit} onChange={(e) => setSmtp({ ...smtp, port: e.target.value.replace(/\D/g, '') })} placeholder="587" /></Field>
              <Field label="Username / email"><TextIn value={smtp.user} disabled={!canEdit} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} placeholder="billing@sumesh.in" /></Field>
              <Field label={smtp.hasPass ? 'Password / App password (saved — enter to replace)' : 'Password / App password'}>
                <TextIn type="password" value={smtp.pass} disabled={!canEdit} onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })} placeholder={smtp.hasPass ? '••••••••' : 'Enter SMTP password'} />
              </Field>
              <Field label="From display / address" span={2}><TextIn value={smtp.from} disabled={!canEdit} onChange={(e) => setSmtp({ ...smtp, from: e.target.value })} placeholder="Sumesh Petroleum Pvt. Ltd. <billing@sumesh.in>" /></Field>
              <label className="flex items-center gap-2 text-xs text-[var(--ink-muted)] sm:col-span-2">
                <input type="checkbox" checked={smtp.secure} disabled={!canEdit} onChange={(e) => setSmtp({ ...smtp, secure: e.target.checked })} />
                Use implicit SSL/TLS (port 465)
              </label>
            </div>
            {canEdit ? (
              <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-[var(--border)] pt-3">
                <div className="flex-1"><Field label="Test recipient email"><TextIn value={testEmailTo} onChange={(e) => setTestEmailTo(e.target.value)} placeholder="Leave blank to send to your login email" /></Field></div>
                <Btn size="sm" kind="ghost" disabled={busy === 'testEmail'} onClick={() => void runTestEmail()}><Send className="h-3.5 w-3.5" />{busy === 'testEmail' ? 'Sending…' : 'Send test email'}</Btn>
              </div>
            ) : null}
          </Panel>

          <Panel
            title={<span className="flex items-center gap-1.5"><MessageCircle className="h-4 w-4 text-emerald-700" />WhatsApp Business (Meta Cloud API)</span>}
            actions={canEdit ? <Btn size="xs" kind="primary" disabled={busy === 'wa'} onClick={() => void saveWa()}><Save className="h-3.5 w-3.5" />Save WhatsApp</Btn> : null}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phone Number ID"><TextIn value={wa.phoneNumberId} disabled={!canEdit} onChange={(e) => setWa({ ...wa, phoneNumberId: e.target.value })} placeholder="109876543210123" /></Field>
              <Field label="Graph API URL"><TextIn value={wa.apiUrl} disabled={!canEdit} onChange={(e) => setWa({ ...wa, apiUrl: e.target.value })} placeholder="https://graph.facebook.com/v20.0" /></Field>
              <Field label={wa.hasToken ? 'Permanent Access Token (saved — enter to replace)' : 'Permanent Access Token'} span={2}>
                <TextIn type="password" value={wa.apiToken} disabled={!canEdit} onChange={(e) => setWa({ ...wa, apiToken: e.target.value })} placeholder={wa.hasToken ? '••••••••' : 'EAAG...'} />
              </Field>
            </div>
            <p className="mt-2 text-xs text-[var(--ink-muted)]">Even without Cloud API tokens, clicking Send → WhatsApp on any document lets you send immediately via WhatsApp Web with PDF download.</p>
            {canEdit ? (
              <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-[var(--border)] pt-3">
                <div className="flex-1"><Field label="Test WhatsApp number"><TextIn value={testWaTo} onChange={(e) => setTestWaTo(e.target.value)} placeholder="98250 12345" /></Field></div>
                <Btn size="sm" kind="ghost" disabled={busy === 'testWa' || !testWaTo.trim()} onClick={() => void runTestWa()}><Send className="h-3.5 w-3.5" />{busy === 'testWa' ? 'Sending…' : 'Send test message'}</Btn>
              </div>
            ) : null}
          </Panel>
        </div>

        <Panel
          title={<span className="flex items-center gap-1.5"><Search className="h-4 w-4 text-[var(--navy)]" />GSTIN Detail Fetching</span>}
          actions={canEdit ? <Btn size="xs" kind="primary" disabled={busy === 'gst'} onClick={() => void saveGst()}><Save className="h-3.5 w-3.5" />Save GST Lookup</Btn> : null}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Provider">
              <SelectIn value={gst.provider} disabled={!canEdit} onChange={(e) => setGst({ ...gst, provider: e.target.value })} options={[
                { value: 'auto', label: 'Auto (configured key / GSP / local ERP)' },
                { value: 'gstincheck', label: 'GSTINCheck (sheet.gstincheck.co.in)' },
                { value: 'gstinapi', label: 'GSTINAPI (gstinapi.in)' },
                { value: 'appyflow', label: 'AppyFlow (appyflow.in)' },
                { value: 'gsp', label: 'NIC E-Invoice GSP' },
                { value: 'custom', label: 'Custom REST URL' },
                { value: 'local', label: 'Local ERP + PAN/State derivation only' },
              ]} />
            </Field>
            <Field label={gst.hasApiKey ? 'API Key (saved — enter to replace)' : 'API Key / Secret'}>
              <TextIn type="password" value={gst.apiKey} disabled={!canEdit} onChange={(e) => setGst({ ...gst, apiKey: e.target.value })} placeholder={gst.hasApiKey ? '••••••••' : 'Enter provider API key'} />
            </Field>
            <Field label="Custom / GSP URL (optional)" help="Use {gstin} placeholder for custom URLs">
              <TextIn value={gst.apiUrl} disabled={!canEdit} onChange={(e) => setGst({ ...gst, apiUrl: e.target.value })} placeholder="https://api.example.com/gstin/{gstin}" />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-[var(--border)] pt-3">
            <div className="w-64"><Field label="Test GSTIN lookup"><TextIn value={testGstin} maxLength={15} className="font-mono uppercase" onChange={(e) => setTestGstin(e.target.value.toUpperCase().replace(/\s/g, ''))} placeholder="24ABACS2821F1ZT" /></Field></div>
            <Btn size="sm" kind="ghost" disabled={busy === 'testGst' || testGstin.length < 15} onClick={() => void runTestGst()}><Search className="h-3.5 w-3.5" />{busy === 'testGst' ? 'Fetching…' : 'Fetch GST details'}</Btn>
          </div>
          {gstTestRes ? (
            <div className="mt-3 rounded border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
              {gstTestRes.valid ? (
                <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                  <div><b>GSTIN:</b> {gstTestRes.gstin} ({gstTestRes.source})</div>
                  <div><b>PAN:</b> {gstTestRes.pan}</div>
                  <div><b>State:</b> {gstTestRes.stateName}</div>
                  {gstTestRes.legalName ? <div><b>Legal name:</b> {gstTestRes.legalName}</div> : null}
                  {gstTestRes.tradeName ? <div><b>Trade name:</b> {gstTestRes.tradeName}</div> : null}
                  {gstTestRes.constitution ? <div><b>Constitution:</b> {gstTestRes.constitution}</div> : null}
                  {gstTestRes.status ? <div><b>Status:</b> {gstTestRes.status}</div> : null}
                  {gstTestRes.address ? <div className="sm:col-span-2"><b>Address:</b> {[gstTestRes.address, gstTestRes.city, gstTestRes.pincode].filter(Boolean).join(', ')}</div> : null}
                  {gstTestRes.note ? <div className="text-[var(--ink-muted)] sm:col-span-3">{gstTestRes.note}</div> : null}
                </div>
              ) : <span className="text-red-700">{gstTestRes.error}</span>}
            </div>
          ) : null}
        </Panel>

        <Panel title="All integration status">
          {!rows && !error ? <Empty>Loading…</Empty> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[var(--border)] text-left text-xs text-[var(--ink-muted)]"><th className="py-1.5">Integration</th><th>Status</th><th>Details</th></tr></thead>
              <tbody>
                {(rows ?? []).map((r) => (
                  <tr key={r.name} className="border-b border-[var(--border)]">
                    <td className="py-2 font-medium">{r.name}</td>
                    <td><span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${r.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>{r.configured ? 'Configured' : 'Not connected'}</span></td>
                    <td className="text-[var(--ink-muted)]">{r.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <p className="text-xs text-[var(--ink-muted)]">Approved documents and submitted quotations can be shared by email or WhatsApp from the document screen after a person confirms the send. Legacy data is imported from authorised files in <Link href="/settings/import" className="text-[var(--navy)] hover:underline">Data import</Link>.</p>
      </div>
    </>
  );
}
