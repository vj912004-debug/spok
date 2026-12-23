import { createRequire } from 'node:module';
import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { waNumber, isEmail } from '@sumesh/domain';
import { AuditService } from '../../audit/audit.service.js';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { BusinessError } from '../../core/business-error.js';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { IntegrationConfigService, type IntegrationUpdateDto } from '../../core/integration-config.service.js';
import { MessagingGateway } from '../engage/messaging.gateway.js';
import { WhatsappSessionService } from '../engage/whatsapp-session.service.js';
import { WorkspaceService } from './workspace.service.js';

const require = createRequire(import.meta.url);
const QR = require('qrcode') as { toDataURL: (text: string, opts?: object) => Promise<string> };

@Controller()
export class WorkspaceController {
  constructor(
    private readonly ws: WorkspaceService,
    private readonly integrationsCfg: IntegrationConfigService,
    private readonly messaging: MessagingGateway,
    private readonly waSession: WhatsappSessionService,
    private readonly audit: AuditService,
  ) {}

  @Get('tasks') @Secured()
  tasks(@CurrentCtx() ctx: Ctx, @Query('scope') scope?: string, @Query('status') status?: string) {
    return this.ws.tasks(ctx, { scope, status });
  }

  @Get('tasks/assignees') @Secured()
  assignees(@CurrentCtx() ctx: Ctx) { return this.ws.assignees(ctx); }

  @Post('tasks') @Secured()
  createTask(@CurrentCtx() ctx: Ctx, @Body() body: { title?: string; description?: string; assigneeId?: string; priority?: string; dueAt?: string; href?: string; module?: string }) {
    return this.ws.createTask(ctx, body);
  }

  @Patch('tasks/:id') @Secured()
  updateTask(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() body: { status?: string; evidence?: string }) {
    return this.ws.updateTask(ctx, id, body);
  }

  @Get('workspace/drafts') @Secured()
  draft(@CurrentCtx() ctx: Ctx, @Query('module') module?: string, @Query('formKey') formKey?: string) {
    if (!module || !formKey) return this.ws.listDrafts(ctx.user.id);
    return this.ws.getDraft(ctx.user.id, module, formKey);
  }

  @Post('workspace/drafts') @Secured()
  saveDraft(@CurrentCtx() ctx: Ctx, @Body() body: { module?: string; formKey?: string; payload?: unknown; entityId?: string }) {
    return this.ws.saveDraft(ctx.user.id, body);
  }

  @Delete('workspace/drafts') @Secured()
  clearDraft(@CurrentCtx() ctx: Ctx, @Query('module') module = '', @Query('formKey') formKey = '') {
    return this.ws.clearDraft(ctx.user.id, module, formKey);
  }

  @Post('sync/drafts') @Secured()
  sync(@CurrentCtx() ctx: Ctx, @Body() body: { operationId?: string; docType?: string; input?: Record<string, unknown> }) {
    return this.ws.syncDraft(ctx, body as never);
  }

  @Get('sync/status') @Secured()
  syncStatus(@CurrentCtx() ctx: Ctx) { return this.ws.syncStatus(ctx); }

  @Get('integrations/status') @Secured('settings:view')
  async integrations() {
    const set = (name: string) => Boolean(process.env[name]?.trim());
    const cfg = await this.integrationsCfg.getPublicConfig();
    return [
      { name: 'AI Assistant', configured: (process.env.AI_ENABLED || '').toLowerCase() === 'true' && (set('ANTHROPIC_API_KEY') || set('AI_API_KEY') || set('OPENAI_API_KEY')), detail: 'Assistant drafts require a person to confirm them.' },
      { name: 'Email (SMTP)', configured: cfg.smtp.configured, detail: cfg.smtp.configured ? `SMTP ready (${cfg.smtp.host}:${cfg.smtp.port}).` : 'Not configured on server (Mail App fallback available; configure SMTP below).' },
      {
        name: 'WhatsApp Business',
        configured: this.waSession.isConnected() || cfg.whatsapp.cloudApiConfigured,
        detail: this.waSession.isConnected()
          ? `Connected via QR scan (${this.waSession.getStatus().phone ?? 'linked device'}).`
          : cfg.whatsapp.cloudApiConfigured
            ? 'Cloud API credentials are configured.'
            : 'Not connected — scan WhatsApp QR on Dashboard or configure Cloud API.',
      },
      { name: 'GSTIN Live Lookup', configured: cfg.gst.configured, detail: cfg.gst.configured ? `Provider: ${cfg.gst.provider}` : 'Local ERP + PAN/State derivation active. Configure a GST provider key below for live portal lookup.' },
      { name: 'E-invoice / e-way bill', configured: (process.env.EINVOICE_MODE ?? 'sandbox').toLowerCase() === 'gsp' && set('EINVOICE_GSP_URL'), detail: `Mode: ${(process.env.EINVOICE_MODE ?? 'sandbox').toLowerCase()}` },
      { name: 'IndiaMART lead pull', configured: set('INDIAMART_CRM_KEY'), detail: 'File import of IndiaMART exports remains available without the API key.' },
      { name: 'Gmail', configured: false, detail: 'Gmail mailbox synchronisation is not connected.' },
      { name: 'Outlook', configured: false, detail: 'Optional Outlook connection is not connected.' },
      { name: 'Google Calendar', configured: false, detail: 'Calendar synchronisation is not connected.' },
      { name: 'Google Drive', configured: false, detail: 'Drive filing is not connected.' },
      { name: 'n8n', configured: set('N8N_WEBHOOK_URL'), detail: set('N8N_WEBHOOK_URL') ? 'Webhook URL is set.' : 'No n8n webhook is configured.' },
      { name: 'Tally bridge', configured: false, detail: 'No live Tally connection. Use authorised exports through Data import.' },
      { name: 'ST/Shanti ERP bridge', configured: false, detail: 'No live connection. Use authorised exports through Data import.' },
    ];
  }

