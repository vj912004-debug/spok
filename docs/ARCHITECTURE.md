# Architecture

## Applications

```text
Browser
  └── apps/web (Next.js App Router, React, TypeScript, Tailwind CSS)
        └── /api/* forwarded to
              apps/api (NestJS, prefix /api)
                ├── packages/domain (business rules, decimal arithmetic)
                └── packages/database (Prisma client)
                      └── PostgreSQL sumesh_erp
```

## Backend organisation

| Area | Location |
|---|---|
| Authentication | `apps/api/src/auth` |
| Permission and company guards | `apps/api/src/common/guards`, `apps/api/src/core/company-context.ts` |
| Document engine | `apps/api/src/core/doc-engine.service.ts`, `apps/api/src/core/docs.controller.ts` |
| Masters and machines | `apps/api/src/masters` |
| Sales and CRM | `apps/api/src/modules/sales` |
| Purchase, MRP, stores | `apps/api/src/modules/purchase` |
| Production, quality, billing, e-invoice | `apps/api/src/modules/billing` |
| Rental | `apps/api/src/modules/rental` |
| Service and AMC | `apps/api/src/modules/service` |
| Ledger, finance, statutory, HR | `apps/api/src/modules/finance` |
| Notifications and messaging | `apps/api/src/modules/engage` |
| Import | `apps/api/src/modules/import` |
| AI assistant | `apps/api/src/modules/assistant`, `apps/api/src/ai` |
| Tasks, drafts, sync, portals, reconciliation, statements, knowledge | `apps/api/src/modules/workspace` |
| Audit | `apps/api/src/audit` |

Business modules attach rules to document types through engine hooks for submission, approval and cancellation. Stock and ledger postings run inside database transactions.

## Frontend organisation

- Generic document list, create and detail pages: `apps/web/src/app/(app)/[...slug]/page.tsx`.
- Shared document form: `apps/web/src/components/erp/doc-form.tsx`.
- Layout and navigation: `apps/web/src/components/layout/app-shell.tsx`, `apps/web/src/lib/menu.ts`.
- Form definitions: `packages/domain/src/doc-forms.ts` and `packages/domain/src/master-forms.ts`.
- Offline queue: `apps/web/src/lib/offline-queue.ts`.
- Portal: `apps/web/src/app/portal/page.tsx`.

## API paths

Routes use `/api/...`. The requested `/api/v1/...` prefix is not introduced, to keep existing clients working. See `docs/API_DOCUMENTATION.md`.

## Background jobs

Rent billing, AMC reminders and the daily digest run inside the API process and can be disabled with environment variables.

## Design

The interface uses a navy sidebar, neutral surfaces and teal accents, with light and dark modes. Icons use Lucide. Global `svg { height: auto }` is avoided.
