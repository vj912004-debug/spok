# Phase 0 — Audit & Plan (Sumesh Petroleum ERP + CRM v2)

Date: 20-12-2026 · Status: **waiting for approval, no code changed**

## 0. Which codebase this audit covers

The repository attached to this session, `vj912004-debug/spok`, is **empty**. It was created on 20-12-2026 and has no commits, branches or files. You have four other Sumesh repos, so I looked at each one (read-only clones, nothing changed):

| Repo | Last push | What it is |
|---|---|---|
| **`Sumeshpet`** | 20-12-2026 | **Full ERP + CRM**: Next.js 15 + Prisma + PostgreSQL, 102 tables, 109 screens, phases 0–5 done (including AI). **This audit covers this one.** |
| `spvt` | 12-12-2026 | Separate NestJS + Next.js pnpm monorepo, a "form-driven" dev build with 136 generic record types. Earlier attempt. |
| `sumesh` | 08-07-2026 | Vite + React frontend only (axios, no backend in repo). Early prototype. |
| `Sumeshpetroleum` | 30-06-2026 | Next.js frontend-only clickable prototype on mock data. |

On `Sumeshpet`: `npm ci`, `prisma generate`, **`tsc --noEmit` is clean** and **all 165 unit tests pass** (15 files). I did not run the e2e (Playwright) suite here because it needs a database.

**Key finding: most of the 19 modules in the brief already exist in `Sumeshpet`.** A full rebuild would throw away working, tested code. I recommend **evolving `Sumeshpet` in place**: keep its stack and architecture, close the gaps listed in §3, and refactor the two structural weak points (multi-GSTIN and the machine-serial backbone).

---

## 1. Tech stack (Sumeshpet)

| Layer | What it uses |
|---|---|
| Frontend | Next.js 15 App Router, React 19, Tailwind, Radix UI, cmdk (Ctrl+K palette), TanStack Table + Virtual, react-hook-form + zod 4, recharts, sonner |
| State | Server components and server actions for data; Zustand for UI state only |
| Backend | Next.js server actions + 26 API routes. Layers: `lib/` (pure domain logic, unit-tested) → `server/services/` (transactions, audit, BusinessError) → `server/actions/` (permission check + run) → `server/queries/` (page loaders that strip hidden fields) |
| Database | PostgreSQL 16 via Prisma 6, 10 migrations. Money `Decimal(18,2)`, quantity `Decimal(18,3)`, decimal.js for arithmetic |
| Auth | Better Auth (email/password), roles × module/action grants, field-level hiding, owner bypass, separate customer-portal sessions |
| Jobs | pg-boss worker (`worker/`), schedules in Asia/Kolkata |
| PDF | `@react-pdf/renderer` with a print-format designer |
| Files | S3-compatible storage or local disk |
| Integrations | e-invoice/EWB provider seam (sandbox + GSP), GSTIN lookup, SMTP, Meta WhatsApp Cloud API, Anthropic SDK (tool-calling, drafts only) |
| Tests | Vitest (165 unit tests) and Playwright (one suite per phase) |
| Hosting | Docker / docker-compose and Vercel (`docs/DEPLOY-VERCEL.md`). **Note:** Vercel has no always-on worker, so auto rent billing, AMC, reminders and the e-invoice retry need the worker hosted elsewhere (a small VM, Railway or Fly) or replaced with Vercel Cron. |

## 2. What exists today

Nav groups: **Today · Sell · Rent · Serve · Make · Buy · Money · People · Insights · Settings · Portal · /tech (PWA)**.

