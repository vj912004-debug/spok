import { afterEach, describe, expect, it, vi } from 'vitest';
import { IntegrationConfigService } from '../../core/integration-config.service.js';
import { GstinLookupService } from '../../masters/gstin-lookup.service.js';
import { MessagingGateway } from './messaging.gateway.js';
import { EngageService } from './engage.service.js';
import { WhatsappSessionService } from './whatsapp-session.service.js';

function makeConfigService(rows: { key: string; value: string }[] = []) {
  const store = new Map(rows.map((r) => [r.key, r.value]));
  const prisma = {
    companySetting: {
      findMany: vi.fn(async () => [...store.entries()].map(([key, value]) => ({ key, value }))),
      upsert: vi.fn(async ({ where, create, update }: { where: { key: string }; create: { key: string; value: string }; update: { value: string } }) => {
        store.set(where.key, update.value ?? create.value);
        return { key: where.key, value: store.get(where.key) };
      }),
      deleteMany: vi.fn(async ({ where }: { where: { key: { in: string[] } } }) => {
        for (const k of where.key.in) store.delete(k);
        return { count: where.key.in.length };
      }),
    },
  };
  return new IntegrationConfigService(prisma as never);
}

describe('IntegrationConfigService, MessagingGateway, EngageService & GstinLookupService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves and masks SMTP, WhatsApp, and GSTIN settings without returning secrets', async () => {
    const cfg = makeConfigService();
    await cfg.saveConfig({
      smtp: { host: 'smtp.gmail.com', port: 587, secure: false, user: 'erp@sumesh.in', pass: 'secret-pass', from: 'Sumesh <erp@sumesh.in>' },
      whatsapp: { phoneNumberId: '123456', apiToken: 'wa-secret-token' },
      gst: { provider: 'gstincheck', apiKey: 'gst-secret-key' },
    });

    const pub = await cfg.getPublicConfig();
    expect(pub.smtp).toEqual({
      configured: true,
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      user: 'erp@sumesh.in',
      from: 'Sumesh <erp@sumesh.in>',
      hasPass: true,
    });
    expect((pub.smtp as Record<string, unknown>).pass).toBeUndefined();
    expect(pub.whatsapp.configured).toBe(true);
    expect(pub.whatsapp.hasToken).toBe(true);
    expect((pub.whatsapp as Record<string, unknown>).apiToken).toBeUndefined();
    expect(pub.gst.configured).toBe(true);
    expect(pub.gst.hasApiKey).toBe(true);
    expect((pub.gst as Record<string, unknown>).apiKey).toBeUndefined();

    // Disconnect WhatsApp and verify status resets
    const afterDisc = await cfg.disconnect('whatsapp');
    expect(afterDisc.whatsapp.configured).toBe(false);
    expect(afterDisc.whatsapp.mode).toBe('none');

    // Connect WhatsApp Web via business phone
    const webCfg = await cfg.saveConfig({ whatsapp: { businessPhone: '9825012345' } });
    expect(webCfg.whatsapp.configured).toBe(true);
    expect(webCfg.whatsapp.mode).toBe('web');
    expect(webCfg.whatsapp.businessPhone).toBe('9825012345');
  });

  it('uploads PDF and sends WhatsApp message via Meta Cloud API when configured', async () => {
    const cfg = makeConfigService([
      { key: 'integration.whatsapp.phoneNumberId', value: '998877' },
      { key: 'integration.whatsapp.apiToken', value: 'token-123' },
    ]);
    const gw = new MessagingGateway(cfg);
    expect(await gw.getModes()).toEqual({ email: 'sandbox', whatsapp: 'whatsapp' });

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'media-1' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ messages: [{ id: 'wamid-1' }] }), { status: 200 }));

    const res = await gw.whatsapp({
      to: '919825012345',
      text: 'Invoice attached',
      document: { filename: 'INV-1.pdf', content: Buffer.from('%PDF-1.4'), contentType: 'application/pdf' },
    });

    expect(res).toEqual({ ok: true, mode: 'whatsapp', id: 'wamid-1' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/998877/media');
    expect(fetchMock.mock.calls[1]?.[0]).toContain('/998877/messages');
  });

  it('supports WhatsApp Web and mailto fallback delivery methods in EngageService', async () => {
    const cfg = makeConfigService();
    const gw = new MessagingGateway(cfg);
    const notifCreate = vi.fn().mockResolvedValue({});
    const auditLog = vi.fn().mockResolvedValue(undefined);
    const prisma = {
      notification: { create: notifCreate, findMany: vi.fn().mockResolvedValue([]) },
    };
    const engine = {
      assertCan: vi.fn(),
      load: vi.fn().mockResolvedValue({
        id: 'd1', docType: 'QTN', docNo: 'SP/QTN/26-27/0001', docDate: new Date('2026-12-22'),
        status: 'SUBMITTED', partyGstin: null, partyName: 'GETCO', grandTotal: '1000', dueDate: null,
        customerId: null, vendorId: null, data: { email: 'test@example.com', phone: '9825012345' },
      }),
    };
    const pdf = { render: vi.fn().mockResolvedValue({ fileName: 'Q.pdf', buffer: Buffer.from('%PDF') }) };
    const svc = new EngageService(
      prisma as never,
      engine as never,
      pdf as never,
      gw,
      { log: auditLog } as never,
      {} as never, {} as never, {} as never, {} as never, {} as never,
    );
    const ctx = {
      user: { id: 'u1', email: 'admin@sumesh.in' },
      company: { legalName: 'Sumesh Petroleum Pvt. Ltd.', tradeName: null, einvoiceApplicable: false, email: 'info@sumesh.in' },
    } as never;

    const waRes = await svc.send(ctx, 'QTN', 'd1', {
      channel: 'WHATSAPP', to: '98250 12345', message: 'Please find quotation', deliveryMethod: 'WA_WEB',
    });
    expect(waRes.mode).toBe('whatsapp_web');
    expect(waRes.waUrl).toContain('https://wa.me/919825012345?text=');

    const mailRes = await svc.send(ctx, 'QTN', 'd1', {
      channel: 'EMAIL', to: 'buyer@getco.in', cc: 'cc@getco.in', subject: 'QTN 1', message: 'Hello', deliveryMethod: 'MAILTO',
    });
    expect(mailRes.mode).toBe('mailto');
    expect(mailRes.mailtoUrl).toContain('mailto:buyer@getco.in');

    const gmailRes = await svc.send(ctx, 'QTN', 'd1', {
      channel: 'EMAIL', to: 'buyer@getco.in', cc: 'cc@getco.in', subject: 'QTN 1', message: 'Hello', deliveryMethod: 'GMAIL_WEB',
    });
    expect(gmailRes.mode).toBe('gmail_web');
    expect(gmailRes.gmailUrl).toContain('https://mail.google.com/mail/?view=cm&fs=1');

    const outlookRes = await svc.send(ctx, 'QTN', 'd1', {
      channel: 'EMAIL', to: 'buyer@getco.in', subject: 'QTN 1', message: 'Hello', deliveryMethod: 'OUTLOOK_WEB',
    });
    expect(outlookRes.mode).toBe('outlook_web');
    expect(outlookRes.outlookUrl).toContain('https://outlook.office.com/mail/deeplink/compose');
    expect(notifCreate).toHaveBeenCalledTimes(4);
  });

  it('fetches GSTIN details from live provider, local ERP fallback, and structural derivation', async () => {
    const emptyPrisma = {
      customer: { findFirst: vi.fn().mockResolvedValue(null) },
      vendor: { findFirst: vi.fn().mockResolvedValue(null) },
      company: { findFirst: vi.fn().mockResolvedValue(null) },
    };

    // 1. Live provider payload normalization
    const liveCfg = makeConfigService([
      { key: 'integration.gst.provider', value: 'gstincheck' },
      { key: 'integration.gst.apiKey', value: 'key-1' },
    ]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({
        flag: true,
        data: {
          lgnm: 'SUMESH PETROLEUM PRIVATE LIMITED',
          tradeNam: 'Sumesh Petroleum Pvt. Ltd.',
          sts: 'Active',
          dty: 'Regular',
          ctb: 'Private Limited Company',
          pradr: { addr: { bno: '226-227', st: 'GIDC Makarpura', dst: 'Vadodara', stcd: 'Gujarat', pncd: '390010' } },
        },
      }), { status: 200 }),
    );
    const liveSvc = new GstinLookupService(emptyPrisma as never, liveCfg);
    const liveRes = await liveSvc.lookup('24ABACS2821F1ZT');
    expect(liveRes).toMatchObject({
      valid: true,
      source: 'gstincheck',
      pan: 'ABACS2821F',
      stateCode: '24',
      stateName: 'Gujarat',
      legalName: 'SUMESH PETROLEUM PRIVATE LIMITED',
      tradeName: 'Sumesh Petroleum Pvt. Ltd.',
      city: 'Vadodara',
      pincode: '390010',
      status: 'Active',
    });

    // 2. Local ERP fallback when no live provider is configured
    const localPrisma = {
      customer: { findFirst: vi.fn().mockResolvedValue(null) },
      vendor: { findFirst: vi.fn().mockResolvedValue(null) },
      company: {
        findFirst: vi.fn().mockResolvedValue({
          legalName: 'Sumesh Petroleum Pvt. Ltd.',
          tradeName: null,
          addressLine1: '226 GIDC Makarpura',
          addressLine2: null,
          city: 'Vadodara',
          stateName: 'Gujarat',
          pincode: '390010',
        }),
      },
    };
    const localSvc = new GstinLookupService(localPrisma as never, makeConfigService());
    const localRes = await localSvc.lookup('24ABACS2821F1ZT');
    expect(localRes).toMatchObject({
      valid: true,
      source: 'local',
      legalName: 'Sumesh Petroleum Pvt. Ltd.',
      city: 'Vadodara',
      pincode: '390010',
    });

    // 3. Invalid checksum
    const badRes = await localSvc.lookup('24ABACS2821F1Z0');
    expect(badRes.valid).toBe(false);
    expect(badRes.error).toContain('checksum');
  });

  it('routes WhatsApp sends through QR-linked WhatsappSessionService when Cloud API is unset', async () => {
    const cfg = makeConfigService();
    const waSession = {
      isConnected: vi.fn().mockReturnValue(true),
      send: vi.fn().mockResolvedValue({ ok: true, id: 'baileys-msg-1' }),
    };
    const gw = new MessagingGateway(cfg, waSession as never);
    expect(await gw.getModes()).toEqual({ email: 'sandbox', whatsapp: 'whatsapp' });

    const pdfBuf = Buffer.from('%PDF-1.4');
    const res = await gw.whatsapp({
      to: '919825012345',
      text: 'Your invoice is ready',
      document: { filename: 'TI-1.pdf', content: pdfBuf, contentType: 'application/pdf' },
    });
    expect(res).toEqual({ ok: true, mode: 'whatsapp', id: 'baileys-msg-1', error: undefined });
    expect(waSession.send).toHaveBeenCalledWith('919825012345', 'Your invoice is ready', {
      filename: 'TI-1.pdf',
      content: pdfBuf,
      contentType: 'application/pdf',
    });

    const realSession = new WhatsappSessionService();
    expect(realSession.isConnected()).toBe(false);
    expect(realSession.getStatus().state).toBe('disconnected');
    const failSend = await realSession.send('919825012345', 'hello');
    expect(failSend.ok).toBe(false);
  });
});
