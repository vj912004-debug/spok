# Phase 0 — Audit & Plan (Sumesh Petroleum ERP + CRM v2)

Date: 20-12-2026 · Status: **waiting for your approval. No application code has been changed.**

> **Revision 2.** The first version of this file audited `Sumeshpet`, because `spok` was empty at the time. Two commits have since landed on `spok/main` ("first commit", then "Keep only AI Assistant and Auth, strip ERP and workflow modules"). This revision audits **that** code. `Sumeshpet` is kept below as a source of reusable logic.

---

## 1. Current state

| Check | Result |
|---|---|
| Git | `main` = 2 commits, clean. All 254 files arrived in the second commit; the stripped module code was **never committed here**, so it cannot be recovered from this repo's history. |
| Branch | This session can only push to `claude/tender-lovelace-3z3s2d` (it has `main` merged in). `rebuild/v2` can be created later from it if you prefer that name. |
| Install | `npm ci` ✅ (npm workspaces) |
| API typecheck | `tsc --noEmit` ✅ |
| API tests | 7/7 ✅ (number series, auth). This needed `@rolldown/binding-linux-x64-gnu`, a native test binding that npm skipped; Phase 1 fixes it in `package.json`. |
| Web build | `next build` ✅, 5 routes. Standalone `tsc` shows one error (`LayoutProps`, a type Next generates during build). |
| Prisma | `generate` ✅. 128 models, 44 enums, 16 migrations (118 `CREATE TABLE`). |

## 2. Tech stack

| Layer | What it uses |
|---|---|
| Monorepo | npm workspaces: `apps/api`, `apps/web`, `packages/database` |
| Frontend | Next.js 16 (App Router), React 19, Tailwind 4, framer-motion, lucide, @xyflow/react. **No table, form or validation library yet.** |
| State | React context (`lib/auth.tsx`), a fetch wrapper (`lib/api.ts`), and form drafts in localStorage (`use-form-draft`) |
| Backend | NestJS 12 REST under `/api` (ESM), Swagger at `/api/docs`, class-validator DTOs |
| Database | PostgreSQL via Prisma 6 (docker-compose, or `db:up` with embedded Postgres) |
| Auth | JWT (passport-jwt) + bcrypt, password-reset OTP, `Role` → `Permission` (string codes), `PermissionsGuard`, `SUPER_ADMIN` bypass, field masking util |
| Audit | `AuditLog` + `AuditService` + `GET /api/audit` |
| PDF | `pdfkit` (`common/utils/pdf.util.ts`) plus an amount-in-words helper |
| AI | `ai/` module: chat, NL search, form assist, document extract, next actions, settings and usage logs, 1,343 lines of permission-aware tools. **The provider is OpenAI-compatible (`AI_BASE_URL`, default `gpt-4o-mini`).** |
| Hosting | docker-compose for Postgres; no production deployment config in the repo |

## 3. What exists

**API modules:** `auth`, `audit`, `ai`, `prisma` only. Every ERP controller and service was removed.

**Web screens:** `/login`, `/assistant`, `/settings/ai`, the app shell, the AI side panel and floating button, and 4 UI primitives (badge, button, input, modal).

**Database (kept in full: 128 tables, grouped):**
- **Auth/Admin:** Role, Permission, RolePermission, User, Session, PasswordResetToken, OtpCode, UserActivity, AuditLog, CompanySetting, NumberSeries, ApprovalRule, ApprovalDecision, FinancialYearClose
- **CRM/Sales:** Customer, CustomerSite, CustomerContact, Lead, Activity, Quotation(+Line), SalesOrder(+Line) ← quotationId, ProformaInvoice(+Line) ← salesOrderId/quotationId, AdvanceAdjustment (PI → Invoice), PriceList(+Item), Tender, EmdLedger, ExportOrder, OrderMilestone
- **Engineering/Make:** ProductCategory, Product, Bom, BomComponent, DrawingApproval, ProductionOrder ← salesOrderId, WorkOrder, MaterialIssue(+Line), FinishedGoodsReceipt, MaterialReservation, QualityInspection, InspectionTemplate, CalibrationRecord, CommissioningReport
- **Purchase/Stores:** Vendor, VendorRating, VendorPriceHistory, PurchaseRequisition(+Line), RequestForQuotation, RfqLine, RfqVendor, VendorQuotation(+Line), PurchaseOrder(+Line), GoodsReceipt(+Line), SupplierBill(+Line) ← poId/grnId, GateInward(+Line), ReturnReceipt(+Line), Warehouse, InventoryItem, StockTransaction
- **Rental:** RentalEquipment (already holds serial, ownership SOLD / COMPANY_RENTAL / COMPANY_STOCK, warranty, current customer, salesOrderId, productionOrderId), **MachineEvent** (timeline), RentalBooking, RentalAgreement, RentalHandover, RentalSiteLog, RentalSettlement, SiteLocation
- **Service:** ServiceRequest ← equipmentId/amcContractId/engineerId, JobCard, AmcContract, AmcMachine, OilSample, OilTestResult, FeedbackTemplate/Question, ServiceFeedback
- **Dispatch/Logistics:** DispatchChallan, Vehicle, Driver, TransportTrip
- **Finance:** Invoice(+Line) ← salesOrderId/rentalBookingId, Payment, Expense, LedgerAccount, JournalEntry, JournalLine
- **HR:** Department, Employee, LeaveRequest, AttendanceRecord
- **Platform:** Notification(+Preference), Document, DocumentTemplate, BusinessEvent, AutomationRule/Execution, UserTask, FormDraft, UserFavourite, SavedListView, SavedReport, RecentSearch, UserDashboardPreference, HelpArticle, SmsLog, Project(+Milestone, +Task), CommercialContract, **ModuleRecord** (a generic JSON record used for a "123-module catalogue")
- **AI:** AiConversation, AiMessage, AiUsageLog, AiDocumentAssist, AiSettings

