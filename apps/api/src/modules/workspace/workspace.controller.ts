import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { WorkspaceService } from './workspace.service.js';

@Controller()
export class WorkspaceController {
  constructor(private readonly ws: WorkspaceService) {}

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
  integrations() {
    const set = (name: string) => Boolean(process.env[name]?.trim());
    return [
      { name: 'Claude AI', configured: (process.env.AI_ENABLED || '').toLowerCase() === 'true' && set('ANTHROPIC_API_KEY'), detail: 'Assistant drafts require a person to confirm them.' },
      { name: 'Email (SMTP)', configured: set('SMTP_HOST'), detail: set('SMTP_HOST') ? 'SMTP host is set. Sending still needs confirmation.' : 'Sandbox mode: sends are logged and nothing leaves the server.' },
      { name: 'WhatsApp Business', configured: set('WHATSAPP_API_TOKEN') && set('WHATSAPP_PHONE_NUMBER_ID'), detail: set('WHATSAPP_API_TOKEN') && set('WHATSAPP_PHONE_NUMBER_ID') ? 'Cloud API credentials are set.' : 'Sandbox mode: messages are logged and nothing is delivered.' },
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
