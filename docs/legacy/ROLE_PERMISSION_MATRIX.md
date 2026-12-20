# Role and Permission Matrix

**Updated:** 2026-12-12  
**Model:** `Permission` codes as `{module}:{action}`  
**Actions (as-built):** VIEW · CREATE · EDIT · DELETE · APPROVE · EXPORT · PRINT  

**Target actions (spec):** also Submit, Reject, Cancel, Delete draft, View costing, View profitability, View financial, Manage settings — map gradually onto existing enum or extend carefully via migration.

---

## Roles (seeded — 17)

| Role | Typical scope |
|------|----------------|
| Super Admin | Full bypass |
| Director | Company-wide view + approve financial |
| Admin | Users, settings, masters |
| Sales Manager | CRM/quotes/SO approve |
| Sales Executive | CRM/quotes/SO create-edit own |
| Purchase Manager | PR/PO approve |
| Purchase Executive | PR/RFQ/PO create |
| Production Manager | Plans/WO release |
| Production Supervisor | Job cards / stages |
| Store Manager | Inventory issue/GRN |
| Quality Control | Inspections approve |
| Rental Manager | Fleet/bookings/settlements |
| Service Manager | Tickets/AMC |
| Service Engineer | Assigned jobs / field |
| Accounts Manager | Invoices/payments/journals |
| HR Manager | Employees/leave (optional) |
| Employee | Limited workspace |

---

## Module permission baseline

Legend: **F** full (V/C/E/D/A/X/P as relevant) · **O** operate (V/C/E) · **V** view · **A** approve · **—** none · **$** costing/financial sensitive (restrict)

| Module | Super/Dir | Admin | Sales | Purchase | Production | Store | QC | Rental | Service | Accounts |
|--------|-----------|-------|-------|----------|------------|-------|----|--------|---------|----------|
| 01 Admin/Settings | F | F | — | — | — | — | — | — | — | V |
| 02 Masters | F | F | O* | O* | V | V | V | V | V | V |
| 03 Documents | F | F | O | O | O | O | O | O | O | O |
| 04 CRM | F | V | F | — | — | — | — | V | V | V |
| 05 Quotation | F | V | F+A | — | V$ | — | — | O | O | V$ |
| 06 Sales Order | F | V | F+A | V | V | V | — | — | — | V |
| 07 Purchase | F | V | — | F | V | V | — | — | — | V |
| 08 Inventory | F | V | — | V | V | F | V | V | V | V$ |
| 09 Production | F | V | V | V | F | V | V | — | — | V$ |
| 10 Quality | F | V | — | V | V | V | F | — | — | — |
| 11 Dispatch | F | V | V | — | V | V | — | O | V | V |
| 12 Machine | F | V | V | — | V | V | V | F | F | V$ |
| 13 Rental | F | V | O | — | — | V | — | F | V | V |
| 14 Service | F | V | O | — | — | V | — | V | F | V |
| 15 Accounts | F | V | V | V | — | — | — | V | V | F |
| 16 Costing | F/$ | — | —/$ | —/$ | V/$ | — | — | V/$ | V/$ | F |
| 17 AI | F | F | O | O | O | O | O | O | O | O |
| 18 Notifications | F | F | O | O | O | O | O | O | O | O |
| 19 Reports | F | V | V | V | V | V | V | V | V | F |
| 20 Portal admin | F | F | — | — | — | — | — | — | — | — |

\*Sales can Quick-Add customers; Purchase can Quick-Add vendors — still permission-gated.

---

## Sensitive-field rules

| Field class | Who may view | Enforcement |
|-------------|--------------|-------------|
| Standard/purchase cost, BOM cost, margin | Accounts, Director, Super Admin, Production Manager (limited) | API field mask (`P1-13` pattern) |
| Vendor negotiated rates | Purchase + Accounts | API |
| Payroll (optional HR) | HR + Director | Separate module perms |
| AI provider keys | Super Admin only | Server env / settings encrypted |

---

## Record-level (target)

| Scope | Meaning |
|-------|---------|
| Own | Created by / assigned to user |
| Team | Same department / manager tree |
| Branch | Selected branch |
| Vertical | Manufacturing / Rental / Service / Common |
| All | Company-wide |

**As-built:** mostly module-level; assignee filters ad hoc. Record-scope engine = future hardening.

---

## Approval authority (examples — confirm with company)

| Rule | Typical approver |
|------|------------------|
| Quotation discount above X% | Sales Manager / Director |
| PO above ₹Y | Purchase Manager / Director |
| Credit limit override | Accounts / Director |
| Stock adjustment | Store Manager + Accounts |
| Rental deposit waiver | Rental Manager + Accounts |
| QC final certificate | QC |
| Disputed rental settlement | Rental + Accounts |

No self-approval when rule requires a different role/user.