**Docs:** 63 files (registries, a 350-feature catalogue, form specs, test reports). Most describe the stripped modules, so they no longer match the code.

## 4. Keep / refactor / replace

**Keep**
- The monorepo layout, NestJS + Next.js + Prisma + Postgres, JWT auth/RBAC, the audit service and the Swagger setup.
- The **schema and all 16 migrations.** The schema is a good starting point and already models most documents in the brief: Quotation → SO → PI → AdvanceAdjustment → Invoice, GateInward, SupplierBill against PO+GRN, MaterialReservation, CommissioningReport, CalibrationRecord, OilTestResult, MachineEvent.
- The AI module's structure (tools, permission checks, usage log, settings, side panel).
- The seed (972 lines): the basis for the demo data.

**Refactor**
1. **Multi-company / GSTIN (missing):** there is no `Company` table, no `companyId` on any document, `NumberSeries` is unique by document type only, and the place of supply comes from the env var `COMPANY_STATE`. The fix is a `Company` table (2 rows: the Pvt Ltd and the older firm, which has a different PAN and so is a separate legal entity), `FinancialYear`, `companyId` on every transaction table, and `NumberSeries(companyId, docType, fyId)` with patterns such as `SP/TI/26-27/0001`. A migration backfills existing rows to the Pvt Ltd.
2. **Money maths:** `gst.util.ts` uses `Number()` and `round2` floats. Replace it with `decimal.js` everywhere (the DB already uses `Decimal`). Two `Float` columns move to `Decimal`.
3. **Machine backbone:** turn `RentalEquipment` into **`Machine`** (rename the table via a migration, keeping all data) so that every serial has one row, whether stock, rental fleet, sold or customer-owned. `MachineEvent` becomes the lifetime timeline, written by every module. JobCard, ProductionOrder, ServiceRequest, Invoice and CommissioningReport link via `machineId`.
4. **Document framework:** add `DocumentLink(parentType, parentId, childType, childId)` for the parent/child chain on every document, a shared status machine (Draft → Submitted → Approved → Closed / Cancelled), cancel-with-reason that reverses stock and ledger postings, and attachments via `Document`.
5. **AI provider:** the brief requires the **Anthropic Claude API**. Add a Claude provider (tool-calling, key from env, server-only) and make it the default. Keep the provider interface.
6. **Docs:** move the 63 legacy docs to `docs/legacy/`. Rewrite `README.md` and `AGENTS.md`. `AGENTS.md` currently says "do not rebuild modules / preserve the 123-module catalogue", which contradicts this rebuild.

**Replace**
- `ModuleRecord` (generic JSON records): use real typed tables. The table and its data stay until you confirm they can be archived.

**Add to the web app (needs your OK):**
- `@tanstack/react-table` + `@tanstack/react-virtual` for dense lists
- `react-hook-form` + `zod` for forms and the item grid
- `cmdk` for the Ctrl+K palette
- `decimal.js`
- On the API side, `@anthropic-ai/sdk`

These are libraries inside your existing stack, not a stack change.

