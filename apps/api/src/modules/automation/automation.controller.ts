import { Body, Controller, Get, Headers, Param, Patch, Post, Put, Query, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentCtx, Secured, type Ctx } from '../../core/company-context.js';
import { BusinessError } from '../../core/business-error.js';
import { AutomationConfigService, type IntegrationKey } from './automation-config.service.js';
import { GmailIntegrationService } from './gmail.service.js';
import { WhatsappAutomationService } from './whatsapp-automation.service.js';
import { CalendarReminderService } from './calendar.service.js';
import { TallyShantiService } from './tally-shanti.service.js';
import { KnowledgeChatbotService } from './knowledge-chatbot.service.js';
import { FinancialAssistantService } from './financial-assistant.service.js';
import { ApprovalWorkflowService } from './approval-workflow.service.js';

@Controller()
export class AutomationController {
  constructor(
    private readonly cfg: AutomationConfigService,
    private readonly gmail: GmailIntegrationService,
    private readonly wa: WhatsappAutomationService,
    private readonly calendar: CalendarReminderService,
    private readonly bridge: TallyShantiService,
    private readonly kb: KnowledgeChatbotService,
    private readonly fin: FinancialAssistantService,
    private readonly ops: ApprovalWorkflowService,
  ) {}

  // ── 1. AI COMMAND CENTER & ANALYTICS ────────────────────────────────────
  @Get('automation/command-center') @Secured()
  commandCenter(@CurrentCtx() ctx: Ctx) { return this.fin.commandCenter(ctx); }

  @Get('automation/reports/summary') @Secured()
  reportsSummary(@CurrentCtx() ctx: Ctx) { return this.fin.reportsSummary(ctx); }

  // ── 2. INTEGRATION SETTINGS ─────────────────────────────────────────────
  @Get('automation/integrations') @Secured('settings:view')
  listIntegrations() { return this.cfg.getAllStatuses(); }

  @Put('automation/integrations/:key') @Secured('settings:edit')
  saveIntegration(@Param('key') key: IntegrationKey, @Body() body: Record<string, unknown>) {
    return this.cfg.save(key, body);
  }

  @Post('automation/integrations/:key/toggle') @Secured('settings:edit')
  toggleIntegration(@Param('key') key: IntegrationKey, @Body() body: { enabled: boolean }) {
    return this.cfg.setEnabled(key, Boolean(body.enabled));
  }

  @Post('automation/integrations/:key/disconnect') @Secured('settings:edit')
  disconnectIntegration(@Param('key') key: IntegrationKey) { return this.cfg.disconnect(key); }

  @Post('automation/integrations/:key/test') @Secured('settings:edit')
  testIntegration(@Param('key') key: IntegrationKey) { return this.cfg.testConnection(key); }

  @Get('automation/sync-runs') @Secured()
  syncRuns(@Query('system') system?: string) { return this.cfg.syncRuns(system); }

  // ── 3. GMAIL & EMAIL MANAGEMENT ─────────────────────────────────────────
  @Get('automation/gmail/oauth-url') @Secured('settings:edit')
  gmailOauthUrl(@Query('redirectUri') redirectUri = '') { return this.gmail.oauthUrl(redirectUri); }

  @Post('automation/gmail/oauth-callback') @Secured('settings:edit')
  gmailOauthCallback(@Body() body: { code: string; redirectUri: string }) { return this.gmail.exchangeOAuthCode(body.code, body.redirectUri); }

  @Post('automation/gmail/sync') @Secured()
  gmailSync(@CurrentCtx() ctx: Ctx) { return this.gmail.syncInbox(ctx); }

  @Get('automation/gmail/messages') @Secured()
  gmailList(@Query() q: { search?: string; priority?: string; unread?: string; pendingReply?: string }) { return this.gmail.list(q); }

  @Get('automation/gmail/templates') @Secured()
  gmailTemplates() { return this.gmail.templates(); }

  @Post('automation/gmail/messages/:id/ai-draft') @Secured()
  gmailAiDraft(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.gmail.generateAiSummaryAndDraft(ctx, id); }

  @Patch('automation/gmail/messages/:id/assign') @Secured()
  gmailAssign(@Param('id') id: string, @Body() body: { employeeId?: string | null }) { return this.gmail.assignEmployee(id, body.employeeId ?? null); }

  @Post('automation/gmail/queue-send') @Secured()
  gmailQueueSend(@CurrentCtx() ctx: Ctx, @Body() body: { emailId?: string; to: string; subject: string; body: string }) {
    return this.gmail.queueEmailForApproval(ctx, body);
  }

  @Get('automation/gmail/pending-digest') @Secured()
  gmailDigest(@Query('sendWhatsappTo') to?: string) { return this.gmail.pendingReplyDigest(to); }

  // ── 4. WHATSAPP BUSINESS & AI TASK ASSIGNMENT + WEBHOOK ─────────────────
  @Get('automation/whatsapp/inbox') @Secured()
  waInbox(@Query('phone') phone?: string) { return this.wa.inbox(phone); }

