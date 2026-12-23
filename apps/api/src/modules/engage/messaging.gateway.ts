import { Injectable, Logger, Optional } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { IntegrationConfigService, type SmtpConfig } from '../../core/integration-config.service.js';
import { WhatsappSessionService } from './whatsapp-session.service.js';

export type Attachment = { filename: string; content: Buffer; contentType?: string };
export type SendResult = { ok: boolean; mode: 'smtp' | 'whatsapp' | 'sandbox'; id: string | null; error?: string };

/**
 * E-mail (SMTP via nodemailer) and WhatsApp (QR-linked WhatsApp Web via Baileys, or Meta WhatsApp Cloud API) adapters.
 * Reads configuration from IntegrationConfigService (DB settings with .env fallback).
 * When neither a QR session nor Cloud API credentials exist, records sends in sandbox mode.
 */
@Injectable()
export class MessagingGateway {
  private readonly log = new Logger('Messaging');
  private mailer: Transporter | null = null;
  private mailerSig = '';

  constructor(
    private readonly config: IntegrationConfigService,
    @Optional() private readonly waSession?: WhatsappSessionService,
  ) {}

  get emailMode(): 'smtp' | 'sandbox' {
    return process.env.SMTP_HOST ? 'smtp' : 'sandbox';
  }
  get whatsappMode(): 'whatsapp' | 'sandbox' {
    return this.waSession?.isConnected() || (process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) ? 'whatsapp' : 'sandbox';
  }

  async getModes(): Promise<{ email: 'smtp' | 'sandbox'; whatsapp: 'whatsapp' | 'sandbox' }> {
    const [smtp, wa] = await Promise.all([this.config.getSmtpConfig(), this.config.getWhatsappConfig()]);
    return {
      email: smtp.host ? 'smtp' : 'sandbox',
      whatsapp: this.waSession?.isConnected() || (wa.apiToken && wa.phoneNumberId) ? 'whatsapp' : 'sandbox',
    };
  }

  getWhatsappContacts() {
    return this.waSession?.getContacts() ?? [];
  }

  isWhatsappSessionConnected() {
    return this.waSession?.isConnected() ?? false;
  }

  async syncWhatsappContacts() {
    return (await this.waSession?.syncSavedContacts(true)) ?? [];
  }

  private transport(cfg: SmtpConfig): Transporter {
    const sig = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}:${cfg.pass}`;
    if (!this.mailer || this.mailerSig !== sig) {
      this.mailer = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
      });
      this.mailerSig = sig;
    }
    return this.mailer;
  }

  async email(m: { to: string[]; cc?: string[]; subject: string; text: string; replyTo?: string; attachments?: Attachment[] }): Promise<SendResult> {
    const cfg = await this.config.getSmtpConfig();
    if (!cfg.host) {
      this.log.log(`[sandbox] e-mail to ${m.to.join(', ')}: ${m.subject} (${m.attachments?.length ?? 0} attachment(s))`);
      return { ok: true, mode: 'sandbox', id: `sandbox-${Date.now()}` };
    }
    try {
      const r = await this.transport(cfg).sendMail({
        from: cfg.from || cfg.user,
        to: m.to,
        cc: m.cc,
        replyTo: m.replyTo,
        subject: m.subject,
        text: m.text,
        attachments: m.attachments,
      });
      return { ok: true, mode: 'smtp', id: r.messageId ?? null };
    } catch (e) {
      return { ok: false, mode: 'smtp', id: null, error: (e as Error).message.slice(0, 300) };
    }
  }

  async verifySmtp(): Promise<{ ok: boolean; error?: string }> {
    const cfg = await this.config.getSmtpConfig();
    if (!cfg.host) return { ok: false, error: 'SMTP host is not configured.' };
    try {
      await this.transport(cfg).verify();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: (e as Error).message.slice(0, 300) };
    }
  }

  async verifyAndTestEmail(to: string, companyName = 'Sumesh Petroleum ERP'): Promise<SendResult> {
    const cfg = await this.config.getSmtpConfig();
    if (!cfg.host) return { ok: false, mode: 'sandbox', id: null, error: 'SMTP host is not configured.' };
    try {
      const t = this.transport(cfg);
      await t.verify();
      const r = await t.sendMail({
        from: cfg.from || cfg.user,
        to,
        subject: `Test Email — ${companyName}`,
        text: `This is a test email from ${companyName} confirming your SMTP configuration (${cfg.host}:${cfg.port}) is working.`,
      });
      return { ok: true, mode: 'smtp', id: r.messageId ?? null };
    } catch (e) {
      return { ok: false, mode: 'smtp', id: null, error: (e as Error).message.slice(0, 300) };
    }
  }

  /** Text, or a document with a caption. Uses Meta Cloud API when configured, or QR-linked WhatsApp Web session. */
  async whatsapp(m: { to: string; text: string; document?: Attachment }): Promise<SendResult> {
    const cfg = await this.config.getWhatsappConfig();
    if (!cfg.apiToken || !cfg.phoneNumberId) {
      if (this.waSession?.isConnected()) {
        const res = await this.waSession.send(m.to, m.text, m.document);
        return { ok: res.ok, mode: 'whatsapp', id: res.id, error: res.error };
      }
      this.log.log(`[sandbox] WhatsApp to ${m.to}: ${m.text.slice(0, 80)}${m.document ? ` + ${m.document.filename}` : ''}`);
      return { ok: true, mode: 'sandbox', id: `sandbox-${Date.now()}` };
    }
    const auth = { Authorization: `Bearer ${cfg.apiToken}` };
    try {
      let body: Record<string, unknown> = { messaging_product: 'whatsapp', to: m.to, type: 'text', text: { body: m.text } };
      if (m.document) {
        const form = new FormData();
        form.append('messaging_product', 'whatsapp');
        form.append('file', new Blob([new Uint8Array(m.document.content)], { type: m.document.contentType ?? 'application/pdf' }), m.document.filename);
        const up = await fetch(`${cfg.apiUrl}/${cfg.phoneNumberId}/media`, {
          method: 'POST',
          headers: auth,
          body: form,
          signal: AbortSignal.timeout(30000),
        });
        const uj = (await up.json()) as { id?: string; error?: { message: string } };
        if (!up.ok || !uj.id) return { ok: false, mode: 'whatsapp', id: null, error: uj.error?.message ?? `media upload failed (${up.status})` };
        body = {
          messaging_product: 'whatsapp',
          to: m.to,
          type: 'document',
          document: { id: uj.id, filename: m.document.filename, caption: m.text.slice(0, 1024) },
        };
      }
      const r = await fetch(`${cfg.apiUrl}/${cfg.phoneNumberId}/messages`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });
      const j = (await r.json()) as { messages?: { id: string }[]; error?: { message: string } };
      if (!r.ok) return { ok: false, mode: 'whatsapp', id: null, error: j.error?.message ?? `send failed (${r.status})` };
      return { ok: true, mode: 'whatsapp', id: j.messages?.[0]?.id ?? null };
    } catch (e) {
      return { ok: false, mode: 'whatsapp', id: null, error: (e as Error).message.slice(0, 300) };
    }
  }
}
