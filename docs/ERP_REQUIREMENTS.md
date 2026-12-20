# SUMESH PETROLEUM PVT. LTD.
# Master ERP + CRM + AI Software Development Specification

**Product name:** SUMESH ONE — Intelligent Business Workspace  
**Status:** Canonical primary requirements  
**Saved:** 2026-12-12 (updated with unique UI/UX design system)  
**Company:** Sumesh Petroleum Pvt. Ltd.  
**Verticals:** Manufacturing · Equipment Rental · Industrial Services  

> This document is the primary source of development requirements.  
> Preserve existing working NestJS + Next.js + Prisma functionality; extend rather than rebuild.  
> Do not invent company prices, tax settings, product specs, employees, or opening balances.  
> Use labelled development seed data only. AI assists employees; employees remain in control.

---

## 1. Role and objective

Act as a complete enterprise team (architect, full-stack, ERP/CRM, industrial, DB, UI/UX, AI, security, QA, DevOps).

Build a complete, functional, production-ready ERP + CRM + AI platform — frontend, backend, database, auth, permissions, business logic, workflows, integrations, reports, and testing.

Primary objectives: reduce Excel/manual entry/duplicate data/unnecessary clicks; improve productivity, visibility, customer service, profitability tracking; easy for non-technical employees.

**AI rule:** Assist employees operating the software. Never independently operate the business.

---

## 2. Existing project rule

If the repository has files: inspect before changing. Do not unnecessarily overwrite working functionality.

If empty: initialize per approved stack.

Maintain an implementation checklist throughout development (`docs/MODULE_CHECKLIST.md`).

---

## 3. Technology stack

| Layer | Choice |
|-------|--------|
| Frontend | Next.js App Router, React, TypeScript, Tailwind, Shadcn-style primitives (customized), RHF, Zod, TanStack Query/Table, Recharts, Framer Motion, Lucide |
| Backend | NestJS modular REST, validation, error handling, authz middleware, background jobs |
| Database | PostgreSQL, Prisma, migrations, FKs, indexes, transactions, Decimal money |
| Support | Redis where needed, object storage, PDF, Excel, Email, WhatsApp, SMS, configurable AI, OCR, STT, image analysis, PWA, Docker |

Never expose secrets to the frontend. Keep local laptop-friendly development.

**As-built:** npm monorepo `apps/web`, `apps/api`, `packages/database` — **keep this stack**.

---

# PART A — UNIQUE UI/UX DESIGN SYSTEM

## 4. Design identity

**SUMESH ONE — Intelligent Business Workspace**

Combine: modern enterprise software + premium industrial design + minimal productivity apps + intelligent workflow management + professional financial dashboards.

Usability inspiration (do not copy): Linear, Notion, Stripe, Apple-class apps, enterprise ERP.

Do **not** use a generic admin dashboard template. Create an original Sumesh design system.

## 5. Colour system

| Token | Hex / meaning |
|-------|----------------|
| Deep industrial navy | `#10243A` |
| Midnight blue | `#0B1728` |
| Petroleum teal | `#087F8C` |
| Electric blue | `#2563EB` |
| Light workspace | `#F5F7FA` |
| White surface | `#FFFFFF` |
| Primary text | `#172033` |
| Secondary text | `#64748B` |
| Border | `#E2E8F0` |

Vertical accents: Manufacturing Emerald · Rental Amber · Service Violet · Finance Blue · AI Teal.

Status: Success Green · Warning Amber · Error Red · Info Blue · Draft Grey · Pending approval Purple.

Purposeful colour use. Professional dark mode via same semantic tokens. Accessible contrast both themes.

## 6. Typography and spacing

Font: Inter or Manrope. Clear hierarchy; compact readable tables; tabular nums for money; consistent spacing; subtle borders; moderate radius; minimal shadows.

Support information-dense ERP screens. **Comfortable** and **Compact** density modes.

## 7. Application layout (three-part workspace)

**Left sidebar:** logo, company name, workspace switcher, vertical selector, module groups, favourites, recent pages, expandable submodules, settings, collapse + tooltips.

**Top nav:** breadcrumbs, global search, Quick Create, vertical/branch/FY selectors, approvals, notifications, AI, profile.

**Main:** title, description, primary/secondary actions, filters, summary, content, related info, contextual AI.

AI opens as collapsible right panel without leaving the page.

## 8. Command palette