## 5. Reuse from `Sumeshpet` (strongly recommended)
Your other repo `Sumeshpet` (Next.js + Prisma, 165 passing unit tests) has **pure, database-free TypeScript domain logic** that can be ported into a new `packages/domain` with its tests:
- GST split and document totals
- Conversion balances (no quantity converted twice)
- Approval rule matching
- Rental pro-rata billing with `billedUpTo`
- Availability clashes
- Oil test verdicts and trends
- AMC schedule
- SLA
- Weighted-average stock and the negative-stock check
- 3-way match and TDS
- Chart of accounts and posting rules
- E-invoice payload and EWB validity
- GSTR-1/3B builder
- Tally XML
- Bank-reco matching
- FY/number-series and Indian formatting

This saves an estimated 25–30% of the work and brings tested business rules with it. Only the pure logic moves, not its UI or server code.

## 6. Data to migrate
- **This repo's database:** I have no access to any database you run. If one holds real data, every change ships as an additive Prisma migration with a backfill (companyId → Pvt Ltd, RentalEquipment → Machine, NumberSeries keys), is tested on a copy first, and nothing is dropped.
- **ST-ERP exports and `Sumeshpet` data:** import tools in Phase 10 (Excel/CSV templates, dry run, error report) for items, customers, vendors, machines/serials, opening stock, open SOs/POs, outstanding balances, active rentals and AMC contracts.

## 7. Target folder structure
```
apps/api/src/
  core/          documents (status machine, convert-to, links, cancel/reverse), numbering, approvals,
                 audit, attachments, pdf (letterhead per company), search, company-context
  modules/
    masters/  crm/  sales/  engineering/  mrp/  purchase/  stores/  production/  qc/
    bill-passing/  dispatch/  billing/  rental/  service/  machines/  costing/  finance/
    statutory/  hr/  dashboard/  notifications/  ai/  import/
  integrations/  einvoice (sandbox|gsp), gstin-lookup, indiamart, whatsapp, email
  jobs/          scheduled jobs (rent invoicing, AMC, reminders, alerts)
packages/
  database/      Prisma schema, migrations, seed (per-lane demo chains)
  domain/        pure business rules + Vitest (ported/extended from Sumeshpet)
apps/web/src/
  app/(app)/<module>/<doc>/            list → [id] form (ST-ERP pattern)
  components/erp/  DocumentList, DocumentForm, LineGrid, ChainStrip, StatusPill,
                   ConvertMenu, AttachmentPanel, ApprovalBar, CommandPalette, FKeyProvider
  app/(mobile)/engineer/               service-engineer screens
```

## 8. Schema changes (on top of the 128 existing tables)
| Change | Relations |
|---|---|
| **Company** (legalName, gstin, pan, stateCode, address, einvoiceApplicable, docPrefix, letterhead) | 1 → many on every transaction table |
| **UserCompany** (userId, companyId, roleId, isDefault) | User ↔ Company |
| **FinancialYear** (companyId, code `26-27`, start, end, isCurrent) | NumberSeries, documents |
| NumberSeries: + companyId, fyId, pattern; unique(companyId, documentType, fyId) | |
| `companyId` + `fyId` on Quotation, SalesOrder, PI, Invoice, PO, GRN, SupplierBill, Payment, JournalEntry, StockTransaction, RentalAgreement, ServiceRequest, … | backfilled to the Pvt Ltd |
| RentalEquipment → **Machine** (+ ownership STOCK / FLEET / CUSTOMER / SOLD / SCRAPPED, modelProductId, capacityLph, yearOfMfg, amcContractId, warrantyStart/End) | MachineEvent, JobCard, ProductionOrder, ServiceRequest, Invoice, CommissioningReport, OilSample |
| **DocumentLink** (parentType/Id → childType/Id) | generic chain for every document |
| **Enquiry** (leadId, type NEW / USED / RENTAL / SERVICE, capacity, site) + Lead lost reason | Lead → Enquiry → Quotation |
| Quotation: format NEW / USED / SPARES, revision R0/R1, techSpec JSON | |
| PurchaseOrder: revision (amendment), type NORMAL / JOB_WORK | |
| **JobWorkChallan** (+Line) out/in | → ITC-04 |
| **GatePass** (returnable / non-returnable) | |
| **FatReport** (machineId, vacuum, flow, outlet BDV/PPM vs limits) → **TestCertificate**, **WarrantyCard** | Machine |
| **ReworkNote**, ProductionStage schedule (planned vs actual) | JobCard / ProductionOrder |
| **DebitNote / CreditNote** (sales and purchase) | Invoice / SupplierBill |
| Invoice: billingType MACHINE / USED / SPARES / RENT / DAMAGE / SERVICE / AMC; irn, ackNo, ackDate, signedQr, ewbNo | Company (IRN rule) |
| **SecurityDeposit** (receipt → refund/adjust, liability ledger), **ReturnInspection** (checklist + photos) | RentalAgreement |
| **ServiceQuotation**, ServiceVisit (signature, photos), engineer van Warehouse per engineer, filtration billing basis (per litre / day / lump sum) | ServiceRequest |
| **InboundLead** (source, raw payload, dedupe key) | Lead |
| **EinvoiceLog**, **EwayBillLog** | Invoice |
| Settings: 3-way tolerance, negative stock, credit check warn/block | CompanySetting |

