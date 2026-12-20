CREATE TABLE IF NOT EXISTS "ModuleRecord" (
    "id" TEXT NOT NULL,
    "moduleCode" TEXT NOT NULL,
    "moduleSlug" TEXT NOT NULL,
    "recordNo" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "priority" TEXT,
    "reference" TEXT,
    "notes" TEXT,
    "data" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ModuleRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ModuleRecord_moduleCode_recordNo_key" ON "ModuleRecord"("moduleCode", "recordNo");
CREATE INDEX IF NOT EXISTS "ModuleRecord_moduleSlug_status_idx" ON "ModuleRecord"("moduleSlug", "status");
CREATE INDEX IF NOT EXISTS "ModuleRecord_moduleCode_createdAt_idx" ON "ModuleRecord"("moduleCode", "createdAt");
