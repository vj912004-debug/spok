-- RFQ status enum
DO $$ BEGIN
  CREATE TYPE "RfqStatus" AS ENUM ('DRAFT', 'SENT', 'PARTIAL', 'CLOSED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "RequestForQuotation" (
  "id" TEXT NOT NULL,
  "rfqNo" TEXT NOT NULL,
  "status" "RfqStatus" NOT NULL DEFAULT 'DRAFT',
  "prId" TEXT,
  "title" TEXT,
  "notes" TEXT,
  "deadline" TIMESTAMP(3),
  "requiredBy" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RequestForQuotation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "RequestForQuotation_rfqNo_key" ON "RequestForQuotation"("rfqNo");
CREATE INDEX IF NOT EXISTS "RequestForQuotation_status_idx" ON "RequestForQuotation"("status");
CREATE INDEX IF NOT EXISTS "RequestForQuotation_prId_idx" ON "RequestForQuotation"("prId");
DO $$ BEGIN
  ALTER TABLE "RequestForQuotation" ADD CONSTRAINT "RequestForQuotation_prId_fkey"
    FOREIGN KEY ("prId") REFERENCES "PurchaseRequisition"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "RfqLine" (
  "id" TEXT NOT NULL,
  "rfqId" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "unit" TEXT NOT NULL DEFAULT 'NOS',
  CONSTRAINT "RfqLine_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "RfqLine_rfqId_idx" ON "RfqLine"("rfqId");
DO $$ BEGIN
  ALTER TABLE "RfqLine" ADD CONSTRAINT "RfqLine_rfqId_fkey"
    FOREIGN KEY ("rfqId") REFERENCES "RequestForQuotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "RfqVendor" (
  "id" TEXT NOT NULL,
  "rfqId" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "invitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RfqVendor_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "RfqVendor_rfqId_vendorId_key" ON "RfqVendor"("rfqId", "vendorId");
CREATE INDEX IF NOT EXISTS "RfqVendor_vendorId_idx" ON "RfqVendor"("vendorId");
DO $$ BEGIN
  ALTER TABLE "RfqVendor" ADD CONSTRAINT "RfqVendor_rfqId_fkey"
    FOREIGN KEY ("rfqId") REFERENCES "RequestForQuotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "RfqVendor" ADD CONSTRAINT "RfqVendor_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "VendorQuotation" (
  "id" TEXT NOT NULL,
  "quoteRef" TEXT NOT NULL,
  "rfqId" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "quotationDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "validityDate" TIMESTAMP(3),
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "paymentTerms" TEXT,
  "freight" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "totalAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "notes" TEXT,
  "isSelected" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VendorQuotation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "VendorQuotation_quoteRef_key" ON "VendorQuotation"("quoteRef");
CREATE INDEX IF NOT EXISTS "VendorQuotation_rfqId_idx" ON "VendorQuotation"("rfqId");
CREATE INDEX IF NOT EXISTS "VendorQuotation_vendorId_idx" ON "VendorQuotation"("vendorId");
DO $$ BEGIN
  ALTER TABLE "VendorQuotation" ADD CONSTRAINT "VendorQuotation_rfqId_fkey"
    FOREIGN KEY ("rfqId") REFERENCES "RequestForQuotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "VendorQuotation" ADD CONSTRAINT "VendorQuotation_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "VendorQuotationLine" (
  "id" TEXT NOT NULL,
  "vendorQuotationId" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "unit" TEXT NOT NULL DEFAULT 'NOS',
  "unitPrice" DECIMAL(14,2) NOT NULL,
  "discountPct" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "gstRate" DECIMAL(5,2) NOT NULL DEFAULT 18,
  "lineTotal" DECIMAL(14,2) NOT NULL,
  "deliveryDays" INTEGER,
  CONSTRAINT "VendorQuotationLine_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "VendorQuotationLine_vendorQuotationId_idx" ON "VendorQuotationLine"("vendorQuotationId");
DO $$ BEGIN
  ALTER TABLE "VendorQuotationLine" ADD CONSTRAINT "VendorQuotationLine_vendorQuotationId_fkey"
    FOREIGN KEY ("vendorQuotationId") REFERENCES "VendorQuotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Chart of Accounts / Journal
DO $$ BEGIN
  CREATE TYPE "AccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TYPE "JournalStatus" AS ENUM ('DRAFT', 'POSTED', 'REVERSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "LedgerAccount" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "accountType" "AccountType" NOT NULL,
  "parentId" TEXT,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LedgerAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "LedgerAccount_code_key" ON "LedgerAccount"("code");
CREATE INDEX IF NOT EXISTS "LedgerAccount_accountType_idx" ON "LedgerAccount"("accountType");
CREATE INDEX IF NOT EXISTS "LedgerAccount_parentId_idx" ON "LedgerAccount"("parentId");
CREATE INDEX IF NOT EXISTS "LedgerAccount_isActive_idx" ON "LedgerAccount"("isActive");
DO $$ BEGIN
  ALTER TABLE "LedgerAccount" ADD CONSTRAINT "LedgerAccount_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "LedgerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "JournalEntry" (
  "id" TEXT NOT NULL,
  "voucherNo" TEXT NOT NULL,
  "voucherDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "narration" TEXT,
  "status" "JournalStatus" NOT NULL DEFAULT 'DRAFT',
  "totalDebit" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "totalCredit" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "JournalEntry_voucherNo_key" ON "JournalEntry"("voucherNo");
CREATE INDEX IF NOT EXISTS "JournalEntry_voucherDate_idx" ON "JournalEntry"("voucherDate");
CREATE INDEX IF NOT EXISTS "JournalEntry_status_idx" ON "JournalEntry"("status");

CREATE TABLE IF NOT EXISTS "JournalLine" (
  "id" TEXT NOT NULL,
  "journalId" TEXT NOT NULL,
  "accountId" TEXT NOT NULL,
  "description" TEXT,
  "debit" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "credit" DECIMAL(14,2) NOT NULL DEFAULT 0,
  CONSTRAINT "JournalLine_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "JournalLine_journalId_idx" ON "JournalLine"("journalId");
CREATE INDEX IF NOT EXISTS "JournalLine_accountId_idx" ON "JournalLine"("accountId");
DO $$ BEGIN
  ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_journalId_fkey"
    FOREIGN KEY ("journalId") REFERENCES "JournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_accountId_fkey"
    FOREIGN KEY ("accountId") REFERENCES "LedgerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Employee enrichment
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "alternatePhone" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "dateOfBirth" TIMESTAMP(3);
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "address" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "state" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "pincode" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "emergencyContact" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "emergencyPhone" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "reportingManager" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "branch" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "basicSalary" DECIMAL(14,2);
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "pan" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "uan" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "bankName" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "bankAccountNo" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "bankIfsc" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "skills" TEXT;
ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "notes" TEXT;

-- Job card enrichment
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "initialInspection" TEXT;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "problemIdentified" TEXT;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "rootCause" TEXT;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "testingPerformed" TEXT;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "pendingWork" TEXT;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "recommendations" TEXT;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "overtimeHours" DECIMAL(8,2) NOT NULL DEFAULT 0;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "sparePartsNotes" TEXT;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "customerRemarks" TEXT;
