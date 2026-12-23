# API documentation

Base path: `/api`. Interactive reference: `http://localhost:4000/api/docs` (Swagger).

The requested `/api/v1/...` structure is not used. Existing integrations call the current `/api` routes, so the routes below keep their current paths. Versioning can be introduced later behind a compatibility alias.

Authentication: `Authorization: Bearer <JWT>` from `POST /api/auth/login`. Company context: header `x-company-id`. Portal accounts linked to a customer or vendor can call only authentication endpoints and `/api/portal...`.

Permission column shows the permission declared with `@Secured(...)` when present on the same decorator block. Endpoints marked `@Secured()` without a permission still require a signed-in user and company access, and services may check permissions internally.

Generated from controller source on 22 December 2026.

## Endpoints

| Method | Path | Declared permission | Source |
|---|---|---|---|
| POST | `/api/ai/assist` | signed-in user / service check | `ai/ai.controller.ts` |
| POST | `/api/ai/chat` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/ai/conversations` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/ai/conversations/:id` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/ai/documents` | signed-in user / service check | `ai/ai.controller.ts` |
| POST | `/api/ai/documents` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/ai/forecasts` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/ai/next-actions` | signed-in user / service check | `ai/ai.controller.ts` |
| POST | `/api/ai/search` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/ai/settings` | signed-in user / service check | `ai/ai.controller.ts` |
| POST | `/api/ai/settings` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/ai/status` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/ai/usage` | signed-in user / service check | `ai/ai.controller.ts` |
| GET | `/api/approvals/inbox` | signed-in user / service check | `core/core.controller.ts` |
| POST | `/api/assistant/chat` | signed-in user / service check | `modules/assistant/assistant.controller.ts` |
| GET | `/api/assistant/conversations` | signed-in user / service check | `modules/assistant/assistant.controller.ts` |
| GET | `/api/assistant/conversations/:id` | signed-in user / service check | `modules/assistant/assistant.controller.ts` |
| GET | `/api/assistant/logs` | signed-in user / service check | `modules/assistant/assistant.controller.ts` |
| POST | `/api/assistant/proposals/:id/confirm` | signed-in user / service check | `modules/assistant/assistant.controller.ts` |
| POST | `/api/assistant/proposals/:id/dismiss` | signed-in user / service check | `modules/assistant/assistant.controller.ts` |
| GET | `/api/assistant/status` | signed-in user / service check | `modules/assistant/assistant.controller.ts` |
| GET | `/api/attachments` | signed-in user / service check | `core/attachments.ts` |
| POST | `/api/attachments` | signed-in user / service check | `core/attachments.ts` |
| DELETE | `/api/attachments/:id` | signed-in user / service check | `core/attachments.ts` |
| GET | `/api/attachments/:id/download` | signed-in user / service check | `core/attachments.ts` |
| GET | `/api/audit` | signed-in user / service check | `audit/audit.controller.ts` |
| POST | `/api/auth/forgot-password` | signed-in user / service check | `auth/auth.controller.ts` |
| POST | `/api/auth/login` | signed-in user / service check | `auth/auth.controller.ts` |
| POST | `/api/auth/logout` | signed-in user / service check | `auth/auth.controller.ts` |
| GET | `/api/auth/me` | signed-in user / service check | `auth/auth.controller.ts` |
| POST | `/api/auth/reset-password` | signed-in user / service check | `auth/auth.controller.ts` |
| GET | `/api/billing/:type/:id/einvoice` | signed-in user / service check | `modules/billing/billing.controller.ts` |
| POST | `/api/billing/:type/:id/irn` | signed-in user / service check | `modules/billing/billing.controller.ts` |
| POST | `/api/billing/:type/:id/irn/cancel` | signed-in user / service check | `modules/billing/billing.controller.ts` |
| POST | `/api/billing/invoices/:id/ewb` | signed-in user / service check | `modules/billing/billing.controller.ts` |
| GET | `/api/billing/invoices/:id/notes` | signed-in user / service check | `modules/billing/billing.controller.ts` |
| POST | `/api/bills/payments/:id/allocate` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/bills/purchase-bills/:id/match` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/bills/vendors/:id/open-bills` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/catalog/records` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/context` | signed-in user / service check | `core/core.controller.ts` |
| GET | `/api/costing/machines` | costing:view | `modules/finance/finance.controller.ts` |
| GET | `/api/costing/machines/:id` | machines:view | `modules/finance/finance.controller.ts` |
| POST | `/api/crm/:type/:id/follow-up` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| GET | `/api/crm/follow-ups` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| POST | `/api/crm/leads/:id/customer` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| POST | `/api/crm/leads/:id/stage` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| GET | `/api/crm/leads/board` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| POST | `/api/crm/leads/import` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| POST | `/api/crm/leads/pull-indiamart` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| GET | `/api/crm/leads/template.xlsx` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| GET | `/api/dashboard/alerts` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| POST | `/api/dashboard/digest` | settings:edit | `modules/engage/engage.controller.ts` |
| GET | `/api/dashboard/insights` | settings:edit | `modules/engage/engage.controller.ts` |
| GET | `/api/dashboard/summary` | signed-in user / service check | `core/core.controller.ts` |
| GET | `/api/docs/:type` | signed-in user / service check | `core/docs.controller.ts` |
| POST | `/api/docs/:type` | signed-in user / service check | `core/docs.controller.ts` |
| GET | `/api/docs/:type/:id` | signed-in user / service check | `core/docs.controller.ts` |
| PUT | `/api/docs/:type/:id` | signed-in user / service check | `core/docs.controller.ts` |
| POST | `/api/docs/:type/:id/:action` | signed-in user / service check | `core/docs.controller.ts` |
| POST | `/api/docs/:type/:id/convert` | signed-in user / service check | `core/docs.controller.ts` |
| POST | `/api/docs/:type/:id/duplicate` | signed-in user / service check | `core/docs.controller.ts` |
| GET | `/api/docs/:type/:id/pdf` | signed-in user / service check | `core/docs.controller.ts` |
| POST | `/api/docs/:type/bulk` | signed-in user / service check | `core/docs.controller.ts` |
| GET | `/api/docs/:type/export.xlsx` | signed-in user / service check | `core/docs.controller.ts` |
| GET | `/api/docs/forms/:type` | signed-in user / service check | `core/docs.controller.ts` |
| GET | `/api/documents/:type/:id/chain` | signed-in user / service check | `core/core.controller.ts` |
| GET | `/api/documents/types` | signed-in user / service check | `core/core.controller.ts` |
| GET | `/api/engineering/boms/:productId/explode` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/finance/accounts` | finance:view | `modules/finance/finance.controller.ts` |
| GET | `/api/finance/ageing` | finance:view | `modules/finance/finance.controller.ts` |
| GET | `/api/finance/balance-sheet` | finance:view | `modules/workspace/workspace.controller.ts` |
| GET | `/api/finance/bank-reconciliation` | finance:view | `modules/workspace/workspace.controller.ts` |
| POST | `/api/finance/bank-reconciliation/:id/match` | finance:approve | `modules/workspace/workspace.controller.ts` |
| POST | `/api/finance/bank-reconciliation/:id/unmatch` | finance:approve | `modules/workspace/workspace.controller.ts` |
| POST | `/api/finance/bank-reconciliation/import` | finance:create | `modules/workspace/workspace.controller.ts` |
| GET | `/api/finance/cash-flow` | finance:view | `modules/workspace/workspace.controller.ts` |
| GET | `/api/finance/cost-centres` | finance:view | `modules/finance/finance.controller.ts` |
| GET | `/api/finance/ledger/:code` | finance:view | `modules/finance/finance.controller.ts` |
| GET | `/api/finance/party/:type/:id` | finance:view | `modules/finance/finance.controller.ts` |
| POST | `/api/finance/repost` | finance:approve | `modules/finance/finance.controller.ts` |
| GET | `/api/finance/trial-balance` | finance:view | `modules/finance/finance.controller.ts` |
| GET | `/api/gstin/:gstin` | signed-in user / service check | `masters/masters.controller.ts` |
| GET | `/api/hr/attendance` | hr:view | `modules/finance/finance.controller.ts` |
| POST | `/api/hr/attendance` | hr:create | `modules/finance/finance.controller.ts` |
| GET | `/api/hr/attendance/summary` | hr:view | `modules/finance/finance.controller.ts` |
| GET | `/api/hr/employees` | hr:view | `modules/workspace/workspace.controller.ts` |
| GET | `/api/hr/leaves` | signed-in user / service check | `modules/finance/finance.controller.ts` |
| POST | `/api/hr/leaves` | hr:approve | `modules/finance/finance.controller.ts` |
| POST | `/api/hr/leaves/:id/decide` | hr:approve | `modules/finance/finance.controller.ts` |
| POST | `/api/import/:kind` | signed-in user / service check | `modules/import/import.controller.ts` |
| GET | `/api/import/kinds` | signed-in user / service check | `modules/import/import.controller.ts` |
| POST | `/api/import/legacy` | signed-in user / service check | `modules/import/import.controller.ts` |
| GET | `/api/import/template/:kind` | signed-in user / service check | `modules/import/import.controller.ts` |
| GET | `/api/integrations/status` | settings:view | `modules/workspace/workspace.controller.ts` |
| GET | `/api/knowledge` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/legacy/:table` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/lookup/:kind` | signed-in user / service check | `masters/masters.controller.ts` |
| GET | `/api/lookup/:kind/label/:id` | signed-in user / service check | `masters/masters.controller.ts` |
| POST | `/api/machines/:id/note` | machines:edit | `masters/masters.controller.ts` |
| GET | `/api/machines/:id/record` | machines:edit | `masters/masters.controller.ts` |
| GET | `/api/machines/by-serial/:serial` | signed-in user / service check | `masters/masters.controller.ts` |
| GET | `/api/masters/:entity` | signed-in user / service check | `masters/masters.controller.ts` |
| POST | `/api/masters/:entity` | signed-in user / service check | `masters/masters.controller.ts` |
| GET | `/api/masters/:entity/:id` | signed-in user / service check | `masters/masters.controller.ts` |
| PUT | `/api/masters/:entity/:id` | signed-in user / service check | `masters/masters.controller.ts` |
| POST | `/api/masters/:entity/:id/activate` | signed-in user / service check | `masters/masters.controller.ts` |
| POST | `/api/masters/:entity/:id/deactivate` | signed-in user / service check | `masters/masters.controller.ts` |
| POST | `/api/masters/:entity/check-duplicates` | signed-in user / service check | `masters/masters.controller.ts` |
| GET | `/api/masters/:entity/export.xlsx` | signed-in user / service check | `masters/masters.controller.ts` |
| POST | `/api/masters/:entity/import` | signed-in user / service check | `masters/masters.controller.ts` |
| GET | `/api/masters/:entity/template.xlsx` | signed-in user / service check | `masters/masters.controller.ts` |
| POST | `/api/masters/customers/:id/contacts` | customers:edit | `masters/masters.controller.ts` |
| PUT | `/api/masters/customers/:id/contacts/:contactId` | customers:edit | `masters/masters.controller.ts` |
| POST | `/api/masters/customers/:id/sites` | customers:edit | `masters/masters.controller.ts` |
| PUT | `/api/masters/customers/:id/sites/:siteId` | customers:edit | `masters/masters.controller.ts` |
| GET | `/api/masters/customers/:id/summary` | customers:view | `masters/masters.controller.ts` |
| GET | `/api/masters/meta` | signed-in user / service check | `masters/masters.controller.ts` |
| GET | `/api/mrp/order-boms/:id/shortages` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/mrp/reorder` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| POST | `/api/mrp/reorder/indent` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/notifications` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| POST | `/api/notifications/:id/read` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| POST | `/api/notifications/:id/snooze` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| GET | `/api/notifications/count` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| GET | `/api/notifications/preferences` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| PUT | `/api/notifications/preferences` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| POST | `/api/notifications/read-all` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| GET | `/api/numbering/preview/:type` | signed-in user / service check | `core/core.controller.ts` |
| GET | `/api/portal/documents/:id/pdf` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| POST | `/api/portal/requests` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/portal/summary` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/production/job-cards/:id/progress` | signed-in user / service check | `modules/billing/billing.controller.ts` |
| POST | `/api/production/job-cards/:id/stage` | signed-in user / service check | `modules/billing/billing.controller.ts` |
| GET | `/api/purchase/items/:itemId/vendors` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/purchase/rfqs/:id/comparison` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| PUT | `/api/purchase/rfqs/:id/quotes` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/rental/agreements/:id/summary` | signed-in user / service check | `modules/rental/rental.controller.ts` |
| GET | `/api/rental/availability` | signed-in user / service check | `modules/rental/rental.controller.ts` |
| GET | `/api/rental/billing/due` | signed-in user / service check | `modules/rental/rental.controller.ts` |
| POST | `/api/rental/billing/run` | signed-in user / service check | `modules/rental/rental.controller.ts` |
| POST | `/api/sales/:type/:id/lost` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| GET | `/api/sales/customers/:id/credit` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| GET | `/api/sales/customers/:id/open-invoices` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| GET | `/api/sales/docs/:id/allocations` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| POST | `/api/sales/receipts/:id/allocate` | signed-in user / service check | `modules/sales/sales.controller.ts` |
| GET | `/api/search` | signed-in user / service check | `core/core.controller.ts` |
| GET | `/api/send/:type/:id` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| POST | `/api/send/:type/:id` | signed-in user / service check | `modules/engage/engage.controller.ts` |
| GET | `/api/service/amc/:id/plan` | signed-in user / service check | `modules/service/service.controller.ts` |
| GET | `/api/service/amc/due` | signed-in user / service check | `modules/service/service.controller.ts` |
| GET | `/api/service/coverage/:machineId` | signed-in user / service check | `modules/service/service.controller.ts` |
| GET | `/api/service/my-jobs` | signed-in user / service check | `modules/service/service.controller.ts` |
| POST | `/api/service/tickets/:id/assign` | signed-in user / service check | `modules/service/service.controller.ts` |
| POST | `/api/service/tickets/:id/visit` | signed-in user / service check | `modules/service/service.controller.ts` |
| GET | `/api/settings/companies` | settings:view | `settings/settings.controller.ts` |
| POST | `/api/settings/companies` | settings:edit | `settings/settings.controller.ts` |
| PUT | `/api/settings/companies/:id` | settings:edit | `settings/settings.controller.ts` |
| POST | `/api/settings/companies/:id/fy` | settings:edit | `settings/settings.controller.ts` |
| POST | `/api/settings/fy/:fyId` | settings:approve | `settings/settings.controller.ts` |
| GET | `/api/settings/rules` | settings:edit | `settings/settings.controller.ts` |
| PUT | `/api/settings/rules/:key` | settings:edit | `settings/settings.controller.ts` |
| GET | `/api/settings/series` | settings:view | `settings/settings.controller.ts` |
| PUT | `/api/settings/series/:id` | settings:edit | `settings/settings.controller.ts` |
| GET | `/api/settings/terms` | signed-in user / service check | `settings/settings.controller.ts` |
| POST | `/api/settings/terms` | settings:edit | `settings/settings.controller.ts` |
| PUT | `/api/settings/terms/:id` | settings:edit | `settings/settings.controller.ts` |
| GET | `/api/settings/users` | users:view | `settings/settings.controller.ts` |
| PUT | `/api/settings/users/:id/companies` | users:edit | `settings/settings.controller.ts` |
| GET | `/api/statutory/gstr1` | statutory:view | `modules/finance/finance.controller.ts` |
| GET | `/api/statutory/gstr1.json` | statutory:export | `modules/finance/finance.controller.ts` |
| GET | `/api/statutory/gstr3b` | statutory:view | `modules/finance/finance.controller.ts` |
| GET | `/api/statutory/tds` | statutory:view | `modules/finance/finance.controller.ts` |
| GET | `/api/stores/job-work/itc04` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/stores/stock` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| GET | `/api/stores/stock/ledger` | signed-in user / service check | `modules/purchase/purchase.controller.ts` |
| POST | `/api/sync/drafts` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/sync/status` | settings:view | `modules/workspace/workspace.controller.ts` |
| GET | `/api/tasks` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| POST | `/api/tasks` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| PATCH | `/api/tasks/:id` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/tasks/assignees` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/workspace/charge-templates` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| DELETE | `/api/workspace/drafts` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/workspace/drafts` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| POST | `/api/workspace/drafts` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |
| GET | `/api/workspace/party/customer/:id` | finance:view | `modules/workspace/workspace.controller.ts` |
| POST | `/api/workspace/party/customer/:id/copy-quotation` | signed-in user / service check | `modules/workspace/workspace.controller.ts` |

