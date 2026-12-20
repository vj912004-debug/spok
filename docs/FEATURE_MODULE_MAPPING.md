# Feature → Module Mapping

Total registered entries: **350**

## Status rollup

| Status | Count |
|--------|------:|
| backend_required | 94 |
| existing_verified | 36 |
| frontend_implemented | 140 |
| not_started | 74 |
| simulation_implemented | 6 |

## Architecture decision

- Keep live NestJS API + Prisma/Postgres + Next.js App Router.
- Section 4 of the master brief (frontend-only mocks) is **adapted**: the repo already has a production-oriented backend.
- Prefer extending live endpoints; simulate only predictions/OCR/vision and label them.
- Do not create 350 independent modules; share components and services.

## Module groups (catalog 001–123)

Features map into existing catalog groups A–P (CRM, Manufacturing, Purchase, Stores,
Challan/Logistics, Quality, Service, Rental, Finance, HR, Admin) plus Overview smart surfaces
(`/intelligence`, `/workspace`, `/challans`, `/automations`, `/settings/ai`).

See `docs/MODULE_REGISTRY.md` and `apps/web/src/lib/module-catalog.ts`.
