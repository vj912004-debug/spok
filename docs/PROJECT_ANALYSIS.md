# Phase 0 — Project Analysis

**Date:** 2026-12-12 (rev: SUMESH ONE UI identity)  
**Scope:** Repository inspection against `docs/ERP_REQUIREMENTS.md`  
**Decision:** Extend existing monorepo — do **not** rebuild or change stack.  
**Product identity:** SUMESH ONE — Intelligent Business Workspace (`docs/DESIGN_SYSTEM.md`).

---

## 1. Existing project analysis

### Verdict

The repository is **not empty**. A production-oriented ERP + CRM + AI platform already exists as an npm workspaces monorepo with broad module coverage. Phase 0 must deepen and connect this system to the 20-module master specification — not start from scratch.

### Detected stack (preserve)

| Layer | Technology | Location |
|-------|------------|----------|
| Monorepo | npm workspaces | `package.json` |
| Web | Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Framer Motion, Lucide | `apps/web` |
| API | NestJS 12, class-validator, Passport JWT, Swagger `/api/docs` | `apps/api` |
| DB | PostgreSQL 16, Prisma 6 (~95 models) | `packages/database` |
| Auth | JWT + bcrypt; RBAC `module:action`; 17 roles | `apps/api/src/auth`, guards |
| PDF / Excel | PDFKit quotes/invoices; ExcelJS reports | API utils / reports |
| AI | Optional OpenAI-compatible; off unless `AI_ENABLED` | `apps/api/src/ai` |
| Local run | Docker Compose Postgres or embedded PG (`npm run db:up`) | root / database scripts |

### Repository map

```
sumesh3/
├── apps/api/          NestJS REST (:4000/api)
├── apps/web/          Next.js ERP shell (:3000)
├── packages/database/ Prisma schema, migrations, seed
├── docs/              Architecture, AI, UX, Phase 0 set
├── scripts/           Utilities / smoke helpers
├── docker-compose.yml
└── README.md
```

### What is already strong

- Shared **Customer** / **Vendor** / **Product** masters  
- CRM: leads, activities, pipeline Kanban, convert-to-customer  
- Sales: quotations (+ PDF), sales orders  
- Purchase: PR → RFQ → vendor quotes → PO → GRN  
- Inventory: warehouses, stock ledger, no negative stock, transfers  
- Production + stage work orders + QC (+ serial gate on FINAL PASS)  
- Rental: equipment/machine register, overlap-blocked bookings, handovers, site logs, settlement  
- Service: tickets, job cards, AMC (+ machine links), entitlement helpers  
- Finance: GST invoices, payments, expenses, CoA/journals  
- Dispatch challans, approval rules, NumberSeries allocator (partial wire-up)  
- Smart UX: ⌘K search, Quick Create, workspace, approval inbox, AI panel  
- Live dashboard KPIs (not hardcoded fakes)  
- Notifications never fake SENT without provider credentials  

### Incomplete / partial vs master spec

| Area | Gap |
|------|-----|
| M01 | Role matrix write API, full 2FA enroll, session table usage, backup/health UI |
| M02 | Price lists, UoM conversion master, tax master, checklist templates |
| M03 | Document version chain, signed URLs |
| M04 | Channel webhooks, tender tracker, structured requirements, SLA |
| M05 | Quotation revision chain, one-click BOM→quote |
| M06 | Drawing approval gate, payment milestones, amendments, partial dispatch |
| M08–M09 | Dedicated material issue / FG receipt docs; full MRP explode |
| M10 | Certificate PDF, calibration register, QC templates |
| M11 | Full packing/e-way live GSP |
| M12 | Full ownership-transfer history UI; all docs FK’d to Machine |
| M13 | Photo compare, e-sign agreements |
| M14 | Job-work oil filtration chain, full SLA clocks |
| M15 | Live e-invoice/e-way, credit/debit notes, TDS, GSTR packs |
| M16 | Dedicated profitability module |
| M17 | Photo compare, RAG manuals, predictions |
| M18 | Two-way WhatsApp inbox |
| M19 | Scheduled reports |
| M20 | Full offline sync UI; customer portal |
| Testing | Domain/E2E coverage still thin |

### Prior Phase 1 batch (already landed)

See `docs/PHASE1_PROGRESS.md` and `docs/assumptions.md`. Machine register, numbering, approvals, credit limit, rental ops, service entitlement/AMC, dispatch stubs, cost field mask, lockout/2FA gate, PWA foundation, and basic tests were started under prior “finish all work” instruction. **Remaining open items there still apply.**

### Duplicates / naming map

| Spec term | As-built | Action |
|-----------|----------|--------|
| ProductModel | `Product` | Keep name; document alias |
| Machine | `RentalEquipment` + `/machines` | D1=A: evolve in place |
| Service ticket | `ServiceRequest` | Keep; enrich statuses |
| Mfg job card | `WorkOrder` (stage) | Keep distinct from service `JobCard` |
| Item | `InventoryItem` / Product stock | Do not create parallel item master without migration plan |
| Optional HR/Logistics/Projects | Present | Keep as optional extensions; do not promote to 21st “core” module |

### Bugs / integrity risks (high)

1. Not all document creators use `allocateDocumentNo` yet (mixed with `generateCode`).  
2. Field-level cost hiding must stay API-enforced (bypassable if only UI).  
3. E-invoice stubs must never be presented as live government success.  
4. Domain automated tests remain sparse relative to critical workflows.  

Detail: `docs/risks.md`, `docs/gap-list.md`, `docs/coverage-matrix.md`, `docs/workflow-gaps.md`, `docs/as-built.md`.