| Brief module | Exists in Sumeshpet | Notes |
|---|---|---|
| 1 Masters | ✅ mostly | Company, Branch, FY, NumberSeries `{PREFIX}/{FY}/{SEQ}`, Item, UOM, TaxRate, PriceList, Terms, Customer (+sites/contacts, GSTIN fetch), Vendor, Location, Roles, Users. **No single Machine master** (see §3.1). **Only one company per login** (see §3.2). |
| 2 Sales & CRM | ✅ mostly | Lead + activities, lead score, Kanban on leads, QTN (revisions R0/R1…, configurator), CPO, PI, SO, approvals, chain strip, PDFs, tenders. Chain is QTN → [CPO] → [PI] → SO; **no PI from SO**. Sources include IndiaMART/TradeIndia/Dial4Trade, but **there is no automatic import**. |
| 3 Engineering | ✅ partly | Versioned BOM templates, ECN (`BomChange`), order BOM copied at WO. No "suggest closest past job". No structured tech-spec sheet. |
| 4 MRP | ✅ partly | Netting against free stock and open POs, auto indent, reorder job. **No stock reservation against SO/WO.** |
| 5 Purchase | ✅ mostly | Indent → RFQ → quote comparison → PO → GRN → Bill. Job-work fields exist. **No PO amendment, no best-vendor suggestion.** |
| 6 Stores | ✅ partly | Stock ledger (weighted average), issue/return/transfer/adjust/gate pass. **No gate entry, no job-work challan out/in, no batch tracking.** |
| 7 Production | ✅ partly | Work order (holds `serialNos[]`), job-card stages, labour, costing. **No one-job-card-per-serial, no rework note.** |
| 8 QC | ✅ partly | QC inspection, test certificate. **No structured FAT report, no warranty card, no calibration register.** |
| 9 Bill passing | ✅ mostly | 3-way match with hold/override approval, TDS. **No purchase debit note, tolerance not configurable.** |
| 10 Dispatch | ✅ mostly | Packing list, dispatch, EWB sandbox. Commissioning date on equipment. **No separate installation & commissioning report.** |
| 11 Tax invoices | ✅ mostly | TI, credit note, e-invoice sandbox with retry, CGST/SGST vs IGST, advance on account. TI `kind` is MACHINE / SERVICE / RENTAL only. **No sales debit note, no explicit PI-advance adjustment on the TI.** |
| 12 Rental | ✅ strong | Fleet, rate cards, contracts, clash check, Gantt timeline (drag to extend), dispatch/return challans, damage assessment, maintenance blocks, pro-rata monthly billing run, deposits-held liability ledger. |
| 13 Service | ✅ strong | Service calls with SLA, coverage check, scheduling with technician suggestion, offline technician PWA, site reports, oil readings and trends, lab reports, AMC scheduler and renewals, expenses, QR self-service. |
| 14 Costing | ✅ partly | Work-order actual vs standard. Rental P&L per machine and service job cost need verifying and finishing. |
| 15 Finance | ✅ strong | Double-entry journal, receipts, payments, ledgers, ageing, bank reconciliation, TDS, Tally XML. |
| 16 Statutory | ✅ partly | GSTR-1, 3B, HSN, TDS. **No ITC-04.** |
| 17 HR & payroll | ✅ strong | Employees, attendance (site days from visits), leave, payroll with PF/ESI/PT/TDS, payslips. |
| 18 Machine record | ⚠️ partial | `/insights/machines` stitches history together from three separate tables. |
| 19 AI & dashboard | ✅ strong | Owner cockpit, briefing, notifications, e-mail/WhatsApp, assistant with 10 permission-checked tools, drafts only, every call logged. |

Also exists, beyond the brief: customer portal, report library with scheduled e-mails, print designer, backups, import wizard (STERP mappings), saved views.

## 3. Keep / refactor / replace

**Keep, as-is:** the layering, auth/RBAC/field hiding, audit log, number-series locking, the sales-document engine (convert, links, chain strip, revisions, approvals), the tax engine, the stock ledger, accounts/journal, rental, service, the technician PWA, people/payroll, messaging, the PDF designer, the import framework, the AI framework, and the design system.

**Refactor (structural):**

### 3.1 Machine serial backbone (most important)
Today a machine's identity is split across `WorkOrder.serialNos[]`, `RentalMachine` and `CustomerEquipment(kind=SUMESH_MACHINE)`. A machine that is built, sold, bought back, rented and sold used would have up to three unlinked records.

**Proposal:**
- A new `Machine` table, one row per serial.
- `RentalMachine.machineId` and `CustomerEquipment.machineId` become foreign keys, and those tables stay as role-specific extensions.
- A `MachineEvent` table: an append-only timeline written by every service.
- One job card per serial.
- **The migration backfills `Machine` from all three sources and matches duplicates by serial.** Nothing is dropped.

Customer transformers stay in `CustomerEquipment`, because they are not Sumesh machines.

### 3.2 Multi-company / multi-GSTIN
`User.companyId` ties each login to one company. The two GSTINs have **different PANs**: ABACS2821F is the Pvt Ltd, and AHLPS7551A is an individual's PAN, i.e. a proprietorship. That makes them two legal entities with separate books, so they should be **two `Company` rows**, not two branches.

**Proposal:**
- A `UserCompany` table (user, company, role).
- A company switcher in the existing working-context cookie (next to branch and FY).
- Company-scoped number series with formats such as `SP/TI/26-27/0001`.
- A letterhead per company.

### 3.3 UI towards ST-ERP habits
Keep the design system, which already has a left rail, list → form, dense tables, a keyboard line grid and Ctrl+K. Add:
- A global F-key map: F2 save, F3 new, F9 convert, Alt+row add.
- ST-ERP module names in the menu (Sales, Purchase, Stores, Production, QC, Dispatch, Accounts…) instead of Sell/Buy/Make/Money.

**Replace:** nothing wholesale.

## 4. Data to migrate
- If `Sumeshpet` is **live with real data** (Vercel + hosted Postgres), every change ships as a Prisma migration with a backfill. That covers machines from three tables and companies/users into `UserCompany`. No data is dropped, and each migration is tested against a copy of the database first.
- If it holds **demo data only**, the same migrations run and the seed is updated.
- ST-ERP data arrives through the import wizard. Missing templates to add: machines/serials, open SOs/POs, active rentals and AMC contracts. Items, customers, vendors, opening stock and bill-wise outstanding already exist.

## 5. Target schema changes (additions to the 102 existing tables)

