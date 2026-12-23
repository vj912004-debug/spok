# Form implementation tracker

Form-by-form status for the requested data-entry forms, checked against the source on 22 December 2026. A screen being present does not mean every requested field or smart feature exists.

## Shared document-form behaviour

- Document number is assigned on save from the company and financial-year series.
- Company and financial year come from the top bar.
- Document date defaults to today.
- Customer and vendor selection uses a searchable lookup.
- Line grid supports item lookup, quantity, unit, rate, discount and tax rate.
- Totals and GST are calculated by the backend when saved. The form shows a live estimate.
- Actions depend on status and permission: save, submit, approve, reject, revise, cancel, close, duplicate, convert, print and send.
- Attachments, document chain and approval history appear on saved documents.
- New forms keep an unsaved copy on the device and offer to restore it after reload.
- Leaving a form with unsaved changes asks for confirmation.
- Selecting a customer on a customer document shows code, GSTIN, contact, payment terms, sites, addresses, recent quotations and sales orders.
- On new documents with a payment-terms field, the selected customer’s payment terms fill the field while it is empty or still holds the previously filled value.
- New manufacturing, service and rental quotations can add lines from an active price list and copy lines from an earlier quotation of the selected customer. An expired source quotation produces a warning.
- Keyboard shortcuts: F2 save, F3 new, F9 convert, Ctrl+P print, Ctrl+K search.

## Document forms in the application

