import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { decryptSecret, encryptSecret, isSafeBridgeHost } from './automation-crypto.util.js';
import { IntegrationConfigService } from '../../core/integration-config.service.js';
import { WhatsappSessionService } from '../engage/whatsapp-session.service.js';

export type IntegrationKey =
  | 'claude'
  | 'gmail'
  | 'whatsapp'
  | 'google_calendar'
  | 'outlook'
  | 'tally'
  | 'shanti'
  | 'workflows'
  | 'clickup_trello';

const PREFIX = 'office.ext.';

const SECRET_FIELDS = new Set([
  'clientSecret',
  'refreshToken',
  'apiToken',
  'appSecret',
  'verifyToken',
  'apiKey',
  'token',
  'webhookSecret',
]);

@Injectable()
export class AutomationConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly baseCfg: IntegrationConfigService,
    private readonly waSession: WhatsappSessionService,
  ) {}

  isMasterEnabled(): boolean {
    return (process.env.AI_OFFICE_AUTOMATION_ENABLED ?? 'true').toLowerCase() !== 'false';
  }

  private settingKey(integration: IntegrationKey, field: string) {
    return `${PREFIX}${integration}.${field}`;
  }

  async getRaw(integration: IntegrationKey): Promise<Record<string, string>> {
    const rows = await this.prisma.companySetting.findMany({
      where: { key: { startsWith: `${PREFIX}${integration}.` } },
      select: { key: true, value: true },
    });
    const out: Record<string, string> = {};
    const prefixLen = `${PREFIX}${integration}.`.length;
    for (const r of rows) {
      const field = r.key.slice(prefixLen);
      out[field] = SECRET_FIELDS.has(field) ? decryptSecret(r.value) : r.value;
    }
    return out;
  }

  async save(integration: IntegrationKey, data: Record<string, unknown>) {
    for (const [field, val] of Object.entries(data)) {
      if (val === undefined) continue;
      const key = this.settingKey(integration, field);
      const str = val === null ? '' : String(val).trim();
      if (SECRET_FIELDS.has(field) && !str) continue; // Keep existing secret if blank
      const stored = SECRET_FIELDS.has(field) ? encryptSecret(str) : str;
      await this.prisma.companySetting.upsert({
        where: { key },
        update: { value: stored },
        create: { key, value: stored, label: `Automation: ${integration}.${field}` },
      });
    }
    return this.getPublicOne(integration);
  }

  async disconnect(integration: IntegrationKey) {
    await this.prisma.companySetting.deleteMany({
      where: { key: { startsWith: `${PREFIX}${integration}.` } },
    });
    return this.getPublicOne(integration);
  }

  async setEnabled(integration: IntegrationKey, enabled: boolean) {
    await this.save(integration, { enabled: String(enabled) });
    return this.getPublicOne(integration);
  }

  async getPublicOne(integration: IntegrationKey) {
    const raw = await this.getRaw(integration);
    const masked: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (SECRET_FIELDS.has(k)) {
        masked[`has${k[0]!.toUpperCase()}${k.slice(1)}`] = Boolean(v);
      } else if (k === 'enabled' || k === 'writeBackEnabled') {
        masked[k] = v === 'true';
      } else {
        masked[k] = v;
      }
    }

    const latestRun = await this.prisma.externalSyncRun.findFirst({
      where: { system: integration.toUpperCase() },
      orderBy: { startedAt: 'desc' },
    });

    return {
      key: integration,
      enabled: raw.enabled === 'true',
      config: masked,
      lastSync: latestRun
        ? {
            id: latestRun.id,
            status: latestRun.status,
            recordCount: latestRun.recordCount,
            error: latestRun.error,
            startedAt: latestRun.startedAt,
            finishedAt: latestRun.finishedAt,
          }
        : null,
    };
  }

  async getAllStatuses() {
    const [basePub, aiSettings, claude, gmail, whatsapp, calendar, outlook, tally, shanti, workflows, pm] = await Promise.all([
      this.baseCfg.getPublicConfig(),
      this.prisma.aiSettings.findUnique({ where: { key: 'default' } }),
      this.getPublicOne('claude'),
      this.getPublicOne('gmail'),
      this.getPublicOne('whatsapp'),
      this.getPublicOne('google_calendar'),
      this.getPublicOne('outlook'),
      this.getPublicOne('tally'),
      this.getPublicOne('shanti'),
      this.getPublicOne('workflows'),
      this.getPublicOne('clickup_trello'),
    ]);

    const envAi = Boolean(process.env.ANTHROPIC_API_KEY?.trim() || process.env.AI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim());
    const waStatus = this.waSession.getStatus();

    return {
      masterEnabled: this.isMasterEnabled(),
      integrations: [
        {
          key: 'claude' as const,
          name: 'Claude / AI Engine',
          category: 'AI',
          connected: envAi && (process.env.AI_ENABLED || '').toLowerCase() === 'true',
          enabled: claude.enabled || (Boolean(aiSettings?.enabled) && envAi),
          detail: envAi ? `Model: ${String(claude.config.model || process.env.AI_MODEL || 'claude-opus-5-5')}` : 'Set ANTHROPIC_API_KEY or AI_API_KEY in server env',
          config: claude.config,
          lastSync: claude.lastSync,
        },
        {
          key: 'gmail' as const,
          name: 'Gmail (Google OAuth + API)',
          category: 'Communication',
          connected: Boolean(gmail.config.hasRefreshToken || process.env.GMAIL_REFRESH_TOKEN?.trim()),
          enabled: gmail.enabled,
          detail: gmail.config.email ? `Linked mailbox: ${String(gmail.config.email)}` : basePub.smtp.configured ? `SMTP active (${basePub.smtp.host})` : 'Pending Google OAuth credentials',
          config: gmail.config,
          lastSync: gmail.lastSync,
        },
        {
          key: 'whatsapp' as const,
          name: 'WhatsApp Business (Cloud API / QR)',
          category: 'Communication',
          connected: basePub.whatsapp.cloudApiConfigured || waStatus.connected,
          enabled: whatsapp.enabled || basePub.whatsapp.cloudApiConfigured || waStatus.connected,
          detail: basePub.whatsapp.cloudApiConfigured
            ? `Meta Cloud API configured (${basePub.whatsapp.phoneNumberId})`
            : waStatus.connected
              ? `QR linked (${waStatus.phone ?? 'active'})`
              : 'Pending Meta Cloud API credentials or QR link',
          config: { ...whatsapp.config, qrConnected: waStatus.connected, cloudConfigured: basePub.whatsapp.cloudApiConfigured },
          lastSync: whatsapp.lastSync,
        },
        {
          key: 'google_calendar' as const,
          name: 'Google Calendar & Reminders',
          category: 'Productivity',
          connected: Boolean(calendar.config.hasRefreshToken || process.env.GOOGLE_CALENDAR_REFRESH_TOKEN?.trim()),
          enabled: calendar.enabled,
          detail: calendar.config.calendarId ? `Calendar: ${String(calendar.config.calendarId)}` : 'Internal ERP reminders active; Google OAuth optional',
          config: calendar.config,
          lastSync: calendar.lastSync,
        },
        {
          key: 'outlook' as const,
          name: 'Outlook / Microsoft 365 (Optional)',
          category: 'Communication',
          connected: Boolean(outlook.config.hasRefreshToken),
          enabled: outlook.enabled,
          detail: outlook.config.email ? `Connected: ${String(outlook.config.email)}` : 'Disabled until Microsoft Graph credentials are configured',
          config: outlook.config,
          lastSync: outlook.lastSync,
        },
        {
          key: 'tally' as const,
          name: 'Tally ERP 9 Bridge',
          category: 'ERP Bridge',
          connected: Boolean(tally.config.host && tally.config.companyName),
          enabled: tally.enabled,
          detail: tally.config.host
            ? `Read-only (${String(tally.config.connectionType || 'xml')} @ ${String(tally.config.host)}:${String(tally.config.port || '9000')})`
            : 'Pending Tally XML / ODBC local bridge configuration',
          config: tally.config,
          lastSync: tally.lastSync,
        },
        {
          key: 'shanti' as const,
          name: 'Shanti ERP Adapter',
          category: 'ERP Bridge',
          connected: Boolean(shanti.config.endpointUrl || shanti.config.method === 'csv_export'),
          enabled: shanti.enabled,
          detail: shanti.enabled
            ? `Method: ${String(shanti.config.method || 'csv_export')}`
            : 'Inactive until vendor documentation & credentials are provided',
          config: shanti.config,
          lastSync: shanti.lastSync,
        },
        {
          key: 'workflows' as const,
          name: 'Workflow Automation (n8n / Make / Scheduler)',
          category: 'Automation',
          connected: Boolean(workflows.config.n8nWebhookUrl || workflows.config.makeWebhookUrl || process.env.N8N_WEBHOOK_URL?.trim()),
          enabled: workflows.enabled || true,
          detail: workflows.config.n8nWebhookUrl ? 'n8n webhook configured + internal scheduler active' : 'Built-in background scheduler active (n8n/Make optional)',
          config: workflows.config,
          lastSync: workflows.lastSync,
        },
        {
          key: 'clickup_trello' as const,
          name: 'ClickUp / Trello (Optional Tasks)',
          category: 'Productivity',
          connected: Boolean(pm.config.hasToken || pm.config.hasApiKey),
          enabled: pm.enabled,
          detail: pm.config.provider ? `Connected: ${String(pm.config.provider)}` : 'Disabled (using built-in Smart Tasks)',
          config: pm.config,
          lastSync: pm.lastSync,
        },
      ],
    };
  }

  async testConnection(integration: IntegrationKey): Promise<{ ok: boolean; detail: string; versionInfo?: unknown }> {
    const raw = await this.getRaw(integration);
    switch (integration) {
      case 'claude': {
        const key = (process.env.ANTHROPIC_API_KEY || process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '').trim();
        if (!key) return { ok: false, detail: 'No server AI API key configured in environment.' };
        return { ok: true, detail: `Server AI key configured (${process.env.AI_MODEL || 'default model'}).` };
      }
      case 'gmail':
      case 'google_calendar': {
        const clientId = raw.clientId || process.env.GOOGLE_CLIENT_ID || '';
        const clientSecret = raw.clientSecret || process.env.GOOGLE_CLIENT_SECRET || '';
        const refreshToken = raw.refreshToken || process.env.GOOGLE_REFRESH_TOKEN || '';
        if (!clientId || !clientSecret || !refreshToken) {
          return { ok: false, detail: 'Google OAuth credentials (Client ID, Client Secret, Refresh Token) are not complete.' };
        }
        try {
          const res = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' }),
            signal: AbortSignal.timeout(10000),
          });
          const j = (await res.json()) as { access_token?: string; error_description?: string; error?: string };
          if (!res.ok || !j.access_token) return { ok: false, detail: j.error_description || j.error || `OAuth failed (${res.status})` };
          return { ok: true, detail: 'Google OAuth token verified and refreshed successfully.' };
        } catch (e) {
          return { ok: false, detail: `Network check failed: ${(e as Error).message}` };
        }
      }
      case 'whatsapp': {
        const cfg = await this.baseCfg.getWhatsappConfig();
        if (cfg.apiToken && cfg.phoneNumberId) {
          try {
            const res = await fetch(`${cfg.apiUrl}/${cfg.phoneNumberId}`, {
              headers: { Authorization: `Bearer ${cfg.apiToken}` },
              signal: AbortSignal.timeout(10000),
            });
            const j = (await res.json()) as { display_phone_number?: string; error?: { message?: string } };
            if (!res.ok) return { ok: false, detail: j.error?.message || `Meta Cloud API HTTP ${res.status}` };
            return { ok: true, detail: `Meta Cloud API verified (${j.display_phone_number || cfg.phoneNumberId}).` };
          } catch (e) {
            return { ok: false, detail: (e as Error).message };
          }
        }
        if (this.waSession.isConnected()) {
          return { ok: true, detail: `WhatsApp QR session connected (${this.waSession.getStatus().phone ?? 'active'}).` };
        }
        return { ok: false, detail: 'Meta Cloud API credentials not configured and QR session disconnected.' };
      }
      case 'outlook': {
        if (!raw.tenantId || !raw.clientId || !raw.clientSecret || !raw.refreshToken) {
          return { ok: false, detail: 'Microsoft Graph OAuth credentials are not configured.' };
        }
        return { ok: true, detail: 'Microsoft Graph OAuth credentials stored; ready for token exchange.' };
      }
      case 'tally': {
        const host = raw.host || '127.0.0.1';
        const port = raw.port || '9000';
        const target = host.startsWith('http') ? host : `http://${host}:${port}`;
        if (!isSafeBridgeHost(target)) {
          return { ok: false, detail: 'Security block: Tally bridge must use localhost, private VPN IP, or an HTTPS tunnel — never an unencrypted public port.' };
        }
        try {
          const xml = `<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>List of Companies</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES></DESC></BODY></RFC></ENVELOPE>`.replace('</RFC>', '');
          const res = await fetch(target, {
            method: 'POST',
            headers: { 'Content-Type': 'text/xml' },
            body: xml,
            signal: AbortSignal.timeout(5000),
          });
          const txt = await res.text();
          if (!res.ok) return { ok: false, detail: `Tally HTTP ${res.status}` };
          const hasCompanies = /<COMPANY|<REMOTECMPINFO|<DATA>/i.test(txt);
          return { ok: hasCompanies, detail: hasCompanies ? 'Tally ERP 9 XML server responded.' : 'Connected, but response did not contain Tally XML.', versionInfo: txt.slice(0, 300) };
        } catch (e) {
          return { ok: false, detail: `Could not reach Tally ERP 9 at ${target}: ${(e as Error).message}` };
        }
      }
      case 'shanti': {
        if (!raw.endpointUrl && raw.method !== 'csv_export') {
          return { ok: false, detail: 'Shanti ERP pending vendor API documentation / export path configuration.' };
        }
        if (raw.method === 'csv_export') return { ok: true, detail: 'CSV/Excel Pending PO import adapter ready.' };
        return { ok: true, detail: `Endpoint configured (${raw.endpointUrl}); ready when vendor credentials are active.` };
      }
      case 'workflows':
      case 'clickup_trello': {
        return { ok: true, detail: raw.n8nWebhookUrl || raw.makeWebhookUrl || raw.hasToken ? 'External webhook/token configured.' : 'Internal ERP workflow engine ready.' };
      }
    }
  }

  async recordSyncRun(params: { system: string; companyName?: string; mode?: string; status: 'SUCCESS' | 'FAILED'; recordCount?: number; error?: string; summary?: unknown; triggeredBy?: string }) {
    return this.prisma.externalSyncRun.create({
      data: {
        system: params.system,
        companyName: params.companyName ?? null,
        mode: params.mode ?? 'READ_ONLY',
        status: params.status,
        recordCount: params.recordCount ?? 0,
        error: params.error ?? null,
        summary: (params.summary ?? null) as never,
        triggeredBy: params.triggeredBy ?? null,
        finishedAt: new Date(),
      },
    });
  }

  syncRuns(system?: string) {
    return this.prisma.externalSyncRun.findMany({
      where: system ? { system } : undefined,
      orderBy: { startedAt: 'desc' },
      take: 40,
    });
  }
}
