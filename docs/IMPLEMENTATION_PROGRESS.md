# Implementation progress

Updated 22 December 2026. Branch `transformation/erp-360`, based on `214b8ad`. Changes are uncommitted.

The full Sumesh Petroleum ERP 360° AI scope is not complete. This file records delivered work and remaining gaps.

## Delivered in this transformation

| Module | Feature | Frontend | Backend | Database | API | Testing | Evidence |
|---|---|---|---|---|---|---|---|
| Interface | Requested sidebar groups and branding | Done | — | — | — | Browser | 21 groups visible |
| Interface | Top bar with search, company, financial year, quick create, approvals, notifications, AI panel, connection status, theme, profile | Done | — | — | — | Browser | Branch selector absent: no branch data |
| Interface | Light and dark mode | Done | — | — | — | Browser | Dark background applied |
| Workspace | My workspace | Done | Done | Existing | `/api/workspace`, `/api/tasks` | Browser | Tasks, approvals, notifications and drafts shown |
| Workspace | Saved server drafts | Done | Done | `FormDraft` | `/api/workspace/drafts` | Browser | Offline entry listed and reopenable |
| Tasks | Task list and board | Done | Done | `UserTask` | `/api/tasks` | Browser and API | Create and status changes |
| Forms | Customer context | Done | Done | Existing | `/api/workspace/party/customer/:id` | Browser | Customer details displayed |
| Forms | Payment terms autofill | Done | Done | Existing | Same | Browser | NET 30 filled |
| Forms | Price-list lines and previous quotation copy | Done | Done | Existing | `/api/workspace/charge-templates`, copy endpoint | Browser | Price-list lines inserted |
| Forms | Local draft recovery | Done | — | Browser storage | — | Browser | Lines restored |
| Offline | Queue, sync status, incomplete entry preservation and reopening | Done | Done | `SyncOperation`, `FormDraft` | `/api/sync/...` | Browser | Incomplete ticket kept and restored |
| Accounts | Bank reconciliation | Done | Done | `BankStatementLine` | `/api/finance/bank-reconciliation...` | API and browser | Match rules enforced |
| Accounts | Balance sheet | Done | Done | Ledger | `/api/finance/balance-sheet` | Browser and unit tests | Balanced totals and mapping warnings |
| Accounts | Cash and bank movement | Done | Done | Ledger | `/api/finance/cash-flow` | Browser and unit tests | Movement by source |
| Accounts | Control-account creation on code collision | — | Done | Ledger accounts | — | Type check | New keys no longer attach to differently named accounts |
| HR | Employee directory | Done | Done | `Employee` | `/api/hr/employees` | Browser | 18 employees listed without salary or bank details |
| Portals | Customer portal | Done | Done | Existing | `/api/portal/...` | API | Isolation checked |
| Portals | Vendor portal | Done | Done | `User.vendorId` | `/api/portal/...` | Type check | No vendor login linked; browser not checked |
| AI | Knowledge page | Done | Done | `HelpArticle`, `Document` | `/api/knowledge` | Browser | Articles with sources |
| Integrations | Status page | Done | Done | Environment | `/api/integrations/status` | Browser | All shown not connected |
| Administration | Audit trail page | Done | Existing | `AuditLog` | `/api/audit` | Browser | Entries listed |
| Administration | Module catalogue records | Done | Done | `ModuleRecord` | `/api/catalog/records` | Browser | Earlier records listed |
| History | Earlier records | Done | Done | Earlier tables | `/api/legacy/:table` | Browser | Earlier quotations listed |
| Documentation | Requested tracking documents | — | — | — | — | — | Files in `docs/` |
| Inventory | Stock transfer posting | Existing | Done | Stock ledger | Document engine | API | Approved transfer moves quantity from source to destination; cancellation reverses it |
| Inventory | Physical stock count | Done | Done | `Doc` | `/api/docs/STC` | API and browser | Book quantity and difference calculated; count does not change stock |
| Inventory | Stock adjustment | Done | Done | `Doc`, stock ledger | `/api/docs/STA` | API and browser | Requires approval; refuses approval if stock changed after preparation; can be created from a count |
| Inventory | Scrap note | Done | Done | `Doc`, stock ledger | `/api/docs/SCP` | API | Requires approval; moves material to the scrap store |
| Sales | Customer PO comparison | Done | Done | `Doc.data` | Document engine | API, browser and unit tests | Differences from linked quotation shown; mismatch requires approval |
| CRM | Tender | Done | Done | `Doc` | `/api/docs/TND` | API | PDF generated |
| Quality | Non-conformance | Done | Done | `Doc` | `/api/docs/NCR` | API | Can be created from incoming QC |
| Quality | Calibration | Done | Done | `Doc` | `/api/docs/CAL` | API | Record created |
| Dispatch | Proof of delivery | Done | Done | `Doc` | `/api/docs/POD` | Form endpoint | Can be created from delivery challan |
| Rental | Pre-dispatch inspection | Done | Done | `Doc` | `/api/docs/PDI` | Type check | Approved inspection on hold blocks rental dispatch |
| Rental | Rental usage | Done | Done | `Doc` | `/api/docs/RUS` | API | Operating hours calculated; closing meter below opening meter refused |
| Rental | Equipment maintenance | Done | Done | `Doc`, `Machine` | `/api/docs/MNT` | API | Approved blocked maintenance sets equipment under maintenance; cancellation restores previous status |
| Interface | Mobile top bar | Done | — | — | — | Browser | Controls fit at 390 px width |

## Remaining gaps

- Ledger control-account mapping conflicts require accountant review.
- Inventory accounting, fixed assets, depreciation and year-end closing.
- Payroll and overtime.
- Branch management.
- Missing forms still listed in `docs/FORM_IMPLEMENTATION_TRACKER.md`, including drawings, routing, production orders, rental extension, fixed assets, payroll and overtime.
- Stock adjustments and scrap change stock quantities and values. They do not create ledger entries because inventory accounting is not implemented.
- Materials listed on equipment maintenance do not reduce stock.
- Gmail, Outlook, Google Calendar, Google Drive, WhatsApp inbound messaging, n8n, live Claude, live e-invoice, Tally and ST/Shanti connections.
- Knowledge upload and embedding retrieval.
- Offline attachments and broader offline document coverage.
- TOTP multi-factor enrolment.
- Client legacy migration trials and user acceptance.
- Production deployment.

## Verification data created

Verification created tasks, bank statement lines with account `VERIFY`, synchronisation records and one saved offline draft. These records remain in the development database.

Seven standard stores defined in the seed were added because they were missing: raw material, WIP, finished goods, rental yard, rejection, job-work and scrap.

The API smoke script passed 38 checks and stopped because demo component items are missing from the database. Details are in `docs/TEST_PLAN.md`.

Inventory, tender, usage, calibration, non-conformance, customer PO and maintenance verification documents were cancelled after testing. Their cancellation reversed the related stock movements, and the equipment used for maintenance returned to Available. Cancelled verification documents remain visible under the Cancelled filter.

The development overlay reports a hydration mismatch caused by `data-cursor-ref` attributes added by the browser inspection tool. The difference lists only those attributes.