  @Get('automation/whatsapp/templates') @Secured()
  waTemplates() { return this.wa.templates(); }

  @Get('automation/whatsapp/consents') @Secured()
  waConsents() { return this.wa.consents(); }

  @Post('automation/whatsapp/consents') @Secured('settings:edit')
  waUpsertConsent(@CurrentCtx() ctx: Ctx, @Body() body: { phone: string; employeeId?: string; userId?: string; consented: boolean }) {
    return this.wa.upsertConsent(ctx, body);
  }

  @Post('automation/whatsapp/assign-task') @Secured()
  waAssignTask(@CurrentCtx() ctx: Ctx, @Body() body: { message: string; senderPhone?: string }) {
    return this.wa.assignTaskFromMessage(ctx, body);
  }

  @Get('webhooks/whatsapp')
  verifyWaWebhook(
    @Query('hub.mode') mode?: string,
    @Query('hub.verify_token') token?: string,
    @Query('hub.challenge') challenge?: string,
  ) {
    return this.wa.verifyWebhookChallenge(mode, token, challenge);
  }

  @Post('webhooks/whatsapp')
  async receiveWaWebhook(
    @Headers('x-hub-signature-256') sig: string | undefined,
    @Body() payload: Record<string, unknown>,
    @Req() req: { rawBody?: Buffer },
  ) {
    const raw = req.rawBody ?? JSON.stringify(payload);
    const valid = await this.wa.verifyWebhookPostSignature(raw, sig);
    if (!valid) throw new BusinessError('Invalid Meta webhook signature.');
    return this.wa.handleMetaWebhook(payload);
  }

  // ── 5. SMART TASK MANAGEMENT ────────────────────────────────────────────
  @Get('automation/tasks/workboard') @Secured()
  tasksWorkboard(@CurrentCtx() ctx: Ctx) {
    return this.ops.employeeWorkerWorkboard(ctx);
  }

  @Get('automation/tasks') @Secured()
  tasks(@CurrentCtx() ctx: Ctx, @Query() q: { department?: string; assigneeId?: string; status?: string }) {
    return this.ops.listEnhancedTasks(ctx, q);
  }

  @Post('automation/tasks') @Secured()
  createTask(@CurrentCtx() ctx: Ctx, @Body() body: { title: string; description?: string; department?: string; priority?: string; recurrence?: string; dueAt?: string; assigneeId?: string; workerEmployeeId?: string; href?: string; sourceType?: string; subtasks?: { title: string; done: boolean }[] }) {
    return this.ops.createEnhancedTask(ctx, body);
  }

  @Patch('automation/tasks/:id') @Secured()
  updateTask(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() body: { status?: string; delayReason?: string; subtasks?: unknown; comment?: string }) {
    return this.ops.updateEnhancedTask(ctx, id, body);
  }

  // ── 6. CALENDAR & REMINDERS ─────────────────────────────────────────────
  @Get('automation/calendar') @Secured()
  calendarList(@CurrentCtx() ctx: Ctx, @Query() q: { from?: string; to?: string; scope?: string }) {
    return this.calendar.list(ctx, q);
  }

  @Get('automation/calendar/availability') @Secured()
  calendarAvailability(@Query('userId') userId: string, @Query('date') date: string) {
    return this.calendar.availability(userId, date || new Date().toISOString().slice(0, 10));
  }

  @Post('automation/calendar') @Secured()
  calendarCreate(@CurrentCtx() ctx: Ctx, @Body() body: Parameters<CalendarReminderService['create']>[1]) {
    return this.calendar.create(ctx, body);
  }

