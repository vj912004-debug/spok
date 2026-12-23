# AI & Office Automation Extension — Architecture, Backup & Rollback Plan

## 1. Git Branch & Pre-Change Baseline

- **Development Branch:** `feat/claude-office-automation`
- **Backup Tag:** `backup/pre-ai-automation` (pinned at commit `6c261d0`)
- **Feature Flag Master Switch:** `AI_OFFICE_AUTOMATION_ENABLED` + individual per-integration enable toggles in `CompanySetting`. When disabled or unconfigured, 100% of core ERP flows (`Doc`, `DocLine`, stock, accounting ledger, approvals, GST, billing, rental, service) remain unaffected.

## 2. Database Backup & Migration Strategy

- Only **additive** SQL operations (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`) are permitted.
- **No** existing columns, tables, financial balances, documents, or historical rows are modified or deleted.
- Migration directory: `packages/database/prisma/migrations/20261223120000_ai_office_automation/migration.sql`.

### Pre-Deployment Database Backup (Run Before `npm run db:deploy`)

```bash
pg_dump "$DATABASE_URL" --format=custom --file="backups/pre-ai-automation-$(date +%Y%m%d-%H%M%S).dump"
```

### Verified Rollback Plan

1. **Disable immediately at runtime without code rollback:**
   Set `AI_OFFICE_AUTOMATION_ENABLED=false` (and `AI_ENABLED=false`) in `.env` and restart `apps/api`. All core ERP endpoints, existing WhatsApp QR / SMTP / GSTIN / PDF / Accounting flows keep working.
2. **Code rollback via Git:**
   ```bash
   git checkout backup/pre-ai-automation
   npm run build
   ```
3. **Database rollback (if ever required):**
   Restore pre-migration snapshot (`pg_restore`) OR drop only the isolated new extension tables (`OfficeEmailMessage`, `OfficeCalendarEvent`, `WhatsappMessageLog`, `EmployeeWaConsent`, `ExternalSyncRecord`, `ExternalSyncRun`, `KnowledgeDoc`, `KnowledgeChunk`, `ChatbotFeedback`, `AiApprovalItem`) and nullable columns added to `UserTask`. Existing `Doc`, `DocLine`, `JournalEntry`, `StockMove`, `Customer`, `Vendor`, `Machine`, `Product`, `User` data remains untouched.

## 3. Codebase Reuse Inventory

| Capability | Existing Reused Component | Extension Added |
|---|---|---|
| Auth & RBAC | `JwtAuthGuard`, `PermissionsGuard`, `@Secured()`, `CompanyContext` | Reused unchanged across all `/automation/*` endpoints |
| AI Runtime & Prompts | `AssistantService` (Claude + OpenAI/NVIDIA tool loop), `AiSettingsService`, `AiChatService`, `AiDocumentService` | Reused for NLP email triage, WA task extraction, knowledge Q&A, model switching, cost tracking |
| Persistent Floating AI | `FloatingAiButton`, `AiAssistantPanel` | Mounted globally in `AppShell` with model selector & export report |
| Messaging | `MessagingGateway`, `WhatsappSessionService` (QR Baileys), `IntegrationConfigService` | Extended with AES-256-GCM secret encryption, Meta Cloud Webhook + Inbox log, OAuth Gmail/Calendar/Outlook adapters |
| Tasks & Rules | `UserTask`, `AutomationRule`, `AutomationExecution`, `WorkspaceService` | Non-breaking columns (`department`, `recurrence`, `subtasks`, `comments`, `delayReason`, `sourceType`) + Kanban/Calendar/Workload/Escalation |
| Accounting & Finance | `FinanceService` (`trialBalance`, `ageing`, `cashFlow`, `partyLedger`), `DocEngineService` | Read-only deterministic feed into AI Command Center & AI Financial Assistant |
| Knowledge | `HelpArticle`, `KnowledgePage` | Extended with `KnowledgeDoc` + `KnowledgeChunk` versioned uploads & RAG citations + Salary/Management access barriers |