Cmd+K / Ctrl+K — modules, records, actions; permission-aware; recent + favourites.

## 9. Dashboard & My Workspace

Owner/role dashboards with live KPIs, drill-down, empty states (no fake data).

My Workspace: today tasks, approvals, deadlines, drafts, favourites, visits/returns, quick actions, AI.

## 10. Forms, tables, detail pages

Reusable enterprise forms: modal vs drawer/page; sections; sticky footer; Simple/Advanced modes; smart controls (see §13–15 of master prompt).

Premium tables: search, filters, sort, pagination, column controls, saved views, bulk actions, export.

Detail pages: status, Next Action, workflow tracker, tabs (overview/related/finance/docs/notes/comms/approvals/activity).

Microinteractions: subtle transitions, skeletons, toasts, focus states, reduced-motion, keyboard access.

---

# PART B — 20 MODULES

01 Admin · 02 Masters · 03 Documents · 04 CRM · 05 Quotation · 06 Sales Order · 07 Purchase · 08 Inventory · 09 Production · 10 Quality · 11 Dispatch · 12 Machine Register · 13 Rental · 14 Service · 15 Accounts/GST · 16 Costing · 17 AI · 18 Notifications/WhatsApp · 19 Dashboards/Reports · 20 Mobile PWA/Portal  

Optional: HR · e-sign · telemetry.

Full field matrices: `docs/FORM_FIELD_SPECIFICATIONS.md` and master prompt sections 19–34 (forms for every submodule).

---

# PART C — AI (SUMESH AI)

Global assistant (panel/fullscreen), smart form fill (suggestions only), document reader (split-screen), lead intake review queue, quotation assist, voice-to-report, photo comparison, troubleshooting, software guide, owner Q&A, writing assist, form review, predictions when data sufficient.

Restrictions: never approve/reject/PO confirm/release WO/reserve/dispatch/post stock/post accounts/pay/set damage charges/approve QC/delete/change permissions/send external messages/change settings without employees.

ERP must work with AI disabled. See `docs/AI_SECURITY.md`.

---

# PART D — SMART FEATURES (non-AI)

Autofill, Quick Add, calculations, drafts, defaults, unified calendar, approval inbox, Excel import, training (EN/HI/GU), command palette, one-click conversions, guided workflow engine.

---

# PART E — WORKFLOWS

Manufacturing, Rental, Service, Purchase, Inventory, AI assistance — see `docs/BUSINESS_WORKFLOWS.md` and `docs/WORKFLOW_DIAGRAMS.md`.

---

# PART F — DATA, API, SECURITY

Normalized PostgreSQL entities per §62. REST APIs with authz/validation/audit. Deterministic calculation services. PDFs. Integration adapters (never fake success). RBAC + field/branch/vertical permissions. See existing architecture docs.

---

# PART G — PHASES

| Phase | Focus |
|-------|--------|
| 0 | Architecture, design system, diagrams, checklist, clarifications |
| 1 | Foundation + **SUMESH ONE UI/UX** (tokens, shell, shared components) |
| 2 | CRM & sales |
| 3 | Supply & production |
| 4 | Machine, rental, service |
| 5 | Finance |
| 6 | Smart features |
| 7 | AI |
| 8 | Communication & reporting |
| 9 | Mobile & portal |
| 10 | Testing & deployment |

**As-built note:** Backend modules and many screens already exist. Phase 1 UI work = **evolve** current shell/tokens/components to SUMESH ONE identity without discarding working APIs/workflows.

---

# PART H — COMPLETION RULES

Complete only with FE+BE+DB+validation+permissions+calculations+workflows+errors+audit+tests+docs.

Critical tests: master prompt §70 items 1–30.

Documentation set: see §72 including `docs/DESIGN_SYSTEM.md` and `docs/UI_UX_GUIDELINES.md`.

---

# FINAL PRODUCT EXPECTATION

**SUMESH ONE — Intelligent Business Workspace** for Sumesh Petroleum Pvt. Ltd.:

20 modules · 3 verticals · unique premium UI · personalized workspaces · intelligent forms · connected workflows · Machine/Customer/Vendor/Product 360 · SUMESH AI · smart automation · WhatsApp · live dashboards · PWA · offline drafts · QR/barcode · secure centralized DB.

One connected intelligent business workspace — not twenty separate apps. Employees in control of all decisions.
