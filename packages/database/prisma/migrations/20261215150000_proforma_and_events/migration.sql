-- Additive proforma, advance allocation, and business events. No drops.

CREATE TYPE "ProformaStatus" AS ENUM ('DRAFT', 'ISSUED', 'CANCELLED');

CREATE TABLE "ProformaInvoice" (
  "id" TEXT NOT NULL,
  "piNo" TEXT NOT NULL,
  "status" "ProformaStatus" NOT NULL DEFAULT 'DRAFT',
  "customerId" TEXT NOT NULL,
  "salesOrderId" TEXT,
  "quotationId" TEXT,
  "piDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "validUntil" TIMESTAMP(3),
  "placeOfSupply" TEXT,
  "taxableAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "cgst" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "sgst" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "igst" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "gstRate" DECIMAL(5,2) NOT NULL DEFAULT 18,
  "totalAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "advancePercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "advanceRequired" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "advanceReceived" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "paymentTerms" TEXT,
  "deliveryTerms" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProformaInvoice_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProformaInvoice_piNo_key" ON "ProformaInvoice"("piNo");
CREATE INDEX "ProformaInvoice_customerId_idx" ON "ProformaInvoice"("customerId");
CREATE INDEX "ProformaInvoice_salesOrderId_idx" ON "ProformaInvoice"("salesOrderId");
CREATE INDEX "ProformaInvoice_status_idx" ON "ProformaInvoice"("status");

ALTER TABLE "ProformaInvoice" ADD CONSTRAINT "ProformaInvoice_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProformaInvoice" ADD CONSTRAINT "ProformaInvoice_salesOrderId_fkey"
  FOREIGN KEY ("salesOrderId") REFERENCES "SalesOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProformaInvoice" ADD CONSTRAINT "ProformaInvoice_quotationId_fkey"
  FOREIGN KEY ("quotationId") REFERENCES "Quotation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ProformaInvoiceLine" (
  "id" TEXT NOT NULL,
  "proformaId" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "unitPrice" DECIMAL(14,2) NOT NULL,
  "lineTotal" DECIMAL(14,2) NOT NULL,
  CONSTRAINT "ProformaInvoiceLine_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProformaInvoiceLine_proformaId_idx" ON "ProformaInvoiceLine"("proformaId");
ALTER TABLE "ProformaInvoiceLine" ADD CONSTRAINT "ProformaInvoiceLine_proformaId_fkey"
  FOREIGN KEY ("proformaId") REFERENCES "ProformaInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AdvanceAdjustment" (
  "id" TEXT NOT NULL,
  "proformaId" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdvanceAdjustment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AdvanceAdjustment_proformaId_idx" ON "AdvanceAdjustment"("proformaId");
CREATE INDEX "AdvanceAdjustment_invoiceId_idx" ON "AdvanceAdjustment"("invoiceId");
ALTER TABLE "AdvanceAdjustment" ADD CONSTRAINT "AdvanceAdjustment_proformaId_fkey"
  FOREIGN KEY ("proformaId") REFERENCES "ProformaInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdvanceAdjustment" ADD CONSTRAINT "AdvanceAdjustment_invoiceId_fkey"
  FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Payment" ADD COLUMN "proformaId" TEXT;
CREATE INDEX "Payment_proformaId_idx" ON "Payment"("proformaId");
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_proformaId_fkey"
  FOREIGN KEY ("proformaId") REFERENCES "ProformaInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "BusinessEvent" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "payload" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BusinessEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "BusinessEvent_name_createdAt_idx" ON "BusinessEvent"("name", "createdAt");
CREATE INDEX "BusinessEvent_entityType_entityId_idx" ON "BusinessEvent"("entityType", "entityId");