| Code | Form | Route | Party | Item lines | Header fields | Required header fields |
|---|---|---|---|---|---|---|
| LEAD | Lead | `/crm/leads` | customer | no | Source, Contact person, Phone, E-mail, Company (if not a customer yet), City, GSTIN, Requirement, Expected value, Assigned to, Next follow-up, Portal enquiry ID, Remarks | Source, Contact person, Phone |
| ENQ | Enquiry | `/crm/enquiries` | customer | no | Enquiry type, Requirement, Capacity (LPH), Product, Expected value, Expected order date, Next follow-up, Assigned to, Remarks, Site | Enquiry type, Requirement |
| QTN | Quotation | `/sales/quotations` | customer | yes | Format, Valid until, Delivery (weeks), Payment terms, Warranty, Technical specification, Remarks, Terms & conditions, Subject, Site | Format |
| CPO | Customer PO | `/sales/customer-pos` | customer | yes | Delivery required by, Remarks, Site, Customer PO no., PO date | — |
| SO | Sales Order | `/sales/sales-orders` | customer | yes | Delivery date, Advance %, Payment terms, Remarks, Terms & conditions, Site, Customer PO no., PO date | Delivery date |
| PI | Proforma Invoice | `/sales/proforma` | customer | yes | Valid until, Advance asked %, Remarks, Customer PO no. | — |
| RCPT | Receipt | `/finance/receipts` | customer | no | Amount received, Mode, TDS deducted by customer, Advance (against PI / order), Security deposit (liability), Remarks, Cheque / UTR no., Instrument date | Amount received, Mode |
| OBOM | Order BOM | `/engineering/order-boms` | none | yes | Model, Capacity (LPH), Drawing no., Remarks | Model |
| ECN | Engineering Change Note | `/engineering/ecn` | none | yes (extra: Change) | Reason for change, Remarks | Reason for change |
| IND | Purchase Indent | `/mrp/indents` | none | yes (extra: Required by) | Source, Department, Remarks | — |
| RFQ | Request for Quotation | `/purchase/rfqs` | none | yes | Vendors (comma-separated codes), Quotes due by, Remarks | — |
| PO | Purchase Order | `/purchase/purchase-orders` | vendor | yes | PO type, Delivery date, Payment terms, Remarks, Terms & conditions, Vendor quote ref., Deliver to | PO type, Delivery date, Deliver to |
| GE | Gate Entry | `/stores/gate-entry` | vendor | yes | Vehicle no., Transporter, Remarks, Vendor challan / invoice no., Challan date | — |
| GRN | Goods Receipt Note | `/stores/grn` | vendor | yes (extra: Accepted, Rejected) | Remarks, Vendor invoice no., Invoice date, Received into | Received into |
| MIS | Material Issue Slip | `/stores/issues` | none | yes | Issued to, Remarks, For machine / job, Issue from | Issue from |
| MRN | Material Return | `/stores/returns` | none | yes | Remarks, From machine / job, Return into | Return into |
| GP | Gate Pass | `/stores/gate-pass` | none | yes | Type, Issued to (party), Expected return, Vehicle no., Remarks | Type, Issued to (party) |
| JWC | Job-work Challan | `/stores/job-work` | vendor | yes | Direction, Process, Expected return, Remarks, Store | Direction, Store |
| STR | Stock Transfer | `/stores/transfers` | none | yes | To location, Remarks, From location | To location, From location |
| PB | Purchase Bill | `/bills/purchase-bills` | vendor | yes | Due date, Reverse charge, TDS section, Remarks, Vendor bill no., Bill date | — |
| PDN | Purchase Debit Note | `/bills/debit-notes` | vendor | yes | Reason, Remarks, Against bill no. | Reason |
| JC | Job Card | `/production/job-cards` | customer | no | Model, Planned start, Due (delivery) date, Supervisor, Quoted cost (budget), Remarks, Machine serial (one job card per machine) | Due (delivery) date, Machine serial (one job card per machine) |
| RWK | Rework Note | `/production/rework` | none | no | Defect, Corrective action, Rework hours, Machine serial | Defect, Machine serial |
| IQC | Incoming QC | `/qc/incoming` | vendor | yes (extra: Accepted, Rejected, Reason) | Inspector, Remarks | — |
| FAT | FAT Report | `/qc/fat` | customer | no | Vacuum achieved (mbar), Flow rate (LPH), Outlet oil BDV (kV), Outlet moisture (PPM), Heaters & controls OK, Witnessed by, Remarks, Machine serial | Vacuum achieved (mbar), Flow rate (LPH), Outlet oil BDV (kV), Outlet moisture (PPM), Machine serial |
| TC | Test Certificate | `/qc/certificates` | customer | no | Warranty (months), Remarks, Machine serial | Warranty (months), Machine serial |
| PL | Packing List | `/dispatch/packing` | customer | yes | Box, Gross kg, Remarks, Site | — |
| DC | Delivery Challan | `/dispatch/challans` | customer | yes | Vehicle no., Transporter, LR no., Remarks, Site, Dispatch from | Dispatch from |
| ICR | Installation & Commissioning | `/dispatch/installations` | customer | no | Installed on, Commissioned (warranty starts), Warranty (months), Engineer, Customer representative, Remarks, Site, Machine serial | Installed on, Commissioned (warranty starts), Warranty (months), Machine serial |
| TI | Tax Invoice | `/billing/invoices` | customer | yes | Invoice type, Due date, Rent period from, Rent period to, Vehicle no. (e-way bill), Remarks, Site, Customer PO no., PO date, Machine serial | Invoice type |
| CN | Credit Note | `/billing/credit-notes` | customer | yes | Reason, Remarks, Against invoice no. | Reason |
| DN | Debit Note | `/billing/debit-notes` | customer | yes | Reason, Remarks, Against invoice no. | Reason |
| RQ | Rental Quotation | `/rental/quotations` | customer | yes (extra: Basis, Min. period) | Valid until, Operator charges / month, Security deposit, Remarks, Terms & conditions, Site | — |
| RA | Rental Agreement | `/rental/agreements` | customer | yes (extra: Basis) | Rental from, Rental to (planned), Minimum days, Security deposit, Operator charges / month, Billing cycle, Remarks, Terms & conditions, Site | Rental from, Rental to (planned) |
| SD | Security Deposit | `/rental/deposits` | customer | no | Deposit amount, Entry, Remarks, Cheque / UTR no. | Deposit amount, Entry |
| RDC | Returnable Delivery Challan | `/rental/challans` | customer | yes | Vehicle no., Dispatch date, Remarks, Site, Dispatch from (rental yard) | Dispatch date, Dispatch from (rental yard) |
| RRC | Return Challan | `/rental/returns` | customer | yes | Return date, Hour meter reading, Remarks, Returned to | Return date, Returned to |
| RIN | Return Inspection | `/rental/inspections` | customer | yes (extra: Result, Damage cost) | Inspected by, Remarks, Machine serial | Machine serial |
| ST | Service Ticket | `/service/tickets` | customer | no | Received via, Type, Complaint / requirement, Transformer (rating / serial), Priority, Engineer, Visit date, Vehicle, Remarks, Site, Machine serial | Received via, Type, Complaint / requirement |
| SQ | Service Quotation | `/service/quotations` | customer | yes | Filtration billed, Valid until, Remarks, Terms & conditions, Site, Machine serial | — |
| SVR | Service Visit Report | `/service/visits` | customer | yes | Engineer, Visit date, Arrived (HH:MM), Left (HH:MM), Work done, Oil filtered (litres), Days on site, Customer signed by, Remarks, Site, Machine serial, Spares from (store / van) | Engineer, Visit date, Work done |
| OTR | Oil Test Report | `/service/oil-tests` | customer | no | Transformer (rating / serial), Sample date, BDV before (kV), BDV after (kV), Moisture before (PPM), Moisture after (PPM), Acidity before (mg KOH/g), Acidity after, Tan delta before, Tan delta after, IFT before (mN/m), IFT after, Quantity filtered (L), Remarks, Machine serial | Transformer (rating / serial), Sample date |
| AMC | AMC Contract | `/service/amc` | customer | yes | From, To, Visits per year, Billing, Remarks, Terms & conditions, Site | From, To, Visits per year |
| PAY | Payment | `/finance/payments` | vendor | no | Amount paid, Mode, TDS deducted, TDS section, Remarks, Cheque / UTR no. | Amount paid, Mode |
| JV | Journal Voucher | `/finance/journal` | none | yes (extra: Ledger code, Debit, Credit) | Narration | Narration |
| EXP | Expense | `/finance/expenses` | none | yes | Expense head, Paid by, Remarks, Site, Bill no., For machine (costing) | Expense head |