  @Get('dashboard/connections') @Secured()
  async dashboardConnections() {
    const cfg = await this.integrationsCfg.getPublicConfig();
    const waStatus = this.waSession.getStatus();
    const waConnected = waStatus.connected || cfg.whatsapp.cloudApiConfigured;
    return {
      email: {
        connected: cfg.smtp.configured,
        host: cfg.smtp.host,
        from: cfg.smtp.from || cfg.smtp.user,
      },
      whatsapp: {
        connected: waConnected,
        mode: waStatus.connected ? 'qr_linked' : cfg.whatsapp.cloudApiConfigured ? 'cloud_api' : 'none',
        linkedPhone: waStatus.phone,
        linkedName: waStatus.name,
        phoneNumberId: cfg.whatsapp.phoneNumberId,
      },
    };
  }

  @Get('integrations/whatsapp/status') @Secured()
  whatsappSessionStatus() {
    return this.waSession.getStatus();
  }

  @Post('integrations/whatsapp/connect') @Secured('settings:edit')
  whatsappSessionConnect(@Body() body?: { refresh?: boolean }) {
    return this.waSession.startPairing(Boolean(body?.refresh));
  }

  @Post('integrations/whatsapp/sync-contacts') @Secured()
  async whatsappSyncContacts() {
    const contacts = await this.waSession.syncSavedContacts(true);
    return { count: contacts.length };
  }

  @Get('integrations/connection-qr') @Secured()
  async connectionQr(
    @CurrentCtx() ctx: Ctx,
    @Query('channel') channel = 'whatsapp',
    @Query('email') email?: string,
  ) {
    const cfg = await this.integrationsCfg.getPublicConfig();
    if (channel === 'email') {
      const targetEmail = (email?.trim() || cfg.smtp.from || cfg.smtp.user || ctx.company.email || ctx.user.email).replace(/^.*<([^>]+)>.*$/, '$1').trim();
      const targetUrl = `mailto:${targetEmail}?subject=${encodeURIComponent(`${ctx.company.legalName} — Email Connection Test`)}`;
      const qrDataUrl = await QR.toDataURL(targetUrl, { width: 220, margin: 1 });
      return {
        channel: 'email',
        connected: cfg.smtp.configured,
        targetUrl,
        qrDataUrl,
        caption: cfg.smtp.configured
          ? `Scan on your phone to send a verification email to ${targetEmail}`
          : 'Scan to open mail app on mobile, or enter SMTP settings below to connect server email.',
      };
    }

    const st = this.waSession.getStatus();
    return {
      channel: 'whatsapp',
      connected: st.connected || cfg.whatsapp.cloudApiConfigured,
      state: st.state,
      qrDataUrl: st.qrDataUrl,
      phone: st.phone,
      name: st.name,
      error: st.error,
      caption: st.connected
        ? `Linked to WhatsApp ${st.phone ?? ''}${st.name ? ` (${st.name})` : ''}`
        : 'Open WhatsApp on your phone → Linked Devices → Link a Device, and scan this QR code.',
    };
  }

  @Post('integrations/disconnect') @Secured('settings:edit')
  async disconnectIntegration(@CurrentCtx() ctx: Ctx, @Body() body: { channel?: 'smtp' | 'whatsapp' }) {
    if (body.channel !== 'smtp' && body.channel !== 'whatsapp') {
      throw new BusinessError('Specify channel: smtp or whatsapp.');
    }
    if (body.channel === 'whatsapp') {
      await this.waSession.disconnect();
    }
    const updated = await this.integrationsCfg.disconnect(body.channel);
    await this.audit.log({
      actorId: ctx.user.id,
      module: 'settings',
      action: 'DISCONNECT',
      entityType: 'Integrations',
      entityId: body.channel,
    });
    return updated;
  }

  @Get('integrations/config') @Secured('settings:view')
  integrationConfig() {
    return this.integrationsCfg.getPublicConfig();
  }

