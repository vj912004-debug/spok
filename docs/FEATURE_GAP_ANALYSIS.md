# Feature gap analysis

Module-by-module comparison between the existing application and the requested Sumesh Petroleum ERP 360° AI platform.

Classification: KEEP, IMPROVE, REFACTOR, REPLACE, ADD, REMOVE AFTER VERIFICATION.

| Module | Requested capability | Existing implementation | Classification | Status |
|---|---|---|---|---|
| Administration | Companies, financial years, numbering | Settings screens | KEEP | Working |
| Administration | Branches and factories | Employee branch text only | ADD | Missing |
| Administration | Users, roles, permissions | Users and company access; role permissions enforced by API | IMPROVE | Role editor missing |
| Administration | Approval hierarchy | Approval rules by value and discount; no self-approval | KEEP | Working |
| Administration | Audit trail | `/audit` | KEEP | Working |
| Administration | Backup and recovery | Deployment guide describes backups; JSON export taken before transformation | IMPROVE | Automated backup not scheduled in application |
| Master data | Customers, vendors, items, machines, stores | Master screens | IMPROVE | Some requested fields missing; see form tracker |
| Master data | Price lists and charges | Price lists; quotation forms add price-list lines | IMPROVE | Dedicated charge templates and override reasons missing |
| CRM | Leads, inquiries, follow-ups, pipeline | Lead, enquiry, lead board, follow-ups, IndiaMART file import | KEEP | Working; live IndiaMART pull needs key |
| CRM | Tenders | TND document | ADD | Form added |
| Sales | Quotation, revisions, customer PO, sales order, proforma | Document engine | KEEP | Working |
| Sales | Customer PO comparison | Customer PO compared with linked quotation | IMPROVE | Comparison added; OCR extraction missing |
| Engineering | BOM and changes | Order BOM, BOM master, engineering change | IMPROVE | Multi-level tree editor missing |
| Engineering | Drawings, projects, routing | Earlier tables | ADD | Forms missing |
| Purchase | Requisition, RFQ, comparison, PO, bill | Document engine and comparison | KEEP | Working |
| Inventory | GRN, issue, return, transfer, job work | Document engine and stock ledger | KEEP | Working |
| Inventory | Count, adjustment, scrap | STC, STA and SCP documents | ADD | Added with approval for adjustment and scrap |
| Inventory | Stock transfer | STR | IMPROVE | Posting between stores added |
| Manufacturing | Job cards, production progress, costing | Job card stages and material cost | IMPROVE | Production orders, work orders, labour and overhead costing incomplete |
| Manufacturing | MRP | Shortage calculation and indent creation | KEEP | Working |
| Quality | Incoming QC, FAT, certificate, oil test | Document engine | KEEP | Working |
| Quality | NCR, CAPA, calibration | Earlier records visible in module catalogue | IMPROVE | Dedicated workflow missing |
| Rental | Quotation to return and billing | Rental documents, availability, billing job | KEEP | Working |
| Rental | Usage, maintenance, pre-dispatch inspection | RUS, MNT and PDI documents | ADD | Added |
| Rental | Extension | Agreement dates | ADD | Extension action missing |
| Service | Ticket, quotation, visit, oil test, AMC | Service documents and phone screen | KEEP | Working |
| Service | Standard charge productivity | Price-list lines and previous quotation copy on service quotation | IMPROVE | Collapsed standard-charge summary and override approval missing |
| Dispatch | Packing, challan, installation | Document engine | KEEP | Working |
| Dispatch | Proof of delivery | POD document | ADD | Added |
| Dispatch | Export documents | Earlier export order table | ADD | Form missing |
| Accounts | Double-entry ledger, vouchers, receivables, payables | Postings, journal voucher, allocations | KEEP | Working |
| Accounts | Trial balance, P&L | Finance screens | KEEP | Working |
| Accounts | Balance sheet | `/finance/balance-sheet` | IMPROVE | Added; excludes unposted stock and depreciation |
| Accounts | Cash flow | `/finance/cash-flow` | IMPROVE | Added as cash and bank movement by source |
| Accounts | Bank reconciliation | `/finance/bank-reconciliation` | KEEP | Added and checked |
| Accounts | Account mapping | Control keys on earlier accounts with different names | REFACTOR | Warning shown; accountant decision required |
| Accounts | Fixed assets, depreciation, inventory accounting | Missing | ADD | Missing |
| Accounts | GST and TDS | GSTR-1, GSTR-3B, TDS | KEEP | Working sheets; filing requires accountant review |
| HR | Employee master | `/hr/employees` read-only | IMPROVE | Added directory; editing missing |
| HR | Attendance and leave | HR screens | KEEP | Working |
| HR | Payroll and overtime | Missing | ADD | Missing |
| Tasks | Task management | `/tasks` list and board | IMPROVE | Subtasks, comments and recurrence missing |
| Communications | Email and WhatsApp sending | Send dialog with confirmation; sandbox | IMPROVE | Live credentials required |
| Communications | Gmail inbox and morning digest | Missing | ADD | Requires Google authorization |
| Communications | WhatsApp task commands | Missing | ADD | Requires WhatsApp Business credentials |
| AI | Assistant | `/assistant` and side panel; English, Hindi, Gujarati | IMPROVE | Live Claude requires key |
| AI | Knowledge assistant | `/knowledge` keyword search over help articles and knowledge files | IMPROVE | Embedding retrieval and upload missing |
| Automation | Scheduled jobs | Rent billing, AMC reminders, daily digest | IMPROVE | Configurable automation screen missing |
| Integrations | Status | `/integrations` | KEEP | Added; external services not connected |
| Integrations | Tally and ST/Shanti | File import | IMPROVE | No live bridge |
| Offline | Offline drafts and sync | `/sync`, device queue, server log, incomplete entries kept as drafts and reopenable | IMPROVE | Limited document types; attachments not synchronised |
| Portals | Customer portal | `/portal` documents, PDFs, requests | IMPROVE | Added |
| Portals | Vendor portal | `/portal` documents and update requests | IMPROVE | Added; no vendor account is linked yet |
| Dashboards | Executive dashboard | Dashboard with alerts and insights | KEEP | Working |
| Reports | Financial and operational reports | Finance, GST, stock, costing | IMPROVE | Custom report builder missing |
| Migration | Existing application data | Additive migrations; earlier records preserved | KEEP | Data preserved |
| Migration | Client legacy systems | File import | IMPROVE | Sample exports and reconciliation required |
| Earlier records | Module catalogue records | `/catalog` | KEEP | Read-only |
| Earlier interface | Previous screens | Current document screens replace earlier screens | REMOVE AFTER VERIFICATION | Earlier records remain readable |

Form-level detail is in `docs/FORM_IMPLEMENTATION_TRACKER.md`.