## Master forms

| Master | Route | Fields |
|---|---|---|
| customers | `/masters/customers` | Code (read-only), Name *, Trade name, Type, Category, Industry, GSTIN, PAN, Billing address, City, State, PIN code, Shipping address, City, State, PIN code, Phone, Email, Website, Payment terms, Credit days, Credit limit (₹), Account manager, Notes, Active |
| vendors | `/masters/vendors` | Code (read-only), Name *, GSTIN, Supplies, Contact person, Phone, Mobile, Email, Address, City, State, PIN code, Payment terms, Bank, Account no., IFSC, Notes, Active |
| items | `/masters/items` | Code (read-only), Name *, Item type *, Category, UOM *, Description, HSN / SAC, GST %, Model, Capacity, Capacity unit, Drawing no., Drawing rev., Warranty (months), Serial tracked, Incoming QC required, Standard cost, Last purchase cost, Selling price, Minimum selling price, Default store, Reorder level, Reorder qty, Minimum stock, Lead time (days), Active |
| machines | `/machines` | Code (read-only), Serial no. *, Description *, Model (item), Model name, Machine type, Capacity (LPH), Year of manufacture, Make, Ownership *, Status, Customer, Site, Store / yard, Installed on, Warranty from, Warranty to, Warranty (months), Hour meter, Monthly rent (₹), Daily rent (₹), Security deposit (₹), Cost (₹), Notes |
| warehouses | `/masters/warehouses` | Code (read-only), Name *, Kind *, Location, Van engineer, Active |

Master records also have customer contacts and sites on the customer record. GSTIN validation fills state and PAN. Duplicate GSTIN is blocked, and similar names or phone numbers produce a warning.

## Requested forms compared with the current application

Classification: KEEP = present and usable; IMPROVE = present with missing requested fields or productivity features; ADD = not implemented as a dedicated form; REFACTOR = present but needs structural change.

