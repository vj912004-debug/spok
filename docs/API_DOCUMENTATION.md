# API Architecture and Documentation

**Base URL:** `http://localhost:4000/api`  
**Interactive docs:** `GET /api/docs` (Swagger)  
**Auth:** `Authorization: Bearer <JWT>`  
**Updated:** 2026-12-12  

---

## Cross-cutting rules

Every endpoint must enforce:

1. Authentication (except login/reset)  
2. Authorization (`module:action` permissions)  
3. Input validation (DTO / class-validator)  
4. Business rules (credit limit, stock, overlap, approvals)  
5. Database transactions for postings  
6. Audit logging on mutations  
7. Structured error responses  
8. Idempotency where repeats are likely (webhooks, payments)

Do **not** expose unrestricted generic “set status” APIs that bypass workflow.

---

## Module → controller map (as-built)

| Domain | Prefix examples |
|--------|-----------------|
| Auth | `/auth` |
| Users / Roles | `/users`, `/roles` |
| Customers / Leads / Activities | `/customers`, `/leads`, `/activities` |
| Quotations / Sales orders | `/quotations`, `/sales-orders` |
| Products / BOMs | `/products`, `/boms` |
| Purchase | `/purchase` |
| Inventory | `/inventory` |
| Production / Quality | `/production`, `/quality` |
| Machines / Equipment | `/machines`, `/equipment` |
| Rentals / Billing | `/rentals`, `/rental-billing` |
| Services / AMC | `/services` |
| Dispatch | `/dispatch` |
| Finance / Accounting | `/finance/*`, `/accounting` |
| Documents / Templates | `/documents`, `/templates` |
| Notifications / Approvals / Automation | `/notifications`, `/approvals`, `/automation` |
| Dashboard / Reports / Search | `/dashboard`, `/reports`, `/search` |
| AI | `/ai` |
| Settings / Workspace / Help / Barcode | `/settings`, `/workspace`, `/help`, `/barcode` |
| HR / Logistics / Projects | `/hr`, `/logistics`, `/projects` |

---

## Standard resource operations

For applicable resources:

- `GET /` — list (search, filters, sort, pagination)  
- `GET /:id` — detail (+ related where useful)  
- `POST /` — create (draft or submit)  
- `PATCH /:id` — update (authorized states only)  
- `DELETE /:id` — authorized draft delete / soft deactivate  

Plus:

- Export endpoints  
- `POST /:id/approve` | `reject` | `submit`  
- PDF: e.g. `GET /quotations/:id/pdf`, `GET /finance/invoices/:id/pdf`  
- Conversion: e.g. lead convert, quotation → SO  

---

## Explicit transactional endpoints (required)

| Action | Intent |
|--------|--------|
| Quotation conversion | Create SO/booking/service draft with source refs |
| SO confirmation | Credit check + status |
| Work order release | Stage generation / material plan |
| Material issue | Stock OUT against WO/ticket |
| Production completion | Qty + costing hooks |
| Quality approval | Pass/fail + quarantine/serial/machine |
| Machine registration | Unique serial identity |
| Rental availability / booking confirm | Overlap prevention |
| Rental extension / return | Conflict recheck + settlement |
| Service assignment / completion | Entitlement + history |
| PO approval | Threshold rules |
| Invoice posting | Balanced journals |
| Payment allocation | Partial/multi-invoice |
| Stock adjustment | Approval-gated |

---

## AI endpoints

| Method | Path | Notes |
|--------|------|-------|
| GET | `/ai/status` | Enabled flag, limits |
| POST | `/ai/chat` | Context-aware; tools only when LLM off |
| POST | `/ai/search` | Permission-aware NL search |
| POST | `/ai/assist` | Form/draft assists — never auto-submit |
| POST | `/ai/documents` | Extraction suggestions |

AI never: approve, pay, post stock, send external messages, change permissions.

---

## Integration endpoints (planned / stub)

- Webhooks for IndiaMART / website / WhatsApp (verify signature, dedupe)  
- E-invoice / e-way: stub only until GSP credentials — never fake success  

---

## Error shape (convention)

```json
{
  "statusCode": 400,
  "message": "Credit limit exceeded",
  "error": "Bad Request"
}
```

Business conflicts (overlap, negative stock) → `409` or clear `400` with actionable message.
