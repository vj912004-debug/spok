-- Additive, non-destructive extension for AI & Office Automation modules.
-- Safe to apply multiple times; touches zero existing ERP transaction records.

ALTER TABLE "UserTask"
  ADD COLUMN IF NOT EXISTS "department" TEXT,
  ADD COLUMN IF NOT EXISTS "recurrence" TEXT,
  ADD COLUMN IF NOT EXISTS "delayReason" TEXT,
  ADD COLUMN IF NOT EXISTS "sourceType" TEXT,
  ADD COLUMN IF NOT EXISTS "sourceRef" TEXT,
  ADD COLUMN IF NOT EXISTS "subtasks" JSONB,
  ADD COLUMN IF NOT EXISTS "comments" JSONB,
  ADD COLUMN IF NOT EXISTS "attachments" JSONB,
  ADD COLUMN IF NOT EXISTS "reminderAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "escalatedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "OfficeEmailMessage" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'gmail',
  "externalId" TEXT NOT NULL,
  "threadId" TEXT,
  "fromEmail" TEXT NOT NULL,
  "fromName" TEXT,
  "toEmail" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "snippet" TEXT,
  "bodyText" TEXT,
  "attachmentsMeta" JSONB,
  "receivedAt" TIMESTAMP(3) NOT NULL,
  "isUnread" BOOLEAN NOT NULL DEFAULT true,
  "priority" TEXT NOT NULL DEFAULT 'NORMAL',
  "needsReply" BOOLEAN NOT NULL DEFAULT true,
  "repliedAt" TIMESTAMP(3),
  "aiSummary" TEXT,
  "suggestedReply" TEXT,
  "gmailDraftId" TEXT,
  "templateCode" TEXT,
  "assignedEmployeeId" TEXT,
  "linkedPartyType" TEXT,
  "linkedPartyId" TEXT,
  "linkedDocType" TEXT,
  "linkedDocId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'INBOX',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OfficeEmailMessage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "OfficeEmailMessage_provider_externalId_key" ON "OfficeEmailMessage"("provider", "externalId");
CREATE INDEX IF NOT EXISTS "OfficeEmailMessage_receivedAt_idx" ON "OfficeEmailMessage"("receivedAt");
CREATE INDEX IF NOT EXISTS "OfficeEmailMessage_priority_needsReply_idx" ON "OfficeEmailMessage"("priority", "needsReply");

CREATE TABLE IF NOT EXISTS "OfficeCalendarEvent" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'erp',
  "externalId" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "location" TEXT,
  "startAt" TIMESTAMP(3) NOT NULL,
  "endAt" TIMESTAMP(3) NOT NULL,
  "allDay" BOOLEAN NOT NULL DEFAULT false,
  "recurrence" TEXT,
  "attendeeIds" JSONB,
  "organizerId" TEXT,
  "linkedDocType" TEXT,
  "linkedDocId" TEXT,
  "linkedPartyType" TEXT,
  "linkedPartyId" TEXT,
  "reminderMinutes" INTEGER NOT NULL DEFAULT 30,
  "reminderChannel" TEXT NOT NULL DEFAULT 'IN_APP',
  "reminderSentAt" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OfficeCalendarEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "OfficeCalendarEvent_startAt_idx" ON "OfficeCalendarEvent"("startAt");
CREATE INDEX IF NOT EXISTS "OfficeCalendarEvent_organizerId_idx" ON "OfficeCalendarEvent"("organizerId");

