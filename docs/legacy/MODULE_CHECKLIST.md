# Module Implementation Checklist

**Canonical requirements:** `docs/ERP_REQUIREMENTS.md`  
**Updated:** 2026-12-12 (after Phase 2 hardening batch)  

Statuses: `Not Started` · `In Progress` · `Implemented` · `Tested` · `Verified` · `Blocked`

| # | Module | Status | Notes |
|---|--------|--------|-------|
| 01 | Admin, Users and Security | Implemented | Roles write, audit list, sessions, lockout, 2FA gate; backup UI still thin |
| 02 | Master Data | Implemented | Sites CRUD added; price/UoM/tax masters still thin |
| 03 | Document Management | In Progress | Upload/list live; version chain open |
| 04 | CRM | Implemented | Dup check, SLA, webhook stubs; tender model in schema |
| 05 | Quotation | Implemented | Revisions + BOM assist |
| 06 | Sales Order | Implemented | PO fields, milestones, drawings, partial dispatch status |
| 07 | Purchase | Implemented | GRN→incoming QC draft |
| 08 | Inventory | Implemented | Material issue + FG receipt docs |
| 09 | Production | Implemented | MRP shortages → PR draft |
| 10 | Quality | Implemented | Calibration + certificate PDF |
| 11 | Dispatch | In Progress | Challan/stubs; live e-way blocked |
| 12 | Machine Register | Implemented | From Phase 1 |
| 13 | Rental Management | Implemented | From Phase 1 ops |
| 14 | Service Management | Implemented | Entitlement/AMC from Phase 1 |
| 15 | Accounts and GST | Implemented | Ageing + credit notes; live IRN blocked |
| 16 | Costing and Profitability | In Progress | Basic profitability report |
| 17 | AI Automation | In Progress | Core assistant; photo/RAG open |
| 18 | Notifications and WhatsApp | In Progress | In-app; inbox open |
| 19 | Dashboards and Reports | Implemented | + profitability |
| 20 | Mobile PWA and Customer Portal | Implemented | Offline drafts + portal |

See `docs/PHASE2_PROGRESS.md` for API list.
