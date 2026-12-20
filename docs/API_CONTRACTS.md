# Smart / conversion API contracts (existing Nest)

Base: `/api` · Auth: Bearer JWT

## Search & workspace

- `GET /search?q=` → `{ items: Hit[], recent: string[] }` (includes module shortcuts: intelligence, challans, AI settings, …)
- `GET|POST /workspace`, drafts, favourites, tasks

## Approvals & automation

- `GET /approvals/inbox`
- `GET|POST /automation/rules`, `PATCH …/enabled`, `POST …/run`, `POST /automation/run-due`

## AI

- `POST /ai/assist` — typed assist payloads
- `POST /ai/chat` — tools + optional LLM (blocked if org AI disabled or autonomy level 5)
- `POST /ai/search` — NL search
- `GET|POST /ai/settings` — org enable, extraction, budget, **autonomyLevel 1–4** (5 blocked)
- `GET /ai/usage`

## Named conversions

- `POST /leads/:id/convert` body `{ markWon?: boolean }`
- `POST /quotations/:id/send|approve|reject|convert|revise`

## One-click next-document (generic creates used by list UIs)

| Flow | Method | Notes |
|------|--------|-------|
| SO → MO | `POST /production/orders` | `salesOrderId` + `productId` + `quantity` |
| SO → Invoice | `POST /finance/invoices` | `salesOrderId` (customer/lines copied) |
| SO / rental → Challan | `POST /dispatch/challans` | packingListJson custody fields |
| PR → PO | `POST /purchase/orders` | `prId` requires APPROVED PR + vendor + lines |
| PO approve | `POST /purchase/orders/:id/approve` | DRAFT → SENT |
| PO → GRN | `POST /purchase/grn` | `poId`; optional `warehouseId` |
| Ticket → Job card | `POST /services/job-cards` | `serviceRequestId` |
| Rental → Bill | `POST /rentals/:id/bill` | finance:create |

## Dispatch / custody

- `GET /dispatch/challans`
- `GET /dispatch/pending-sales-orders`
- `GET /dispatch/rental-custody`
- `PATCH /dispatch/challans/:id/custody` — returnable OUT/RETURNED/OVERDUE

## Dashboards

- `GET /dashboard/overview|manufacturing|rental|services`

Frontend pages must call these contracts; do not invent parallel mock money endpoints. AI never invents GST, stock, or money and never bypasses approvals.
