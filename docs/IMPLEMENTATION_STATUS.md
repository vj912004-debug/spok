# Implementation status — 350-feature smart program

Updated: 2026-12-15 (proforma and billing controls)

## Phase 1 — sidebar

The daily sidebar is a view of 9 groups and 43 modules over existing routes. The 001–123 catalog is unchanged and still opens from Administration → Module directory.

## Proforma and billing controls

Proforma invoices are their own documents (`/proforma`). Estimated GST is stored. Issuing a proforma or recording an advance receipt does not post sales revenue. Advance can be applied to a tax-invoice draft only up to cash already received and still unallocated. Taxable sales, rental, and service invoices cannot exceed the sales order taxable value. Credit notes split GST from the source rate and cannot exceed outstanding. Debit notes are separate issued invoices and do not change the source invoice balance. Approving a supplier bill posts a payable journal only when the chart already has a purchase expense account and an accounts-payable account (and an input-GST account when the bill has tax). Otherwise the approval is saved and the journal is skipped. Sales activity and purchase register reports read existing records.

Still not live: e-invoice, e-way, WhatsApp Business send, IndiaMART, durable OCR, Tally sync, predictive models, and Level-5 autonomy. The 350 feature IDs are not all implemented.

Updated: 2026-12-13 (demo-ready polish pass)

## Ready-today meaning

ERP is **demo / ops ready** on live Nest + Next + Prisma for core manufacturing / service / rental flows.  
Full A–V catalogue remains the target (`FEATURE_CATALOG_A_TO_V.md`). ~**182/350** IDs live or in product; OCR / IndiaMART / WhatsApp Business / predictive AI / Level-5 autonomy stay roadmap.

## Logins (dev)

| User | Password | Role |
|------|----------|------|
| `admin@sumeshpetroleum.com` | `Admin@123` | Super admin |
| `rahul.sharma@sumeshpetroleum.com` | `Sales@123` | Sales |
| `portal@gptl.example.com` | `Portal@123` | Customer portal (after seed) |

## Start

```bash
npm run dev
# or separately: npm run db:up && npm run dev:api && npm run dev:web
python3 scripts/smoke-erp.py http://127.0.0.1:4000/api
```

## This polish pass

- 360° pages: quotations, leads, invoices, purchase orders  
- Reports DataTable + profitability  
- Portal admin preview + seeded portal user  
- AI settings governance cards  
- Sidebar: pipeline, reports, portal  
- Automation run-due: quotation expiry + challan returns  

## Honest backlog

Real OCR, IndiaMART capture, WhatsApp Business API send, full Gantt DnD, IoT digital twin streams, Level-5 autonomy.
