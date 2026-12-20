# As-built — Sumesh Petroleum ERP + CRM

**Audit date:** 2026-03-12  
**Scope:** Phase 0 discovery only (no code changes).  
**Repo root:** `/Users/apple/Desktop/sumesh3`

---

## 1. Detected stack and conventions

| Layer | Technology | Location |
|-------|------------|----------|
| Monorepo | npm workspaces (`apps/*`, `packages/*`) | `package.json` |
| Web | Next.js **16.5** (App Router), React **19**, TypeScript, Tailwind **4**, Framer Motion, Lucide | `apps/web` |
| API | NestJS **12**, class-validator DTOs, Passport JWT, Swagger | `apps/api` |
| Database | PostgreSQL **16**, Prisma **6** | `packages/database` |
| Auth | JWT bearer + bcryptjs; RBAC `module:action` | `apps/api/src/auth`, `common/guards` |
| Docs/PDF | PDFKit quotations/invoices; ExcelJS report export | `apps/api/src/common/utils/pdf.util.ts`, `reports` |
| AI (optional) | OpenAI-compatible HTTP; off unless `AI_ENABLED` | `apps/api/src/ai` |
| Deploy local | `docker-compose.yml` (Postgres) or embedded PG via `npm run db:up` | root, `packages/database/scripts/start-pg.ts` |

**Conventions observed (must reuse in Phase 1):**

- Nest module-per-domain under `apps/api/src/<domain>/`
- Permission codes seeded as `{module}:{action}` lowercase action
- Soft deactivate via `isActive: false` (customers, vendors, products) — not hard delete (documents currently hard-delete)
- Document codes via `generateCode(prefix, prismaDelegate, field)` in `apps/api/src/common/utils/unique-code.ts` (`PREFIX-0001` style); `NumberSeries` table exists but is not used by allocators
- Roles/permissions are seed-driven; roles API is read-only (no matrix editor endpoints)
- Full-page create screens: `apps/web/src/app/(app)/{module}/new/page.tsx` + `FormShell`
- List → create via `Link` / Quick Create (`apps/web/src/components/smart/quick-create.tsx`)
- Audit via `AuditLog` service on mutations; AI via `AiUsageLog`

**Do not introduce** a new framework or ORM without justification. No second mobile native stack exists; web is the only UI.

---

## 2. Repository map

```
sumesh3/
├── apps/
│   ├── api/                 NestJS REST API (:4000/api)
│   └── web/                 Next.js ERP shell (:3000)
├── packages/
│   └── database/            Prisma schema, migrations, seed
├── docs/                    Architecture + AI/UX notes + this Phase 0 set
├── scripts/                 Utility scripts
├── docker-compose.yml
├── .env.example
└── README.md
```

### 2.1 API modules (`apps/api/src/`)

| Module folder | Controller prefix | Domain |
|---------------|-------------------|--------|
| `auth` | `/auth` | Login, me, password reset OTP |
| `users`, `roles` | `/users`, `/roles` | User CRUD, permission matrix |
| `customers`, `leads`, `activities` | `/customers`, `/leads`, `/activities` | CRM |
| `quotations`, `sales-orders` | `/quotations`, `/sales-orders` | Sales |
| `products`, `boms` | `/products`, `/boms` | Manufacturing masters |
| `purchase` | `/purchase` | PR, RFQ, vendor quotes, PO, GRN |
| `inventory` | `/inventory` | Warehouses, items, stock txns |
| `production` | `/production` | Production orders, stage work orders |
| `quality` | `/quality` | QC inspections |
| `equipment`, `rentals`, `rental-billing` | `/equipment`, `/rentals`, `/rental-billing` | Rental fleet & billing |
| `services` | `/services` | Service requests, job cards, AMC |
| `finance` | `/finance/invoices|payments|expenses` | GST invoices, receipts, expenses |
| `accounting` | `/accounting` | CoA, journals |
| `documents`, `templates` | `/documents`, `/templates` | File store, message templates |
| `notifications` | `/notifications` | In-app (+ email/WhatsApp stubs) |
| `approvals` | `/approvals` | Aggregated approval inbox |
| `automation` | `/automation` | Allow-listed automation rules |
| `dashboard`, `reports`, `search` | `/dashboard`, `/reports`, `/search` | KPIs, Excel/PDF-ish exports, global search |
| `ai` | `/ai` | Chat, search, assist, documents |
| `hr`, `logistics`, `projects` | `/hr`, `/logistics`, `/projects` (+ contracts) | Optional ops |
| `settings`, `preferences`, `workspace`, `help`, `barcode` | respective | Settings, UX prefs, QR resolve |

Swagger: `/api/docs`.

### 2.2 Web screens (`apps/web/src/app/(app)/`)

Major list + `/new` create pages exist for: leads, customers, vendors, products, bom, purchase, quotations, sales-orders, inventory (+ transfer), production, quality, equipment, rentals, service-requests, job-cards, amc, invoices, payments, expenses, accounting, hr, logistics, projects, contracts, users.

