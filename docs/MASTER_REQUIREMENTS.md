# Master Requirements — Smart / AI / Automation (350 entries)

## Product catalogue (A–V)

The full business wish-list (sections **A–V**: global smart, documents, CRM, engineering, manufacturing, purchase, inventory, challans, quality, service, rental, assets, finance, HR, portals, AI document IQ, engines, automation studio, one-click workflows, workspaces, mobile, AI governance) is **adopted** as the product target.

Human-readable map: `FEATURE_CATALOG_A_TO_V.md`. Machine IDs remain the 350 registry rows below.

## Architecture decision (Phase 0)

The repository is **not** an empty frontend. It is a working monorepo:

- `apps/web` — Next.js App Router
- `apps/api` — NestJS REST API
- `packages/database` — Prisma + PostgreSQL

The master brief §4 (“frontend only / IndexedDB mocks”) is **adapted**:

1. Preserve and extend the live Nest stack.
2. Do not create a second mock ERP.
3. Simulate only what lacks durable ML/OCR/integrations; label simulations.
4. Map all 350 IDs into registries without creating 350 modules.

## Registries

| Registry | IDs | File |
|----------|-----|------|
| Smart | S001–S075 | `SMART_FEATURE_REGISTRY.md` |
| Automation | AU001–AU075 | `AUTOMATION_FEATURE_REGISTRY.md` |
| AI | AI001–AI100 | `AI_FEATURE_REGISTRY.md` |
| Engines | EN001–EN025 | `INTELLIGENCE_ENGINE_REGISTRY.md` |
| Workspaces | WS001–WS025 | `WORKSPACE_REGISTRY.md` |
| Workflows | WF001–WF030 | `WORKFLOW_REGISTRY.md` |
| Security | SEC001–SEC020 | `SECURITY_FEATURE_REGISTRY.md` |

Rollup: `FEATURE_MODULE_MAPPING.md`. Tracker: `IMPLEMENTATION_STATUS.md`.

## Non-negotiables

- AI never invents GST, stock, or money.
- AI never bypasses approvals or writes DB outside Nest services.
- Employees use forms/tables/dashboards; AI is background/contextual.
- 123 ERP modules remain; smart features integrate into them.

## Regen registries

```bash
python3 scripts/generate-feature-registries.py
```
