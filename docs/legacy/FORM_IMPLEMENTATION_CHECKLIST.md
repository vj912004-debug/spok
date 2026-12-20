# Form Implementation Checklist

Statuses: `Not Started` · `In Progress` · `Implemented` · `Tested` · `Verified` · `Blocked`

| Module | Form | DB | API | UI | Workflow | Status | Notes |
|--------|------|----|-----|----|----------|--------|-------|
| Shared | Form design system | n/a | n/a | yes | n/a | Implemented | `components/forms/*` |
| Shared | MasterSelect searchable | n/a | existing lists | yes | n/a | Implemented | `master-select.tsx` |
| Product | Product master (tabs) | migration | DTO+service | full page | soft deactivate | Implemented | `/products/new`, `/products/[id]` |
| Product | Category quick-add | exists | exists | in form | n/a | Implemented | |
| Customer | Customer master | extend | DTO+update | wide modal + 360 | n/a | Implemented | tradeName/PAN/verticals/creditDays |
| Lead | Lead create | extend | DTO+service | wide sections | convert/won/lost API | Implemented | duplicate hint UI |
| Vendor | Vendor master | exists fields | DTO | wide + bank disclosure | n/a | Implemented | bank gated |
| Quotation | Sales quotation | lines GST | create | wide + line table | approve/convert API | Implemented | MasterSelect customer/product |
| Sales Order | SO form | exists | deepen | wide + quote autofill | statuses | Implemented | |
| Settings | Company master | CompanySetting keys | settings API | structured form | n/a | Implemented | `/settings` |
| Equipment | Rental equipment tabs | extend | DTO | tabbed modal | status machine | Implemented | hourly/deposit/maint |
| Rental | Booking form | exists | exists | widen + avail check | overlap block | Implemented | rate autofill |
| Service | Service request | extend | DTO | wide + MasterSelect | AMC/warranty fields | Implemented | |
| BOM | BOM + materials | exists | deepen | widen + cost summary | approve API | Implemented | ops routing deferred |
| Service | Job card tabs | extend | DTO+service | tabbed modal | field UI | Implemented | inspection/labour/materials/sign-off |
| Production | Production order | exists | create DTO | wide + SO link | operator exists | Implemented | material-plan soft check |
| Quality | Inspection params | extend | DTO+JSON | parameter table | disposition | Implemented | quarantine disposition |
| Purchase | PR/PO/GRN | exists | exists | deepen + lines | approve | Implemented | `/purchase` tabs |
| Purchase | RFQ / Vendor quote | models | `/purchase/rfq` | RFQ tab | compare deferred | Implemented | migration `20261212153000` |
| Inventory | Item / transfer | exists | exists | deepen + transfer | barcode deferred | Implemented | category/rack/reorder |
| Finance | Invoice / payment | exists | deepen | MasterSelect + direction | approve | Implemented | receipts vs vendor payments |
| Finance | Expense | exists | exists | category + date | n/a | Implemented | |
| Finance | CoA / Journal | models | `/accounting` | CoA + journals | post | Implemented | sidebar Accounting |
| HR | Employee form | extend | deepen | employment/salary/PAN | leave approve | Implemented | payroll deferred |
| HR | Payroll | deferred | — | — | — | Blocked | deferred by design |
| Logistics | Challan / vehicle | partial | deepen | deepen | trips | Not Started | |
| Projects | Project + milestones | exists | exists | deepen | tasks | Not Started | |
| Admin | Role matrix | exists | PUT perms | editor | n/a | Not Started | |
| Admin | Approval workflow cfg | thin | automation | form | n/a | Not Started | |
| CRM | Enquiry entity | missing | — | — | — | Not Started | use Lead+Activity interim |
| Rental | Dispatch/Return/Deposit | missing/thin | new | new | calendar | Not Started | |
| Docs | Document metadata form | exists | exists | deepen | expiry | Not Started | |
| Reports | Filter form kit | n/a | reports | shared | export | Not Started | |

## Phase progress

- [x] Phase 1 — Audit + form system + shared masters start  
- [x] Phase 2 — CRM Customer + Lead + Quotation + SO  
- [x] Phase 3 — Product + BOM + Production + QC  
- [x] Phase 4 start — Equipment tabs + Booking deepen  
- [x] Phase 5 start — Service request deepen  
- [x] Phase 6 — Purchase / Inventory  
- [x] Phase 7 — Finance (incl. CoA / journals)  
- [x] Phase 8 start — HR employee + job cards (payroll deferred)  
- [ ] Phase 9 — Admin / Reports  
- [ ] Phase 10 — Automation polish + AI form assist on all forms  

## Latest session (2026-12-12)

**Unblocked:** RFQ + Chart of Accounts (LedgerAccount / JournalEntry)  
**Forms completed:** Purchase (PR/PO/RFQ/GRN), Inventory item+transfer, Invoice, Payment/receipt, Expense, Accounting CoA+journals, HR employee deepen, Job-card tabs  
**Migrations:** `20261212153000_rfq_coa_hr_jobcard`  
**Nav:** `/accounting` in sidebar  
**Deferred by design:** Payroll  

Update this file after each form ships.
