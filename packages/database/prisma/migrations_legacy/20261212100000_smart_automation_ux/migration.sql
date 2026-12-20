-- Smart automation, UX, workspace, barcodes

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "uiMode" TEXT NOT NULL DEFAULT 'ADVANCED';
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "preferredLocale" TEXT NOT NULL DEFAULT 'en';

ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "hsnCode" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "gstRate" DECIMAL(5,2) NOT NULL DEFAULT 18;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "barcode" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "qrCode" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Product_barcode_key" ON "Product"("barcode");
CREATE UNIQUE INDEX IF NOT EXISTS "Product_qrCode_key" ON "Product"("qrCode");
CREATE INDEX IF NOT EXISTS "Product_barcode_idx" ON "Product"("barcode");

ALTER TABLE "Warehouse" ADD COLUMN IF NOT EXISTS "qrCode" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Warehouse_qrCode_key" ON "Warehouse"("qrCode");

ALTER TABLE "InventoryItem" ADD COLUMN IF NOT EXISTS "barcode" TEXT;
ALTER TABLE "InventoryItem" ADD COLUMN IF NOT EXISTS "qrCode" TEXT;
ALTER TABLE "InventoryItem" ADD COLUMN IF NOT EXISTS "expiryDate" TIMESTAMP(3);
CREATE UNIQUE INDEX IF NOT EXISTS "InventoryItem_barcode_key" ON "InventoryItem"("barcode");
CREATE UNIQUE INDEX IF NOT EXISTS "InventoryItem_qrCode_key" ON "InventoryItem"("qrCode");
CREATE INDEX IF NOT EXISTS "InventoryItem_barcode_idx" ON "InventoryItem"("barcode");

ALTER TABLE "ProductionOrder" ADD COLUMN IF NOT EXISTS "qrCode" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "ProductionOrder_qrCode_key" ON "ProductionOrder"("qrCode");

ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "barcode" TEXT;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "qrCode" TEXT;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "manufacturer" TEXT;
ALTER TABLE "RentalEquipment" ADD COLUMN IF NOT EXISTS "ownershipType" TEXT DEFAULT 'OWNED';
CREATE UNIQUE INDEX IF NOT EXISTS "RentalEquipment_barcode_key" ON "RentalEquipment"("barcode");
CREATE UNIQUE INDEX IF NOT EXISTS "RentalEquipment_qrCode_key" ON "RentalEquipment"("qrCode");
CREATE INDEX IF NOT EXISTS "RentalEquipment_barcode_idx" ON "RentalEquipment"("barcode");

ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "qrCode" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "JobCard_qrCode_key" ON "JobCard"("qrCode");

ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "entityType" TEXT;
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "href" TEXT;
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'INFORMATION';
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "priority" TEXT NOT NULL DEFAULT 'NORMAL';
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "snoozeUntil" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "Notification_category_idx" ON "Notification"("category");

