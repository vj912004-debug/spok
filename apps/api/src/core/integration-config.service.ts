import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
};

export type WhatsappConfig = {
  apiUrl: string;
  phoneNumberId: string;
  apiToken: string;
  businessPhone: string;
};

export type GstProvider = 'auto' | 'gsp' | 'gstincheck' | 'gstinapi' | 'appyflow' | 'custom' | 'local';

export type GstLookupConfig = {
  provider: GstProvider;
  apiUrl: string;
  apiKey: string;
};

export type IntegrationUpdateDto = {
  smtp?: { host?: string; port?: number; secure?: boolean; user?: string; pass?: string; from?: string };
  whatsapp?: { apiUrl?: string; phoneNumberId?: string; apiToken?: string; businessPhone?: string };
  gst?: { provider?: GstProvider; apiUrl?: string; apiKey?: string };
};

const SMTP_KEYS = [
  'integration.smtp.host',
  'integration.smtp.port',
  'integration.smtp.secure',
  'integration.smtp.user',
  'integration.smtp.pass',
  'integration.smtp.from',
] as const;

const WA_KEYS = [
  'integration.whatsapp.apiUrl',
  'integration.whatsapp.phoneNumberId',
  'integration.whatsapp.apiToken',
  'integration.whatsapp.businessPhone',
] as const;

const GST_KEYS = [
  'integration.gst.provider',
  'integration.gst.apiUrl',
  'integration.gst.apiKey',
] as const;

const KEYS = [...SMTP_KEYS, ...WA_KEYS, ...GST_KEYS] as const;

/**
 * Reads and persists runtime integration settings (SMTP, WhatsApp Cloud API / Web, GSTIN Lookup)
 * in `CompanySetting` with environment variables as fallback.
 */
@Injectable()
export class IntegrationConfigService {
  constructor(private readonly prisma: PrismaService) {}

  private async map(): Promise<Map<string, string>> {
    const rows = await this.prisma.companySetting.findMany({
      where: { key: { in: [...KEYS] } },
      select: { key: true, value: true },
    });
    return new Map(rows.map((r) => [r.key, r.value]));
  }

  private pick(m: Map<string, string>, dbKey: string, envKey: string, fallback = ''): string {
    const dbVal = m.get(dbKey);
    if (dbVal !== undefined && dbVal.trim() !== '') return dbVal.trim();
    const envVal = process.env[envKey];
    if (envVal !== undefined && envVal.trim() !== '') return envVal.trim();
    return fallback;
  }

  async getSmtpConfig(): Promise<SmtpConfig> {
    const m = await this.map();
    const host = this.pick(m, 'integration.smtp.host', 'SMTP_HOST');
    const port = Number(this.pick(m, 'integration.smtp.port', 'SMTP_PORT', '587')) || 587;
    const secureRaw = this.pick(m, 'integration.smtp.secure', 'SMTP_SECURE');
    const secure = secureRaw ? secureRaw.toLowerCase() === 'true' : port === 465;
    const user = this.pick(m, 'integration.smtp.user', 'SMTP_USER');
    const pass = this.pick(m, 'integration.smtp.pass', 'SMTP_PASS');
    const from = this.pick(m, 'integration.smtp.from', 'SMTP_FROM', user);
    return { host, port, secure, user, pass, from };
  }

  async getWhatsappConfig(): Promise<WhatsappConfig> {
    const m = await this.map();
    const apiUrl = this.pick(m, 'integration.whatsapp.apiUrl', 'WHATSAPP_API_URL', 'https://graph.facebook.com/v20.0').replace(/\/$/, '');
    const phoneNumberId = this.pick(m, 'integration.whatsapp.phoneNumberId', 'WHATSAPP_PHONE_NUMBER_ID');
    const apiToken = this.pick(m, 'integration.whatsapp.apiToken', 'WHATSAPP_API_TOKEN');
    const businessPhone = this.pick(m, 'integration.whatsapp.businessPhone', 'WHATSAPP_BUSINESS_PHONE');
    return { apiUrl, phoneNumberId, apiToken, businessPhone };
  }

  async getGstConfig(): Promise<GstLookupConfig> {
    const m = await this.map();
    const rawProvider = this.pick(m, 'integration.gst.provider', 'GST_LOOKUP_PROVIDER', 'auto').toLowerCase();
    const allowed: GstProvider[] = ['auto', 'gsp', 'gstincheck', 'gstinapi', 'appyflow', 'custom', 'local'];
    const provider: GstProvider = allowed.includes(rawProvider as GstProvider) ? (rawProvider as GstProvider) : 'auto';
    const apiUrl = this.pick(m, 'integration.gst.apiUrl', 'GST_LOOKUP_URL', process.env.EINVOICE_GSP_URL ?? '');
    const apiKey = this.pick(m, 'integration.gst.apiKey', 'GST_LOOKUP_API_KEY');
    return { provider, apiUrl, apiKey };
  }

