# Phase 2 progress (implementation batch)

**Date:** 2026-12-12  
**Trigger:** User “start and finish all work” — decisions per `docs/assumptions.md`

## Shipped

| Area | Deliverable |
|------|-------------|
| P1-03 | `allocateDocumentNo` wired across quotes, purchase, leads, products, production, BOM, inventory, finance, rentals, services, activities, accounting |
| P2-19 | `PUT /roles/:id/permissions`, `GET /audit`, login creates `Session`, `POST /auth/logout` |
| P2-02 | `POST /quotations/:id/revise`, `GET /quotations/assist/from-bom/:productId` |
| P2-01 | Lead duplicate 409, SLA due +24h, structuredRequirements field |
| D5 | `POST /webhooks/leads/indiamart\|website` (requires `WEBHOOK_SECRET`) |
| P2-10 | Customer sites CRUD under `/customers/:id/sites` |
| P2-04/06 | `POST /inventory/material-issues`, `POST /inventory/finished-goods`, `POST /production/orders/:id/mrp-shortages?createPr=true` |
| P2-05 | GRN auto-creates INCOMING QC PENDING inspection |
| P2-07 | Calibration CRUD + FINAL certificate PDF |
| P2-03 | SO milestones, drawing approvals, confirm gate, `PARTIALLY_DISPATCHED` |
| P2-12 | Receivables ageing + credit notes |
| P2-13 | `GET /reports/profitability` |
| P2-16 | Offline draft queue on field engineer page |
| P3-03 | `/portal` API + web portal page (customerId-linked users) |
| P3-11 | `GET /settings/integrations-health` |

## Schema

Applied via `prisma db push` (+ migration folder stub `20261212180000_phase2_hardening`).

## Verify

```bash
npm run db:generate
# schema already pushed; re-seed optional for new NumberSeries rows:
npm run db:seed
cd apps/api && npm test && npx tsc --noEmit -p tsconfig.build.json
npm run dev:api && npm run dev:web
```

## Still deferred (credentials / XL scope)

- Live GSP e-invoice / e-way  
- Two-way WhatsApp inbox  
- Photo compare / RAG predictions  
- Full GSTR packs / bank recon / period lock  
- Payroll / telemetry / e-sign  
