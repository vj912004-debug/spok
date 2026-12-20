-- Quality inspection industrial fields
ALTER TABLE "QualityInspection" ADD COLUMN IF NOT EXISTS "inspectedQty" DECIMAL(14,3);
ALTER TABLE "QualityInspection" ADD COLUMN IF NOT EXISTS "acceptedQty" DECIMAL(14,3);
ALTER TABLE "QualityInspection" ADD COLUMN IF NOT EXISTS "rejectedQty" DECIMAL(14,3);
ALTER TABLE "QualityInspection" ADD COLUMN IF NOT EXISTS "reworkQty" DECIMAL(14,3);
ALTER TABLE "QualityInspection" ADD COLUMN IF NOT EXISTS "disposition" TEXT;
ALTER TABLE "QualityInspection" ADD COLUMN IF NOT EXISTS "parameters" JSONB;
ALTER TABLE "QualityInspection" ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT;