  /** Public summary for Dashboard / Settings -> Integrations (secrets are never returned). */
  async getPublicConfig() {
    const [smtp, wa, gst] = await Promise.all([this.getSmtpConfig(), this.getWhatsappConfig(), this.getGstConfig()]);
    const hasCloudApi = Boolean(wa.apiToken && wa.phoneNumberId);
    const hasWebPhone = Boolean(wa.businessPhone);
    return {
      smtp: {
        configured: Boolean(smtp.host),
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        user: smtp.user,
        from: smtp.from,
        hasPass: Boolean(smtp.pass),
      },
      whatsapp: {
        configured: hasCloudApi || hasWebPhone,
        cloudApiConfigured: hasCloudApi,
        mode: hasCloudApi ? ('cloud_api' as const) : hasWebPhone ? ('web' as const) : ('none' as const),
        apiUrl: wa.apiUrl,
        phoneNumberId: wa.phoneNumberId,
        hasToken: Boolean(wa.apiToken),
        businessPhone: wa.businessPhone,
      },
      gst: {
        configured: gst.provider !== 'local' && (Boolean(gst.apiKey) || (gst.provider === 'gsp' && Boolean(gst.apiUrl))),
        provider: gst.provider,
        apiUrl: gst.apiUrl,
        hasApiKey: Boolean(gst.apiKey),
      },
    };
  }

  private async upsert(key: string, value: string, label: string) {
    await this.prisma.companySetting.upsert({
      where: { key },
      update: { value },
      create: { key, value, label },
    });
  }

  async saveConfig(dto: IntegrationUpdateDto) {
    if (dto.smtp) {
      if (dto.smtp.host !== undefined) await this.upsert('integration.smtp.host', dto.smtp.host.trim(), 'SMTP Host');
      if (dto.smtp.port !== undefined) await this.upsert('integration.smtp.port', String(dto.smtp.port || 587), 'SMTP Port');
      if (dto.smtp.secure !== undefined) await this.upsert('integration.smtp.secure', String(Boolean(dto.smtp.secure)), 'SMTP SSL/TLS');
      if (dto.smtp.user !== undefined) await this.upsert('integration.smtp.user', dto.smtp.user.trim(), 'SMTP Username');
      if (dto.smtp.pass !== undefined && dto.smtp.pass.trim() !== '') await this.upsert('integration.smtp.pass', dto.smtp.pass, 'SMTP Password');
      if (dto.smtp.from !== undefined) await this.upsert('integration.smtp.from', dto.smtp.from.trim(), 'SMTP From');
    }
    if (dto.whatsapp) {
      if (dto.whatsapp.apiUrl !== undefined) await this.upsert('integration.whatsapp.apiUrl', dto.whatsapp.apiUrl.trim(), 'WhatsApp Graph API URL');
      if (dto.whatsapp.phoneNumberId !== undefined) await this.upsert('integration.whatsapp.phoneNumberId', dto.whatsapp.phoneNumberId.trim(), 'WhatsApp Phone Number ID');
      if (dto.whatsapp.apiToken !== undefined && dto.whatsapp.apiToken.trim() !== '') await this.upsert('integration.whatsapp.apiToken', dto.whatsapp.apiToken.trim(), 'WhatsApp API Token');
      if (dto.whatsapp.businessPhone !== undefined) await this.upsert('integration.whatsapp.businessPhone', dto.whatsapp.businessPhone.trim(), 'WhatsApp Business Phone');
    }
    if (dto.gst) {
      if (dto.gst.provider !== undefined) await this.upsert('integration.gst.provider', dto.gst.provider, 'GSTIN Lookup Provider');
      if (dto.gst.apiUrl !== undefined) await this.upsert('integration.gst.apiUrl', dto.gst.apiUrl.trim(), 'GSTIN Lookup URL');
      if (dto.gst.apiKey !== undefined && dto.gst.apiKey.trim() !== '') await this.upsert('integration.gst.apiKey', dto.gst.apiKey.trim(), 'GSTIN Lookup API Key');
    }
    return this.getPublicConfig();
  }

  async disconnect(channel: 'smtp' | 'whatsapp') {
    const keys = channel === 'smtp' ? [...SMTP_KEYS] : [...WA_KEYS];
    await this.prisma.companySetting.deleteMany({ where: { key: { in: keys } } });
    return this.getPublicConfig();
  }
}