| Table / change | Purpose |
|---|---|
| `UserCompany` (userId, companyId, roleId, isDefault) | multi-company access |
| `Company`: `einvoiceApplicable`, `docPrefix` | IRN rule, `SP/…` prefixes |
| `Machine` (serialNo unique, itemId/model, capacityLph, yearOfMfg, ownership STOCK / FLEET / CUSTOMER / SCRAPPED, status, locationId, customerId, siteAddressId, workOrderId, warrantyStart/End, amcContractId, qrToken) | backbone |
| `MachineEvent` (machineId, at, kind, docType, docId, summary, amount) | lifetime timeline, revenue/cost per machine |
| `RentalMachine.machineId`, `CustomerEquipment.machineId`, `ProductionJobCard.machineId` | links |
| `StockReservation` (item, location, qty, salesDocId / workOrderId) | MRP reservation |
| `PurchaseDoc` docType `DN`, `revision` on PO | purchase debit note, PO amendment |
| `GateEntry` + lines | gate entry before GRN |
| `StockDoc` docType `JW_OUT` / `JW_IN` | job-work challans → ITC-04 |
| `FatReport` (machineId, readings vs limits, result) | FAT → auto test certificate + warranty card |
| `WarrantyCard` | printable, linked to Machine |
| `CalibrationInstrument`, `CalibrationRecord` | calibration register |
| `ReworkNote` | production rework |
| `InstallationReport` | sets Machine warranty start |
| SalesDoc: docType `DN` (sales debit note), `billingType` MACHINE / USED_MACHINE / SPARES / RENT / DAMAGE / SERVICE / AMC, conversion SO → PI, PI-advance link on Receipt | billing gaps |
| `InboundLead` (source, rawPayload, dedupeKey, leadId) | IndiaMART / portal import |
| `Setting` keys: 3-way-match tolerance, negative stock, credit warn/block | configurable rules |

## 6. Route additions (existing routes kept)
`/masters/machines` · `/machines/[serial]` (timeline, also opened by QR) · `/sell/pipeline` · `/stores/gate-entry` · `/stores/job-work` · `/make/fat` · `/make/rework` · `/qc/calibration` · `/dispatch/installations` · `/money/debit-notes` · `/buy/debit-notes` · `/statutory/itc04` · `/statutory/einvoice-log` · `/statutory/ewb-log`

## 7. Phase plan (re-sequenced as gap phases)
Your 10 phases are kept, but each one becomes "verify what exists against the brief, then build the gaps". A session is one focused working block ending with a commit, a demo and test notes.

| # | Scope | Estimate |
|---|---|---|
| 1 | Multi-company (`UserCompany`, switcher, per-company series and letterhead); Machine master + backfill + `MachineEvent`; F-key map; ST-ERP menu names | 2–3 sessions |
| 2 | SO → PI, block a second PI on a fully invoiced SO; advance receipt against PI with auto-adjustment on the TI; quotation formats (new / used / spares); enquiry pipeline; follow-up nudges; IndiaMART lead import + de-duplication | 2 |
| 3 | BOM-from-past-job suggestion, stock reservation, PO amendment, job-work PO + challans, gate entry, purchase debit note, configurable tolerance, best-vendor suggestion | 3 |
| 4 | Job card per serial, rework, FAT → test certificate + warranty card, calibration, installation report → warranty, TI billing types, sales debit note, IRN-before-final-print check | 3 |
| 5 | Rental: check every brief rule; rental quotation, deposit receipt/refund documents, "no invoice this cycle" flag, Machine links | 1–2 |
| 6 | Service: service quotation, chargeable-while-covered approval, van stock, per-litre / per-day / lump-sum billing, oil trend → draft service quote | 2 |
| 7 | Machine timeline on `Machine`, rental P&L and service job cost, ITC-04, e-invoice/EWB logs, HR check | 2 |
| 8 | Remaining smart features, daily digest, worker hosting | 1–2 |
| 9 | AI: new tools (stock, job-cost explanation, returns this week, full machine history, draft service quote, draft payment reminder) | 1 |
| 10 | New import templates, rule tests, performance, deployment notes | 2 |

Each phase adds unit tests for its rules: 3-way match, advance adjustment, rent auto-billing, warranty check, stock validation. Each phase also adds a Playwright flow and demo seed data.

## 8. Decisions needed before Phase 1
1. **Codebase and repo:** evolve `Sumeshpet`, and where should the work live? (a) in the `Sumeshpet` repo on a new branch, or (b) copy `Sumeshpet` with its history into the empty `spok` repo and continue there.
2. **Live data?** Does the Vercel deployment hold real data? That decides how cautious the migrations must be.
3. **Shared masters across the two GSTINs?** Should customers, items, vendors and machines be shared by both companies (with documents and books kept separate), or fully separate per company? Shared is recommended, but it is a bigger schema change because masters are company-scoped today.
4. **Sales order sequence:** the brief says SO → PI, the current app does QTN → PI → SO. Should both paths stay allowed? Recommended: yes.
5. **Menu names:** switch to ST-ERP names (Sales / Purchase / Stores / Production / QC / Dispatch / Accounts)?
6. **Branch name:** this session can only push to `claude/tender-lovelace-3z3s2d`, so `rebuild/v2` cannot be used. Is that branch acceptable?