CREATE TABLE IF NOT EXISTS "WhatsappMessageLog" (
  "id" TEXT NOT NULL,
  "direction" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'cloud_api',
  "wamid" TEXT,
  "waPhone" TEXT NOT NULL,
  "contactName" TEXT,
  "messageType" TEXT NOT NULL DEFAULT 'text',
  "body" TEXT NOT NULL,
  "templateName" TEXT,
  "status" TEXT NOT NULL DEFAULT 'RECEIVED',
  "error" TEXT,
  "linkedPartyType" TEXT,
  "linkedPartyId" TEXT,
  "linkedDocType" TEXT,
  "linkedDocId" TEXT,
  "linkedTaskId" TEXT,
  "actorUserId" TEXT,
  "consentVerified" BOOLEAN NOT NULL DEFAULT false,
  "payload" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WhatsappMessageLog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WhatsappMessageLog_wamid_key" ON "WhatsappMessageLog"("wamid");
CREATE INDEX IF NOT EXISTS "WhatsappMessageLog_waPhone_createdAt_idx" ON "WhatsappMessageLog"("waPhone", "createdAt");
CREATE INDEX IF NOT EXISTS "WhatsappMessageLog_linkedTaskId_idx" ON "WhatsappMessageLog"("linkedTaskId");

CREATE TABLE IF NOT EXISTS "EmployeeWaConsent" (
  "id" TEXT NOT NULL,
  "employeeId" TEXT,
  "userId" TEXT,
  "phone" TEXT NOT NULL,
  "consented" BOOLEAN NOT NULL DEFAULT false,
  "consentedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmployeeWaConsent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "EmployeeWaConsent_phone_key" ON "EmployeeWaConsent"("phone");
CREATE INDEX IF NOT EXISTS "EmployeeWaConsent_userId_idx" ON "EmployeeWaConsent"("userId");

CREATE TABLE IF NOT EXISTS "ExternalSyncRecord" (
  "id" TEXT NOT NULL,
  "system" TEXT NOT NULL,
  "companyName" TEXT NOT NULL DEFAULT '',
  "entityKind" TEXT NOT NULL,
  "externalKey" TEXT NOT NULL,
  "displayName" TEXT,
  "erpEntityId" TEXT,
  "erpDocType" TEXT,
  "payload" JSONB NOT NULL,
  "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ExternalSyncRecord_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ExternalSyncRecord_system_companyName_entityKind_externalKey_key" ON "ExternalSyncRecord"("system", "companyName", "entityKind", "externalKey");
CREATE INDEX IF NOT EXISTS "ExternalSyncRecord_system_entityKind_idx" ON "ExternalSyncRecord"("system", "entityKind");

CREATE TABLE IF NOT EXISTS "ExternalSyncRun" (
  "id" TEXT NOT NULL,
  "system" TEXT NOT NULL,
  "companyName" TEXT,
  "mode" TEXT NOT NULL DEFAULT 'READ_ONLY',
  "status" TEXT NOT NULL,
  "recordCount" INTEGER NOT NULL DEFAULT 0,
  "error" TEXT,
  "summary" JSONB,
  "triggeredBy" TEXT,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  CONSTRAINT "ExternalSyncRun_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ExternalSyncRun_system_startedAt_idx" ON "ExternalSyncRun"("system", "startedAt");

CREATE TABLE IF NOT EXISTS "KnowledgeDoc" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'SOP',
  "module" TEXT,
  "fileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "storagePath" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "allowedRoles" JSONB,
  "isConfidential" BOOLEAN NOT NULL DEFAULT false,
  "uploadedById" TEXT,
  "approvedById" TEXT,
  "approvedAt" TIMESTAMP(3),
  "contentText" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KnowledgeDoc_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "KnowledgeDoc_status_category_idx" ON "KnowledgeDoc"("status", "category");

CREATE TABLE IF NOT EXISTS "KnowledgeChunk" (
  "id" TEXT NOT NULL,
  "docId" TEXT NOT NULL,
  "chunkIndex" INTEGER NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "KnowledgeChunk_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "KnowledgeChunk_docId_fkey" FOREIGN KEY ("docId") REFERENCES "KnowledgeDoc"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "KnowledgeChunk_docId_chunkIndex_idx" ON "KnowledgeChunk"("docId", "chunkIndex");

CREATE TABLE IF NOT EXISTS "ChatbotFeedback" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "question" TEXT NOT NULL,
  "answer" TEXT NOT NULL,
  "helpful" BOOLEAN NOT NULL,
  "incorrectReport" BOOLEAN NOT NULL DEFAULT false,
  "comment" TEXT,
  "sources" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChatbotFeedback_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ChatbotFeedback_createdAt_idx" ON "ChatbotFeedback"("createdAt");

CREATE TABLE IF NOT EXISTS "AiApprovalItem" (
  "id" TEXT NOT NULL,
  "actionType" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "companyId" TEXT,
  "requestedById" TEXT,
  "decidedById" TEXT,
  "decisionNote" TEXT,
  "executedAt" TIMESTAMP(3),
  "executionRef" TEXT,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AiApprovalItem_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AiApprovalItem_status_createdAt_idx" ON "AiApprovalItem"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "AiApprovalItem_actionType_status_idx" ON "AiApprovalItem"("actionType", "status");
