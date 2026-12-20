# Phase 1 progress (implemented)

**Date:** 2026-03-12  
**Assumptions:** `docs/assumptions.md` (D1=A, D2=series prefixes, D3=e-invoice stubs, D4=Tally out, D5=webhook stubs later, D6=PWA foundation)

## Shipped in this batch

| ID | Item | Status |
|----|------|--------|
| P1-01 | Machine register (extend `RentalEquipment` + `/machines`, timeline `MachineEvent`) | Done |
| P1-02 | QC FINAL PASS requires serial → creates/updates Machine | Done |
| P1-03 | `NumberSeries` allocator (`allocateDocumentNo`) + seed all doc types | Done (wired on SO, QC, tickets, AMC, equipment, challan; other modules still on `generateCode` — migrate remaining next) |
| P1-04 | Approval rules + decisions + no self-approval | Done |
| P1-05 | Credit-limit check on SO create/confirm + invoice issue | Done |
| P1-06 | Rental handover OUT/IN | Done |
| P1-07 | Rental site logs | Done |
| P1-08 | Rental settlement + refund calc + return→reconditioning | Done |
| P1-09 | Service entitlement by serial/machine + SLA + repeat fault | Done |
| P1-10 | AMC machine links, auto visit tasks, 60/30 renewal alerts endpoint | Done |
| P1-11 | Dispatch challan + packing JSON + SO DISPATCHED | Done |
| P1-12 | E-invoice / e-way **stub** fields + stub IRN endpoint | Done (no live GSP) |
| P1-13 | Cost field mask on products API | Done |
| P1-14 | Login lockout (5 fails) + 2FA gate when enabled | Done (TOTP stub; demo `000000` non-prod) |
| P1-15 | Tests for GST, field mask, FY label | Done (7 tests) |
| P2-10 | CustomerSite model | Schema done |
| M20 | PWA manifest + service worker | Done |

## Migration

`packages/database/prisma/migrations/20260312100000_phase1_machine_controls`

## How to verify

```bash
npm run db:migrate   # or migrate:deploy
npm run db:seed
npm run dev:api
npm run dev:web
cd apps/api && npm test
```

Key APIs:

- `GET /api/machines`, `GET /api/machines/by-serial/:serial`
- QC create/update with `serialNumber` when FINAL+PASSED
- `POST /api/rentals/:id/handovers|site-logs|settlement`
- `POST /api/services/requests` (auto entitlement)
- `POST /api/services/amc` with `equipmentIds[]`
- `POST /api/services/amc/process-renewal-alerts`
- `POST /api/dispatch/challans`, `POST /api/dispatch/invoices/:id/einvoice-stub`
- `GET /api/approvals/rules`, `POST /api/approvals/decisions/:id/decide`

## Still open (not claimed complete)

- ~~Wire `allocateDocumentNo` into all remaining create paths~~ → done in Phase 2  
- Live GSP e-invoice / e-way (blocked on credentials)  
- ~~Full offline sync queue UI for field PWA~~ → drafts + sync on field page (Phase 2)  
- ~~Lead channel webhooks~~ → stubs (Phase 2); WhatsApp dispatcher still open  
- ~~Customer portal~~ → minimal portal (Phase 2)  
- ~~Quotation versions~~ → revise endpoint (Phase 2)  
- Photo compare / RAG still open  
- ~~Roles matrix write + audit list~~ → Phase 2  
- End-to-end demo script for W0–W5 still recommended  

See `docs/PHASE2_PROGRESS.md`.
