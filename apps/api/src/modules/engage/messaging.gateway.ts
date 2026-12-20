import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';

export type Attachment = { filename: string; content: Buffer; contentType?: string };
export type SendResult = { ok: boolean; mode: 'smtp' | 'whatsapp' | 'sandbox'; id: string | null; error?: string };

/**
 * E-mail (SMTP via nodemailer) and WhatsApp (Meta WhatsApp Cloud API) adapters.
 * Credentials come only from the environment. With none set, messages are not sent:
 * they are recorded as sandbox sends so the flow can be tested end to end.
 */
@Injectable()
export class MessagingGateway {
  private readonly log = new Logger('Messaging');
  private mailer: Transporter | null = null;

  get emailMode(): 'smtp' | 'sandbox' { return process.env.SMTP_HOST ? 'smtp' : 'sandbox'; }
  get whatsappMode(): 'whatsapp' | 'sandbox' { return process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID ? 'whatsapp' : 'sandbox'; }

  private transport() {
    if (!this.mailer) {
      const port = Number(process.env.SMTP_PORT || 587);
      this.mailer = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port, secure: port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      });
    }
    return this.mailer;
  }

  async email(m: { to: string[]; cc?: string[]; subject: string; text: string; replyTo?: string; attachments?: Attachment[] }): Promise<SendResult> {
    if (this.emailMode === 'sandbox') {
      this.log.log(`[sandbox] e-mail to ${m.to.join(', ')}: ${m.subject} (${m.attachments?.length ?? 0} attachment(s))`);
      return { ok: true, mode: 'sandbox', id: `sandbox-${Date.now()}` };
    }
    try {
      const r = await this.transport().sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to: m.to, cc: m.cc, replyTo: m.replyTo, subject: m.subject, text: m.text, attachments: m.attachments });
      return { ok: true, mode: 'smtp', id: r.messageId ?? null };
    } catch (e) {
      return { ok: false, mode: 'smtp', id: null, error: (e as Error).message.slice(0, 300) };
    }
  }

  /** Text, or a document with a caption. Free-form messages reach a customer only inside WhatsApp's 24-hour service window. */
  async whatsapp(m: { to: string; text: string; document?: Attachment }): Promise<SendResult> {
    if (this.whatsappMode === 'sandbox') {
      this.log.log(`[sandbox] WhatsApp to ${m.to}: ${m.text.slice(0, 80)}${m.document ? ` + ${m.document.filename}` : ''}`);
      return { ok: true, mode: 'sandbox', id: `sandbox-${Date.now()}` };
    }
    const base = (process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v20.0').replace(/\/$/, '');
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
    const auth = { Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}` };
    try {
      let body: Record<string, unknown> = { messaging_product: 'whatsapp', to: m.to, type: 'text', text: { body: m.text } };
      if (m.document) {
        const form = new FormData();
        form.append('messaging_product', 'whatsapp');
        form.append('file', new Blob([new Uint8Array(m.document.content)], { type: m.document.contentType ?? 'application/pdf' }), m.document.filename);
        const up = await fetch(`${base}/${phoneId}/media`, { method: 'POST', headers: auth, body: form, signal: AbortSignal.timeout(30000) });
        const uj = (await up.json()) as { id?: string; error?: { message: string } };
        if (!up.ok || !uj.id) return { ok: false, mode: 'whatsapp', id: null, error: uj.error?.message ?? `media upload failed (${up.status})` };
        body = { messaging_product: 'whatsapp', to: m.to, type: 'document', document: { id: uj.id, filename: m.document.filename, caption: m.text.slice(0, 1024) } };
      }
      const r = await fetch(`${base}/${phoneId}/messages`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
      const j = (await r.json()) as { messages?: { id: string }[]; error?: { message: string } };
      if (!r.ok) return { ok: false, mode: 'whatsapp', id: null, error: j.error?.message ?? `send failed (${r.status})` };
      return { ok: true, mode: 'whatsapp', id: j.messages?.[0]?.id ?? null };
    } catch (e) {
      return { ok: false, mode: 'whatsapp', id: null, error: (e as Error).message.slice(0, 300) };
    }
  }
}