  @Patch('automation/calendar/:id') @Secured()
  calendarStatus(@Param('id') id: string, @Body() body: { status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' }) {
    return this.calendar.updateStatus(id, body.status);
  }

  // ── 7. TALLY ERP 9 & SHANTI ERP BRIDGES + AI FINANCIAL ASSISTANT ─────────
  @Post('automation/tally/sync') @Secured('finance:view')
  tallySync(@CurrentCtx() ctx: Ctx, @Body() body: { companyName?: string; scopes?: string[] }) {
    return this.bridge.syncTallyReadOnly(ctx, body);
  }

  @Get('automation/tally/records') @Secured('finance:view')
  tallyRecords(@Query('entityKind') entityKind?: string) { return this.bridge.listSynced('TALLY_ERP9', entityKind); }

  @Get('automation/tally/reconciliation') @Secured('finance:view')
  tallyReconcile(@CurrentCtx() ctx: Ctx) { return this.bridge.tallyReconciliation(ctx); }

  @Post('automation/tally/write-back') @Secured('finance:approve')
  tallyWriteBack(@CurrentCtx() ctx: Ctx, @Body() body: { voucherType: string; partyName: string; amount: string; date: string; narration?: string }) {
    return this.bridge.requestTallyWriteBack(ctx, body);
  }

  @Get('automation/shanti/pending-pos') @Secured('purchase:view')
  shantiSummary(@CurrentCtx() ctx: Ctx) { return this.bridge.shantiPendingPoSummary(ctx); }

  @Post('automation/shanti/import-pos') @Secured('purchase:create')
  shantiImport(@CurrentCtx() ctx: Ctx, @Body() body: { rows: { poNo: string; date?: string; vendor?: string; item?: string; qty?: string; pendingQty?: string; value?: string }[] }) {
    return this.bridge.importShantiPendingPos(ctx, body.rows ?? []);
  }

  @Get('automation/finance-ai/analysis') @Secured('finance:view')
  finAnalysis(@CurrentCtx() ctx: Ctx) { return this.fin.financialAnalysis(ctx); }

  @Get('automation/finance-ai/weekly-outstanding') @Secured('finance:view')
  finWeeklyOutstanding(@CurrentCtx() ctx: Ctx, @Query('queue') queue?: string) {
    return this.fin.weeklyOutstandingSummary(ctx, queue === 'true');
  }

  @Post('automation/finance-ai/explain') @Secured('finance:view')
  finExplain(@CurrentCtx() ctx: Ctx, @Body() body: { question: string }) {
    return this.fin.explainFinancials(ctx, body.question);
  }

  // ── 8. OFFICE KNOWLEDGE BASE & INTERNAL CHATBOT ─────────────────────────
  @Get('automation/knowledge') @Secured()
  kbList(@CurrentCtx() ctx: Ctx, @Query('category') category?: string, @Query('status') status?: string) {
    return this.kb.listDocs(ctx, { category, status });
  }

  @Post('automation/knowledge/upload') @Secured()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 15 * 1024 * 1024 } }))
  kbUpload(
    @CurrentCtx() ctx: Ctx,
    @UploadedFile() file: { originalname: string; mimetype: string; buffer: Buffer } | undefined,
    @Body() body: { title: string; category?: string; module?: string; isConfidential?: string | boolean; rawText?: string },
  ) {
    return this.kb.uploadDoc(ctx, {
      title: body.title,
      category: body.category,
      module: body.module,
      isConfidential: body.isConfidential === true || body.isConfidential === 'true',
      rawText: body.rawText,
      file,
    });
  }

  @Post('automation/knowledge/:id/approve') @Secured('settings:edit')
  kbApprove(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.kb.approveDoc(ctx, id); }

  @Post('automation/knowledge/:id/archive') @Secured('settings:edit')
  kbArchive(@CurrentCtx() ctx: Ctx, @Param('id') id: string) { return this.kb.archiveDoc(ctx, id); }

  @Post('automation/chatbot/ask') @Secured()
  chatbotAsk(@CurrentCtx() ctx: Ctx, @Body() body: { question: string }) { return this.kb.askChatbot(ctx, body.question); }

  @Post('automation/chatbot/feedback') @Secured()
  chatbotFeedback(@CurrentCtx() ctx: Ctx, @Body() body: { question: string; answer: string; helpful: boolean; incorrectReport?: boolean; comment?: string; sources?: unknown }) {
    return this.kb.recordFeedback(ctx, body);
  }

  // ── 9. WORKFLOW AUTOMATION, APPROVAL CENTER & AUDIT LOGS ────────────────
  @Get('automation/approvals') @Secured()
  approvals(@Query('status') status?: string) { return this.ops.listApprovals(status); }

  @Post('automation/approvals') @Secured()
  createApproval(@CurrentCtx() ctx: Ctx, @Body() body: { actionType: string; title: string; summary: string; payload: Record<string, unknown> }) {
    return this.ops.createApproval(ctx, body);
  }

  @Post('automation/approvals/:id/decide') @Secured('settings:edit')
  decideApproval(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() body: { decision: 'APPROVED' | 'EDITED_APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED'; note?: string; editedPayload?: Record<string, unknown> }) {
    return this.ops.decideApproval(ctx, id, body.decision, body.note, body.editedPayload);
  }

  @Get('automation/workflows') @Secured()
  workflows() { return this.ops.listWorkflows(); }

  @Post('automation/workflows') @Secured('settings:edit')
  createWorkflow(@CurrentCtx() ctx: Ctx, @Body() body: Parameters<ApprovalWorkflowService['createWorkflow']>[1]) {
    return this.ops.createWorkflow(ctx, body);
  }

  @Post('automation/workflows/:id/toggle') @Secured('settings:edit')
  toggleWorkflow(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() body: { enabled: boolean }) {
    return this.ops.toggleWorkflow(ctx, id, Boolean(body.enabled));
  }

  @Post('automation/workflows/:id/run') @Secured('settings:edit')
  runWorkflow(@CurrentCtx() ctx: Ctx, @Param('id') id: string, @Body() body?: { idempotencyKey?: string }) {
    return this.ops.runWorkflow(ctx, id, body?.idempotencyKey);
  }

  @Get('automation/logs') @Secured('audit:view')
  logs() { return this.ops.activityLogs(); }
}