DO $$ BEGIN CREATE TYPE "UserTaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'OVERDUE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "AutomationTriggerType" AS ENUM ('RECORD_CREATED', 'RECORD_UPDATED', 'STATUS_CHANGED', 'DATE_OFFSET', 'THRESHOLD', 'SCHEDULE_CRON', 'MANUAL_TEST'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "AutomationActionType" AS ENUM ('CREATE_NOTIFICATION', 'CREATE_TASK', 'UPDATE_STATUS', 'CREATE_DRAFT_DOCUMENT', 'ASSIGN_USER', 'ESCALATE_APPROVAL'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "UserTask" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "module" TEXT,
    "entityType" TEXT,
    "entityId" TEXT,
    "href" TEXT,
    "status" "UserTaskStatus" NOT NULL DEFAULT 'PENDING',
    "priority" TEXT NOT NULL DEFAULT 'NORMAL',
    "dueAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "assigneeId" TEXT NOT NULL,
    "createdById" TEXT,
    "sourceRuleId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UserTask_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "FormDraft" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "formKey" TEXT NOT NULL,
    "entityId" TEXT,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "FormDraft_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "UserFavourite" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "href" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "module" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserFavourite_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "UserDashboardPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "widgetKey" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "config" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserDashboardPreference_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SavedListView" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "filters" JSONB NOT NULL,
    "columns" JSONB,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SavedListView_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RecentSearch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RecentSearch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "urgentEnabled" BOOLEAN NOT NULL DEFAULT true,
    "approvalsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "tasksEnabled" BOOLEAN NOT NULL DEFAULT true,
    "remindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "infoEnabled" BOOLEAN NOT NULL DEFAULT true,
    "dailySummary" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "DocumentTemplate" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'DOCUMENT',
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DocumentTemplate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "MaterialReservation" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "productionOrderId" TEXT,
    "quantity" DECIMAL(14,3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MaterialReservation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "NumberSeries" (
    "id" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "yearPrefix" BOOLEAN NOT NULL DEFAULT true,
    "nextNumber" INTEGER NOT NULL DEFAULT 1,
    "padLength" INTEGER NOT NULL DEFAULT 4,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NumberSeries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AutomationRule" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "module" TEXT NOT NULL,
    "businessVertical" TEXT,
    "triggerType" "AutomationTriggerType" NOT NULL,
    "triggerConfig" JSONB NOT NULL,
    "conditions" JSONB,
    "actionType" "AutomationActionType" NOT NULL,
    "actionConfig" JSONB NOT NULL,
    "responsibleDepartment" TEXT,
    "assignedEmployeeId" TEXT,
    "notificationUserIds" JSONB,
    "notificationRoleCodes" JSONB,
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "priority" INTEGER NOT NULL DEFAULT 100,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AutomationRule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AutomationExecution" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "message" TEXT,
    "detail" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AutomationExecution_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "HelpArticle" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "module" TEXT,
    "body" TEXT NOT NULL,
    "roles" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "HelpArticle_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SavedReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "config" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SavedReport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AiSettings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL DEFAULT 'default',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "enabledModules" JSONB,
    "enabledRoleCodes" JSONB,
    "monthlyBudgetUsd" DECIMAL(12,2),
    "maxRequestsPerUser" INTEGER,
    "retentionDays" INTEGER NOT NULL DEFAULT 90,
    "extractionEnabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiSettings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "DocumentTemplate_code_key" ON "DocumentTemplate"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "NumberSeries_documentType_key" ON "NumberSeries"("documentType");
CREATE UNIQUE INDEX IF NOT EXISTS "HelpArticle_slug_key" ON "HelpArticle"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "AiSettings_key_key" ON "AiSettings"("key");
CREATE UNIQUE INDEX IF NOT EXISTS "FormDraft_userId_module_formKey_key" ON "FormDraft"("userId", "module", "formKey");
CREATE UNIQUE INDEX IF NOT EXISTS "UserFavourite_userId_href_key" ON "UserFavourite"("userId", "href");
CREATE UNIQUE INDEX IF NOT EXISTS "UserDashboardPreference_userId_widgetKey_key" ON "UserDashboardPreference"("userId", "widgetKey");
CREATE UNIQUE INDEX IF NOT EXISTS "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

CREATE INDEX IF NOT EXISTS "UserTask_assigneeId_status_idx" ON "UserTask"("assigneeId", "status");
CREATE INDEX IF NOT EXISTS "UserTask_dueAt_idx" ON "UserTask"("dueAt");
CREATE INDEX IF NOT EXISTS "UserTask_entityType_entityId_idx" ON "UserTask"("entityType", "entityId");
CREATE INDEX IF NOT EXISTS "FormDraft_userId_updatedAt_idx" ON "FormDraft"("userId", "updatedAt");
CREATE INDEX IF NOT EXISTS "SavedListView_userId_module_idx" ON "SavedListView"("userId", "module");
CREATE INDEX IF NOT EXISTS "RecentSearch_userId_createdAt_idx" ON "RecentSearch"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "MaterialReservation_itemId_status_idx" ON "MaterialReservation"("itemId", "status");
CREATE INDEX IF NOT EXISTS "MaterialReservation_productionOrderId_idx" ON "MaterialReservation"("productionOrderId");
CREATE INDEX IF NOT EXISTS "AutomationRule_module_enabled_idx" ON "AutomationRule"("module", "enabled");
CREATE INDEX IF NOT EXISTS "AutomationExecution_ruleId_createdAt_idx" ON "AutomationExecution"("ruleId", "createdAt");
CREATE INDEX IF NOT EXISTS "AutomationExecution_entityType_entityId_idx" ON "AutomationExecution"("entityType", "entityId");
CREATE INDEX IF NOT EXISTS "SavedReport_userId_idx" ON "SavedReport"("userId");

ALTER TABLE "UserTask" ADD CONSTRAINT "UserTask_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserTask" ADD CONSTRAINT "UserTask_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "FormDraft" ADD CONSTRAINT "FormDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserFavourite" ADD CONSTRAINT "UserFavourite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserDashboardPreference" ADD CONSTRAINT "UserDashboardPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedListView" ADD CONSTRAINT "SavedListView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RecentSearch" ADD CONSTRAINT "RecentSearch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MaterialReservation" ADD CONSTRAINT "MaterialReservation_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "InventoryItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MaterialReservation" ADD CONSTRAINT "MaterialReservation_productionOrderId_fkey" FOREIGN KEY ("productionOrderId") REFERENCES "ProductionOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AutomationExecution" ADD CONSTRAINT "AutomationExecution_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "AutomationRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