## 9. Route map (web)
`/masters/{companies,items,customers,vendors,machines,boms,terms,users,roles,warehouses,number-series}` ·
`/crm/{leads,enquiries,pipeline,activities}` · `/sales/{quotations,customer-pos,sales-orders,proforma,receipts}` ·
`/engineering/{order-boms,ecn}` · `/mrp/{shortage,reservations,indents}` ·
`/purchase/{rfqs,comparison,purchase-orders,job-work-po}` ·
`/stores/{gate-entry,grn,issues,returns,gate-pass,job-work,transfers,ledger}` ·
`/production/{job-cards,schedule,rework}` · `/qc/{incoming,in-process,fat,certificates,calibration}` ·
`/bills/{purchase-bills,debit-notes}` · `/dispatch/{packing,challans,eway,installations}` ·
`/billing/{invoices,credit-notes,debit-notes}` ·
`/rental/{enquiries,quotations,agreements,deposits,challans,returns,inspections,fleet,calendar,billing-run}` ·
`/service/{tickets,quotations,schedule,visits,oil-tests,amc}` · `/engineer` (mobile) ·
`/machines/[serial]` · `/costing/{jobs,rental-pnl,service}` ·
`/finance/{receipts,payments,journal,ledgers,ageing,bank-reco,tds,expenses,tally}` ·
`/statutory/{gstr1,gstr3b,einvoice-log,ewb-log,itc04,tds}` · `/hr/{employees,attendance,payroll-inputs}` ·
`/dashboard` · `/approvals` · `/notifications` · `/assistant` · `/settings/*` · `/import`

API: `/api/<module>/<doc>` with standard verbs plus `POST …/:id/{submit,approve,cancel,convert}` and `GET …/:id/links`.

## 10. Phases and estimates
One session is one focused working block that ends with a commit, a demo seed, tests and a "what was built / how to test / gaps" note.

| # | Scope | Estimate |
|---|---|---|
| 1 | Foundation: Company/GSTIN, FY, number series per company+FY, company switcher, decimal money, Machine + timeline, document framework (status, convert, links, cancel/reverse, attachments, PDF letterhead), masters CRUD + Excel import/export, list/form/grid components, F-keys, Ctrl+K, `packages/domain` | 4–5 |
| 2 | Sales & CRM: lead (dedupe, score) → enquiry → follow-ups → quotation (revisions, formats) → CPO → SO → PI → advance receipt; pipeline Kanban; approvals; credit check | 3 |
| 3 | Engineering, MRP, Purchase, Stores, Bill passing (3-way match + tolerance, debit note) | 4–5 |
| 4 | Production, QC (FAT → TC + warranty card), Dispatch, TI types, CN/DN, e-invoice + EWB sandbox adapters, advance adjustment | 4 |
| 5 | Rental + auto rent invoicing | 2–3 |
| 6 | Service + mobile engineer screens + oil tests + AMC | 3 |
| 7 | Machine timeline, Costing, Finance, Statutory, HR basics | 3–4 |
| 8 | Smart features, notifications, WhatsApp/email, dashboard | 2–3 |
| 9 | AI assistant on Claude (tool-calling, drafts only) | 1–2 |
| 10 | Migration tools, testing, performance, deployment notes | 2 |
| | **Total** | **≈ 28–34 sessions** (≈ 20–24 if the Sumeshpet logic is ported) |

## 11. Decisions needed before Phase 1
1. **Base codebase:** build v2 on **`spok`** (this audit: NestJS + Next.js, schema kept, modules rebuilt) and port the logic from `Sumeshpet`? Or continue `Sumeshpet`, which is nearly complete? My recommendation: **`spok` + port the logic**, since `spok` is the codebase you prepared for this rebuild.
2. **Live data:** does any running database use this schema with real data?
3. **The stripped module code:** is it somewhere I can read (another repo or branch)? Its UI and services could be reused.
4. **Shared masters across the two GSTINs:** share customers, items, vendors and machines between both companies (recommended), with documents and books kept per company?
5. **New libraries:** OK to add TanStack Table, react-hook-form, zod, cmdk, decimal.js and `@anthropic-ai/sdk`?
6. **Branch name:** `claude/tender-lovelace-3z3s2d` instead of `rebuild/v2`?