| Section | Requested form | Current implementation | Classification | Remaining work |
|---|---|---|---|---|
| 39.1 | Company master | Settings → Companies & financial years | KEEP | Historical document snapshots of company details are not separately versioned |
| 39.2 | Branch and factory | Employee has a branch text field; no branch entity | ADD | Branch master, branch access and branch numbering |
| 39.3 | User | Settings → Users & company access | IMPROVE | MFA enrolment is still the earlier demo scheme |
| 39.4 | Role and permission | Roles and permissions exist in the database and are enforced by the API | IMPROVE | No role editor with cloning and conflict preview |
| 39.5 | Approval rule | Approval rules exist and route documents by value and discount | IMPROVE | Configuration screen for every requested condition |
| 39.6 | Document numbering | Settings → Number series | KEEP | — |
| 40.1 | Customer master | `/masters/customers` with contacts and sites | IMPROVE | Multiple billing/shipping address records; approved customer price list link |
| 40.2 | Vendor master | `/masters/vendors` | IMPROVE | Approved item mapping, lead time, tax deduction configuration and controlled bank-detail changes |
| 40.3 | Customer site | Sites on the customer record | IMPROVE | Access requirements, safety procedures, working schedule and coordinates |
| 41.1 | Item and material master | `/masters/items` | IMPROVE | Alternative units, batch tracking flag, preferred suppliers and barcode generation |
| 41.2 | Product model | Item master model, capacity and drawing fields; BOM master | IMPROVE | Configuration options and standard routing |
| 41.3 | Rental equipment | `/machines` with ownership, rates, deposit and meter | IMPROVE | Weekly rate, minimum period, maintenance dates, QR generation and calibration |
| 41.4 | Warehouse and bin | `/masters/warehouses` | IMPROVE | Bin, rack and zone |
| 42.1 | Lead | LEAD | KEEP | — |
| 42.2 | Customer inquiry | ENQ with enquiry type | IMPROVE | Combined vertical line items |
| 42.3 | Follow-up | Follow-up panel on leads, enquiries and quotations; Follow-ups due | KEEP | — |
| 42.4 | Tender | TND at `/crm/tenders` | ADD | Added; deadline reminders missing |
| 43.1 | Technical requirement | Enquiry requirement and quotation technical specification | IMPROVE | Dedicated technical requirement record |
| 43.2 | Cost estimation | Order BOM material cost and machine costing | IMPROVE | Estimation form with labour, overhead and margin |
| 43.3 | Manufacturing quotation | QTN | IMPROVE | Revision comparison side by side |
| 43.4 | Customer PO verification | CPO compares quantity, rate, tax, description and customer with the linked quotation on submit | IMPROVE | Comparison added; OCR extraction of PO attachments missing |
| 43.5 | Sales order | SO | KEEP | — |
| 43.6 | Proforma invoice | PI; does not post revenue | KEEP | — |
| 43.7 | Sales contract and amendment | Earlier `CommercialContract` table; quotation revision | ADD | Contract form with preserved versions |
| 44.1 | Engineering project | Earlier `Project` table | ADD | Engineering project form |
| 44.2 | Drawing | Earlier `DrawingApproval` table; item drawing number and revision | ADD | Drawing form with revision comparison |
| 44.3 | BOM | OBOM and BOM master with explosion | IMPROVE | Multi-level tree editor and circular reference check |
| 44.4 | Engineering change | ECN | KEEP | — |
| 44.5 | Manufacturing routing | Job card stages | ADD | Routing master |
| 44.6 | Production plan | Job cards | ADD | Production planning screen |
| 44.7 | MRP | MRP shortage panel on order BOM; reorder list | KEEP | — |
| 44.8 | Production order | Job card per machine | IMPROVE | Separate production order with several work orders |
| 44.9 | Work order | Earlier `WorkOrder` table; job card stages | IMPROVE | Work order form |
| 44.10 | Job card | JC with production progress | KEEP | QR start, pause and completion |
| 44.11 | Subcontracting | JWC outward and inward; ITC-04 | KEEP | — |
| 44.12 | Production completion | Complete job card receives finished machine at material cost | IMPROVE | Labour, subcontracting and overhead in actual cost |
| 45.1 | Purchase requisition | IND | KEEP | — |
| 45.2 | RFQ | RFQ | KEEP | — |
| 45.3 | Vendor quotation | Quote entry on RFQ | IMPROVE | OCR draft entry |
| 45.4 | Vendor comparison | RFQ comparison with recommendation | KEEP | — |
| 45.5 | Purchase order | PO | KEEP | — |
| 45.6 | GRN | GRN with accepted and rejected quantities | KEEP | — |
| 45.7 | Purchase return | PDN and material return | IMPROVE | Return linked to eligible received quantity |
| 46.1 | Material issue | MIS | KEEP | — |
| 46.2 | Material return | MRN | KEEP | — |
| 46.3 | Stock transfer | STR posts stock out of the source and into the destination on approval | IMPROVE | Posting added; in-transit status until receipt missing |
| 46.5 | Physical stock count | STC at `/stores/counts`; book quantity and difference calculated | ADD | Added; count does not change stock |
| 46.6 | Stock adjustment | STA at `/stores/adjustments`; approval required; created from count | ADD | Added; no ledger posting |
| 46.7 | Scrap | SCP at `/stores/scrap`; approval required; moves to scrap store | ADD | Added; no ledger posting |
| 46.4 | Stock reservation | `MaterialReservation` and reserved quantity on stock balance | IMPROVE | Reservation form |
| 47.1 | Inspection template | `InspectionTemplate` table | IMPROVE | Template editor |
| 47.2 | Quality inspection | IQC | IMPROVE | Parameter readings against template criteria |
| 47.3 | FAT | FAT | KEEP | — |
| 47.4 | Non-conformance | NCR at `/qc/non-conformance`; can be created from incoming QC | IMPROVE | Added; CAPA closure workflow remains basic |
| 47.5 | Oil sample and lab test | OTR | KEEP | — |
| 47.6 | Calibration | CAL at `/qc/calibration` | ADD | Added; automatic reminders missing |
| 48.1 | Rental inquiry | Enquiry type Rental | IMPROVE | Availability suggestion on inquiry |
| 48.2 | Rental quotation | RQ | KEEP | — |
| 48.3 | Rental contract | RA | KEEP | — |
| 48.4 | Equipment reservation | Agreement approval reserves machines; overlapping bookings refused | KEEP | — |
| 48.5 | Pre-dispatch inspection | PDI at `/rental/pre-dispatch`; approved hold blocks dispatch | ADD | Added |
| 48.6 | Rental deployment | RDC | KEEP | — |
| 48.7 | Rental usage | RUS at `/rental/usage`; operating hours calculated from meter readings | ADD | Added |
| 48.8 | Rental extension | Agreement dates | ADD | Extension action with availability check |
| 48.9 | Recurring rental billing | Rent billing screen and daily job; duplicate periods prevented | KEEP | — |
| 48.10 | Rental return | RRC and RIN | KEEP | — |
| 48.11 | Deposit settlement | SD | KEEP | — |
| 48.12 | Equipment maintenance | MNT at `/rental/maintenance`; blocked maintenance prevents rental dispatch | ADD | Added; material lines do not reduce stock |
| 49.1 | Service inquiry | ST | KEEP | — |
| 49.2 | Customer asset | Machines with customer ownership | IMPROVE | Transformer capacity, voltage and oil capacity fields |
| 49.3 | Service quotation | SQ with price-list lines and previous quotation copy | IMPROVE | Collapsed standard-charge summary and override reason |
| 49.4 | Service order | ST after approval | IMPROVE | Separate service order |
| 49.5 | Technician assignment | Assign engineer on ticket | IMPROVE | Availability check for technician and equipment |
| 49.6 | Site job card | Engineer phone screen `/m/jobs` and SVR | IMPROVE | Safety checklist and offline capture on the phone screen |
| 49.7 | Daily service progress | SVR | IMPROVE | Cumulative quantities and voice input |
| 49.8 | Technical readings | OTR before and after readings | KEEP | — |
| 49.9 | Service material usage | Spares lines on SVR reduce stock | KEEP | — |
| 49.10 | Site expense | EXP | IMPROVE | Receipt OCR |
| 49.11 | Service completion | SVR with customer signed-by name | IMPROVE | Drawn signature and completion certificate |
| 49.12 | Service billing | Service invoice from visit report | KEEP | — |
| 49.13 | Warranty | Warranty dates on machine; cover shown on tickets | IMPROVE | Claim tracking |
| 49.14 | AMC contract | AMC with visit and billing plan | KEEP | — |
| 50.1 | Packing list | PL | KEEP | — |
| 50.2 | Delivery challan | DC, RDC and JWC | KEEP | — |
| 50.3 | Dispatch | DC | KEEP | — |
| 50.4 | Proof of delivery | POD at `/dispatch/proof-of-delivery`; can be created from delivery challan | ADD | Added |
| 50.5 | Installation and commissioning | ICR | KEEP | — |
| 51.1 | Ledger master | Chart of accounts shown with trial balance | IMPROVE | Ledger creation form; resolve control-account mapping conflicts |
| 51.2 | Tax invoice | TI | KEEP | — |
| 51.3 | Purchase invoice | PB with three-way match | KEEP | — |
| 51.4 | Receipt voucher | RCPT with allocation | KEEP | — |
| 51.5 | Payment voucher | PAY with allocation | KEEP | — |
| 51.6 | Journal voucher | JV, must balance | KEEP | — |
| 51.7 | Contra voucher | Journal voucher can move amounts between cash and bank accounts | IMPROVE | Dedicated contra form |
| 51.8 | Credit note | CN | KEEP | — |
| 51.9 | Debit note | DN and PDN | KEEP | — |
| 51.10 | Bank reconciliation | `/finance/bank-reconciliation` | KEEP | Approved adjustment for differing amounts |
| 51.11 | Fixed asset | Machine cost and book value fields | ADD | Fixed asset register and depreciation |
| 51.12 | Financial period closing | Financial year close and reopen | IMPROVE | Period checklist blocking closure on unresolved exceptions |
| 52.1 | Employee master | `/hr/employees`, read-only directory | IMPROVE | Editing form; restricted salary and bank details |
| 52.2 | Attendance | `/hr/attendance` | KEEP | — |
| 52.3 | Leave | `/hr/leaves` | KEEP | — |
| 52.4 | Overtime | Not present | ADD | Overtime form |
| 52.5 | Payroll | Not present | ADD | Payroll with approved salary configuration |
| 52.6 | Expense reimbursement | EXP | IMPROVE | Manager and accounts approval steps |
| 53.1 | Task | `/tasks` | IMPROVE | Subtasks, comments, attachments and recurrence |
| 53.2 | Calendar event | Not present | ADD | Calendar and Google Calendar synchronisation |
| 53.3 | Email compose and approval | Send dialog on approved documents with confirmation | IMPROVE | Central inbox and reply drafts |
| 53.4 | WhatsApp message | Send dialog; sandbox without credentials | IMPROVE | Templates, inbound messages and consent |
| 53.5 | Reminder rule | Automation rules table; scheduled jobs | IMPROVE | Reminder rule form |
| 54.1 | AI assistant workspace | `/assistant` and side panel | IMPROVE | Live Claude connection requires API key; document upload understanding |
| 54.2 | Knowledge document | `/knowledge` reads help articles and knowledge documents | IMPROVE | Upload, versioning, chunking and embedding retrieval |
| 54.3 | AI action review | Draft proposal card requiring confirmation | KEEP | — |
| 54.4 | AI configuration | `/settings/ai` | KEEP | — |
| 54.5 | AI feedback | Not present | ADD | Feedback form |
| 55.1 | Integration configuration | `/integrations` shows status | IMPROVE | Authorization flows for Google and WhatsApp |
| 55.2 | Automation configuration | Automation rules table | IMPROVE | Configuration screen |
| 55.3 | Data import and migration | `/settings/import` with dry run | KEEP | — |
| 55.4 | Custom report | Saved report table | ADD | Report builder using approved data sources |
| 56 | Customer portal forms | `/portal`: service request, complaint, quotation request, rental inquiry | IMPROVE | Document request, contact update and feedback |
| 56 | Vendor portal forms | `/portal`: RFQ response, delivery confirmation, invoice submission, contact update sent as review tasks | IMPROVE | Structured quotation submission against RFQ lines; vendor login must be linked to a vendor |

## Testing status of form features

- Domain unit tests: 139 passed, including balance sheet, cash movement and customer PO comparison.
- API unit tests: 12 passed.
- API and web TypeScript checks passed.
- Browser checks confirmed customer context, payment-terms autofill, price-list line insertion, local draft restoration, restoration of an incomplete offline service ticket, bank reconciliation, balance sheet, cash movement, employee directory, saved drafts, earlier records, knowledge, catalogue records, audit trail, integration status, tasks, workspace, dark mode and the AI side panel.