Total routes found: 188.

## Document engine actions

Generic document routes under `/api/docs/:type` support list, create, read, update of editable drafts, and status actions such as submit, approve, reject, cancel, revise, close, reopen, duplicate and convert. Finalized documents are changed through these actions and reversals rather than unrestricted edits.

PDF: `GET /api/docs/:type/:id/pdf`.

Document types added during the transformation use the same routes:

| Type | Document | Route |
|---|---|---|
| TND | Tender | `/api/docs/TND` |
| STC | Physical stock count | `/api/docs/STC` |
| STA | Stock adjustment | `/api/docs/STA` |
| SCP | Scrap note | `/api/docs/SCP` |
| NCR | Non-conformance | `/api/docs/NCR` |
| CAL | Calibration | `/api/docs/CAL` |
| POD | Proof of delivery | `/api/docs/POD` |
| PDI | Pre-dispatch inspection | `/api/docs/PDI` |
| RUS | Rental usage | `/api/docs/RUS` |
| MNT | Equipment maintenance | `/api/docs/MNT` |

## Transformation endpoints added on branch `transformation/erp-360`

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/tasks` | Task list for the signed-in user, or all employees for managers |
| POST | `/api/tasks` | Create a task; assigning to another employee requires a manager |
| PATCH | `/api/tasks/:id` | Update task status and completion note |
| GET/POST/DELETE | `/api/workspace/drafts` | Saved server drafts |
| POST | `/api/sync/drafts` | Upload an offline draft with a unique operation ID |
| GET | `/api/sync/status` | Synchronisation log |
| GET | `/api/integrations/status` | Configuration status without credential values |
| GET | `/api/knowledge` | Help articles and knowledge documents allowed for the role |
| GET | `/api/catalog/records` | Earlier module catalogue records |
| GET | `/api/legacy/:table` | Read-only earlier records |
| GET | `/api/workspace/charge-templates` | Active price lists usable as charge templates |
| GET | `/api/workspace/party/customer/:id` | Customer details and previous documents for autofill |
| POST | `/api/workspace/party/customer/:id/copy-quotation` | Copy lines from an earlier quotation of that customer |
| GET | `/api/finance/balance-sheet` | Balance sheet from ledger balances, with account mapping warnings |
| GET | `/api/finance/cash-flow` | Cash and bank movement by source document |
| GET/POST | `/api/finance/bank-reconciliation...` | Import, suggest, confirm and undo bank matches |
| GET | `/api/hr/employees` | Employee directory without salary or bank details |
| GET | `/api/portal/summary` | Documents belonging to the linked customer or vendor |
| GET | `/api/portal/documents/:id/pdf` | PDF of a document belonging to the linked party |
| POST | `/api/portal/requests` | Customer service, quotation or rental request; vendor update for review |
