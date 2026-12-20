-- CreateTable
CREATE TABLE "DocAllocation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "fromDocId" TEXT NOT NULL,
    "fromType" TEXT NOT NULL,
    "toDocId" TEXT NOT NULL,
    "toType" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "reversedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DocAllocation_fromDocId_idx" ON "DocAllocation"("fromDocId");

-- CreateIndex
CREATE INDEX "DocAllocation_toDocId_idx" ON "DocAllocation"("toDocId");

-- CreateIndex
CREATE INDEX "DocAllocation_companyId_kind_idx" ON "DocAllocation"("companyId", "kind");

-- AddForeignKey
ALTER TABLE "DocAllocation" ADD CONSTRAINT "DocAllocation_fromDocId_fkey" FOREIGN KEY ("fromDocId") REFERENCES "Doc"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocAllocation" ADD CONSTRAINT "DocAllocation_toDocId_fkey" FOREIGN KEY ("toDocId") REFERENCES "Doc"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

