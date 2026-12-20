# Project audit — 350-feature master brief (Phase 0)

**Date:** 2026-12-13  
**Repo:** Sumesh Petroleum ERP monorepo (`sumesh3`)

## 1. Stack (existing — do not replace)

| Layer | Technology | Path |
|-------|------------|------|
| Web | Next.js App Router | `apps/web` |
| API | NestJS REST (`/api`) | `apps/api` |
| Data | Prisma + PostgreSQL | `packages/database` |
| Package manager | npm workspaces | root `package.json` |
| Login (dev) | `admin@sumeshpetroleum.com` / `Admin@123` | AGENTS.md |

## 2. Architecture decision vs brief §3–§4

The brief asks for **frontend-only + IndexedDB/mock ERP**. This repository **already has** a production-oriented Nest + Prisma backend and 123 live modules.

**Decision (binding):** Adapt the brief — extend the live stack. Do **not** build a parallel mock ERP. Simulate only ML/OCR/vision/external messaging and label simulations. Documented in `MASTER_REQUIREMENTS.md` and `.cursor/rules/project-architecture.mdc`.

## 3. What already works (do not rebuild)

- Module catalog 001–123 + RBAC permissions
- ⌘K command palette, quick-create, theme (S015)
- Form drafts (quotations/new, sales-orders/new) via `/workspace/drafts`
- Shared `DataTable`, `MasterSelect`, workflow steppers
- All **WF001–WF030** one-click / Nest convert endpoints
- Challans + gate + custody; rental reserve/pre-dispatch/bill/settle
- Executive / priorities / risk-radar / exceptions / intelligence / automations (React Flow)
- AI assist + settings autonomy gate (SEC*); AI never invents money/stock
- Smoke: `scripts/smoke-erp.py`

## 4. Gaps vs 350 registry (honest)

| Bucket | Approx | Notes |
|--------|-------:|-------|
| existing_verified / frontend_implemented | ~134 | Live Nest + UI |
| simulation_implemented | ~7 | Doc IQ / assist fixtures |
| backend_required | ~94 | Durable ML, OCR, IoT, workers |
| not_started / in_progress | ~115 | Shared UX depth, AU rules, engines |

Priority gaps for next batches (shared foundation, not 350 modules):

1. Reusable smart table depth (export, saved views, bulk) — S010–S014, S022–S023
2. Drafts on more create forms — S017
3. Rule-based duplicate detection (GSTIN/serial) — S025
4. Central business-event bus + AU execution logs — Part B
5. Document IQ review UI with fixtures — AI012–AI015
6. Gantt / process mining / simulation lab — EN*, WS009–WS010

## 5. Broken / risk items observed

- Global `svg { height: auto }` forbidden (Lucide)
- Many list pages still use bespoke tables instead of `DataTable`
- No dedicated `JobWork` / `MaterialRequisition` Prisma models (WF015/012 use challan/MO issue adapters)
- Brief’s Django wording is obsolete for this repo

## 6. Phase 0 deliverables

| Deliverable | Location |
|-------------|----------|
| Registries (350) | `docs/*_REGISTRY.md` |
| Mapping | `docs/FEATURE_MODULE_MAPPING.md` |
| Specs (generated) | `docs/FEATURE_IMPLEMENTATION_SPECIFICATIONS.md` |
| Traceability | `docs/REQUIREMENTS_TRACEABILITY.md` |
| Status tracker | `docs/IMPLEMENTATION_STATUS.md` |
| This audit | `docs/PROJECT_AUDIT.md` |

Regen: `python3 scripts/generate-feature-registries.py`

## 7. First safe implementation batch (after audit)

Shared foundation only:

- GSTIN duplicate warning + API reject (S025)
- DataTable CSV export (S023)
- Draft autosave on purchase create (S017)
- Docs/rules sync for this brief pass