  @Put('integrations/config') @Secured('settings:edit')
  async saveIntegrationConfig(@CurrentCtx() ctx: Ctx, @Body() body: IntegrationUpdateDto) {
    const updated = await this.integrationsCfg.saveConfig(body);
    let smtpVerified: boolean | undefined;
    let smtpError: string | undefined;
    if (body.smtp?.host && updated.smtp.configured) {
      const check = await this.messaging.verifySmtp();
      smtpVerified = check.ok;
      smtpError = check.error;
    }
    await this.audit.log({
      actorId: ctx.user.id,
      module: 'settings',
      action: 'UPDATE',
      entityType: 'Integrations',
      entityId: 'global',
      after: { smtpHost: updated.smtp.host, smtpVerified, whatsappConfigured: updated.whatsapp.configured, gstProvider: updated.gst.provider },
    });
    return { ...updated, smtpVerified, smtpError };
  }

  @Post('integrations/test-email') @Secured('settings:edit')
  async testEmail(@CurrentCtx() ctx: Ctx, @Body() body: { to?: string }) {
    const to = body.to?.trim() || ctx.user.email;
    if (!isEmail(to)) throw new BusinessError('Enter a valid recipient e-mail address.');
    const r = await this.messaging.verifyAndTestEmail(to, ctx.company.legalName);
    if (!r.ok) throw new BusinessError(r.error ?? 'SMTP test failed.');
    return r;
  }

  @Post('integrations/test-whatsapp') @Secured('settings:edit')
  async testWhatsapp(@CurrentCtx() ctx: Ctx, @Body() body: { to?: string; message?: string }) {
    const n = waNumber(body.to);
    if (!n) throw new BusinessError('Enter a valid 10-digit Indian mobile number or number with country code.');
    const modes = await this.messaging.getModes();
    if (modes.whatsapp !== 'whatsapp') throw new BusinessError('WhatsApp is not connected yet — scan the QR code or configure Cloud API.');
    const r = await this.messaging.whatsapp({
      to: n,
      text: body.message?.trim() || `Test message from ${ctx.company.legalName} (Sumesh ERP).`,
    });
    if (!r.ok) throw new BusinessError(r.error ?? 'WhatsApp test failed.');
    return r;
  }

  @Get('knowledge') @Secured()
  knowledge(@CurrentCtx() ctx: Ctx, @Query('q') q = '') { return this.ws.knowledge(ctx, q); }

  @Get('catalog/records') @Secured()
  catalog(@CurrentCtx() ctx: Ctx, @Query('slug') slug?: string) { return this.ws.catalog(ctx, slug); }

  @Get('legacy/:table') @Secured()
  legacy(@CurrentCtx() ctx: Ctx, @Param('table') table: string) { return this.ws.legacy(ctx, table); }

  @Get('workspace/charge-templates') @Secured()
  charges(@CurrentCtx() ctx: Ctx) { return this.ws.chargeTemplates(ctx); }

  @Post('workspace/party/customer/:id/copy-quotation') @Secured()
  copy(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() body: { quotationId?: string; docType?: string }) {
    return this.ws.previousQuotationLines(ctx, id, body.quotationId ?? '', body.docType ?? '');
  }

  @Get('workspace/party/customer/:id') @Secured()
  party(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.ws.partyContext(ctx, id); }

  @Get('finance/balance-sheet') @Secured('finance:view')
  balanceSheet(@CurrentCtx() ctx: Ctx, @Query('asOf') asOf?: string) { return this.ws.balanceSheet(ctx, asOf); }

  @Get('finance/cash-flow') @Secured('finance:view')
  cashFlow(@CurrentCtx() ctx: Ctx, @Query('from') from?: string, @Query('to') to?: string) { return this.ws.cashFlow(ctx, from, to); }

  @Get('hr/employees') @Secured('hr:view')
  employees(@CurrentCtx() ctx: Ctx) { return this.ws.employees(ctx); }

  @Get('finance/bank-reconciliation') @Secured('finance:view')
  bank(@CurrentCtx() ctx: Ctx, @Query('status') status?: string) { return this.ws.bankLines(ctx, status); }

  @Post('finance/bank-reconciliation/import') @Secured('finance:create')
  importBank(@CurrentCtx() ctx: Ctx, @Body() body: { bankAccountCode?: string; rows?: { date?: string; description?: string; reference?: string; amount?: string; direction?: string }[] }) {
    return this.ws.importBankLines(ctx, body);
  }

  @Post('finance/bank-reconciliation/:id/match') @Secured('finance:approve')
  match(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() body: { docId?: string }) {
    return this.ws.confirmBankMatch(ctx, id, body.docId ?? '');
  }

  @Post('finance/bank-reconciliation/:id/unmatch') @Secured('finance:approve')
  unmatch(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.ws.unmatchBankLine(ctx, id); }

  @Get('portal/summary') @UseGuards(JwtAuthGuard)
  portal(@CurrentUser() user: AuthUser) { return this.ws.portalSummary(user); }

  @Get('portal/documents/:id/pdf') @UseGuards(JwtAuthGuard)
  async portalPdf(@CurrentUser() user: AuthUser, @Param('id') id: string, @Res() res: Response) {
    const { buffer, fileName } = await this.ws.portalPdf(user, id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.end(buffer);
  }

  @Post('portal/requests') @UseGuards(JwtAuthGuard)
  portalRequest(@CurrentUser() user: AuthUser, @Body() body: { type?: string; subject?: string; details?: string }) {
    return this.ws.portalRequest(user, body);
  }
}