Also: dashboard, vertical dashboards, pipeline, rental-calendar, rental-billing, approvals, workspace, notifications, reports, documents, automations, settings (+ AI), help, insights, production/operator, services/field, customer 360 (`customers/[id]`), equipment 360 (`equipment/[id]`).

Shell: `apps/web/src/components/layout/app-shell.tsx`, sidebar, topbar (Quick Create, search, AI FAB).

### 2.3 Data model (Prisma)

**Canonical schema:** `packages/database/prisma/schema.prisma` (~70 models).

**Migrations:** `packages/database/prisma/migrations/` (9 numbered migrations through `20261212153000_rfq_coa_hr_jobcard`).

**Seed:** `packages/database/prisma/seed.ts` — 17 roles, permission matrix, demo users, sample masters/transactions, `NumberSeries` seed row for quotations.

### 2.4 Tests

| Suite | Path | Coverage |
|-------|------|----------|
| Unit | `apps/api/src/auth/auth.service.spec.ts` | Auth service only |
| E2E stub | `apps/api/test/app.e2e-spec.ts` | Minimal |
| Web | none project-owned | — |

**Gap:** domain workflows (GST totals, rental overlap, approvals, numbering concurrency) largely untested.

### 2.5 Background jobs / integrations

- No dedicated job runner (Bull/cron) in repo.
- `AutomationRule` / `AutomationExecution` models + API; rules can create tasks/notifications when enabled.
- Email/WhatsApp: `notifications.service.ts` returns `SKIPPED` / `PENDING` without provider env — **never fakes SENT**.
- Document storage: local filesystem under `apps/api/uploads` (not cloud signed URLs).
- AI: optional LLM; tools-only answers when LLM off.

### 2.6 Existing documentation (pre-Phase 0)

`docs/ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `AI*.md`, `SMART_*.md`, `FORM_*.md`, `USER_EXPERIENCE.md`, `AUTOMATION_RULES.md`.

---

## 3. What exists today (summary by business line)

### Shared

- One **Customer** master used by leads, quotations, SO, rentals, service, AMC, invoices.
- **Product** master with HSN/GST, costs, barcode/QR flags, BOM link.
- **RentalEquipment** holds serial numbers for the rental fleet (not a universal sold-machine register).
- GST calc (CGST/SGST/IGST) in `gst.util.ts`; invoice PDFs; sales/stock/rental/service/outstanding reports + Excel.
- AuditLog, UserActivity (login), AiUsageLog.
- Soft deactivate on key masters.

### Manufacturing

- Products, BOM (revision, DRAFT/APPROVED/SUPERSEDED, costing), PR → RFQ → vendor quotation → PO → GRN, inventory (no negative stock), production orders with stage work orders, material reservations, QC inspections (INCOMING/IN_PROCESS/FINAL), operator screen.

### Rental

- Equipment register, bookings with **overlap rejection**, availability query, agreements, calendar UI, billing calculator → invoice, equipment 360 page.

### Service

- Service requests, engineer assignment, job cards (visit notes, sign-off flag), AMC contracts (customer-level), field engineer screen, AI service-report assist.

### CRM / Sales

- Leads (statuses, category, convert-to-customer), activities, pipeline Kanban, quotations (+ PDF, discount fields, approve status), sales orders linked to quotation/production/invoices.

### Finance

- Invoices (SALES/RENTAL/SERVICE/PURCHASE), payments, expenses, ledger accounts + journals, creditLimit field on Customer (enforcement partial/absent — see coverage matrix).

### Admin / UX

- 17 roles × VIEW/CREATE/EDIT/DELETE/APPROVE/EXPORT/PRINT; company settings keys; AI settings; favourites, drafts, workspace tasks, approval inbox (aggregated), automations UI, help articles.

---

## 4. Naming map (spec ↔ as-built)

| Spec term | As-built | Notes |
|-----------|----------|-------|
| Machine | `RentalEquipment` | Fleet-centric; sold machines not first-class |
| ProductModel | `Product` | |
| Ticket | `ServiceRequest` | Status set smaller than spec |
| Work order (mfg stages) | `WorkOrder` under `ProductionOrder` | Spec “job cards” in mfg vs service `JobCard` |
| Item (stock) | `InventoryItem` | |
| Site | — | No `CustomerSite` model; free-text `siteLocation` on service |
| Number series FY QT-/SO-/… | `NumberSeries` model + `generateCode` | Series table **not wired** into `generateCode`; prefixes differ (e.g. `QUO` vs `QT`, `MO` vs `WO` for production) |

---

## 5. How to run (as documented)

See `README.md`: `docker compose up -d` or `npm run db:up` → `db:generate` / `db:migrate` / `db:seed` → `dev:api` + `dev:web`.

Demo users: `admin@sumeshpetroleum.com` / `Admin@123`; sales user in README.
