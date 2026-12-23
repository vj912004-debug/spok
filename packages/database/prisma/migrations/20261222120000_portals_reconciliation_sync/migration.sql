-- Additive: vendor portal link, bank statement lines, offline sync operations.
ALTER TABLE "User" ADD COLUMN "vendorId" TEXT;

CREATE INDEX "User_vendorId_idx" ON "User"("vendorId");

ALTER TABLE "User" ADD CONSTRAINT "User_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "BankStatementLine" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "bankAccountCode" TEXT NOT NULL,
    "txnDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL,
    "reference" TEXT NOT NULL DEFAULT '',
    "amount" DECIMAL(14,2) NOT NULL,
    "direction" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UNMATCHED',
    "matchedDocId" TEXT,
    "matchedPayment" TEXT,
    "importedById" TEXT,
    "confirmedById" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankStatementLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BankStatementLine_companyId_bankAccountCode_status_idx" ON "BankStatementLine"("companyId", "bankAccountCode", "status");
CREATE INDEX "BankStatementLine_companyId_txnDate_idx" ON "BankStatementLine"("companyId", "txnDate");
CREATE UNIQUE INDEX "BankStatementLine_companyId_bankAccountCode_txnDate_amount__key" ON "BankStatementLine"("companyId", "bankAccountCode", "txnDate", "amount", "direction", "description", "reference");

CREATE TABLE "SyncOperation" (
    "id" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "docType" TEXT NOT NULL,
    "docId" TEXT,
    "status" TEXT NOT NULL,
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SyncOperation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SyncOperation_operationId_key" ON "SyncOperation"("operationId");
CREATE INDEX "SyncOperation_userId_createdAt_idx" ON "SyncOperation"("userId", "createdAt");