---

## 2. Proposed system architecture

```
┌──────────────── apps/web (Next.js PWA) ────────────────┐
│ Shell: sidebar · topbar · ⌘K · Quick Create · AI FAB   │
│ Modules: 20 core + optional HR/logistics/projects      │
└──────────────────────────┬─────────────────────────────┘
                           │ REST + JWT
┌──────────────── apps/api (NestJS) ─────────────────────┐
│ Domain modules · Guards · Validation · Audit · PDF     │
│ AI service (optional) · Notifications · Approvals      │
└──────────────────────────┬─────────────────────────────┘
                           │ Prisma
┌──────────── packages/database (PostgreSQL) ────────────┐
│ One DB · masters · transactions · ledger · AI logs     │
└────────────────────────────────────────────────────────┘
```

**Principles:** one DB, one customer/vendor/product/machine, one ledger, one AI assistant, AI never posts without human confirmation.

---

## 3. Final 20-module structure

See `docs/ERP_REQUIREMENTS.md` §5 and `docs/MODULE_CHECKLIST.md`.

Optional only: HR, e-sign, telemetry (already partially present HR/logistics/projects — treat as optional extensions).

---

## 4–14. Phase 0 companion deliverables

| # | Deliverable | File |
|---|-------------|------|
| 4 | Database architecture | `docs/DATABASE_ARCHITECTURE.md` |
| 5 | Form field specifications | `docs/FORM_FIELD_SPECIFICATIONS.md` |
| 6–7 | Module & workflow diagrams | `docs/WORKFLOW_DIAGRAMS.md` |
| 8 | Business workflows | `docs/BUSINESS_WORKFLOWS.md` |
| 9 | API architecture | `docs/API_DOCUMENTATION.md` |
| 10 | Role / permission matrix | `docs/ROLE_PERMISSION_MATRIX.md` |
| 11 | Implementation phases | `docs/IMPLEMENTATION_PLAN.md` |
| 12 | External integrations | `docs/INTEGRATION_GUIDE.md` |
| 13 | Security requirements | `docs/ERP_REQUIREMENTS.md` §38 + `docs/risks.md` |
| 14 | Technical risks | `docs/risks.md` (updated summary below) |

---

## Technical risks (summary)

| Risk | Severity | Mitigation |
|------|----------|------------|
| Numbering dual-path (`generateCode` vs `NumberSeries`) | High | Finish wiring `allocateDocumentNo` everywhere |
| Incomplete Machine FKs across modules | High | Continue D1=A evolution; migration-safe |
| Live GST e-invoice without GSP | High | Keep stubs; clear UI “not submitted” |
| Thin automated tests | High | Add critical workflow tests each batch |
| Cost/margin leakage via API | High | Enforce field masks server-side |
| No job runner for renewals/SLA/billing | Medium | Add scheduler (cron/Bull) before heavy automation |
| WhatsApp/email unread as delivered | Medium | Keep SKIPPED/PENDING semantics visible |
| Schema unused tables (Session, SavedReport…) | Medium | Wire or document as deferred |

---

## Business rules requiring clarification

| ID | Topic | Recommendation |
|----|-------|----------------|
| D1 | Shared Machine model | **A** — evolve `RentalEquipment` (already assumed) |
| D2 | Document prefixes | Spec prefixes via `NumberSeries` (already assumed) |
| D3 | E-invoice / e-way GSP | Stub until credentials; confirm GSP when ready |
| D4 | Tally export | Out of first batches |
| D5 | Lead channel ingest | Webhook stubs first |
| D6 | Engineer offline PWA | Foundation exists; deepen offline queue |
| C1 | Company GSTIN, FY start, state, letterhead | Provide real company settings (no invented values) |
| C2 | Approval thresholds (discount %, PO value) | Confirm rupee/% rules |
| C3 | Stock valuation method | FIFO vs weighted average |
| C4 | Mandatory 2FA roles | Confirm Owner/Accounts/Admin |
| C5 | Branch / cost-centre model depth | Confirm multi-branch go-live timing |
| C6 | Customer portal timing | Phase 9 vs earlier pilot |
| C7 | Languages for UI | EN first; HI/GU progressive |

---

## UI/UX gap (SUMESH ONE)

| Capability | As-built | Gap |
|------------|----------|-----|
| Design tokens | Navy `#123a6d`, IBM Plex/Source Sans | Remap to `#10243A` / teal `#087F8C` / Inter or Manrope |
| Shell | Sidebar + topbar + AI panel + ⌘K | Brand as SUMESH ONE; FY selector; vertical accents |
| Density / dark mode | Single density | Compact + dark semantic theme |
| Forms/tables | FormShell, lists, some 360 pages | Simple/Advanced polish; saved views; record headers |
| Dashboards | Live KPIs | Layout polish per `UI_UX_GUIDELINES.md` — no fake data |

Backend/modules already largely in place (`PHASE2_PROGRESS.md`). Next authorized coding phase should prioritize **design system application** without discarding APIs.

## Phase 0 completion criteria

- [x] Repository inspected  
- [x] Master spec saved to `docs/ERP_REQUIREMENTS.md` (SUMESH ONE update)  
- [x] Design system + UI/UX guidelines written  
- [x] Analysis + architecture + checklist + diagrams + matrix docs present  
- [ ] **Company approval** for Phase 1 UI token/shell work  

**No major irreversible architecture change is proposed.** Stack stays Next.js + NestJS + Prisma + PostgreSQL. UI evolves via tokens + shell branding.
