# Product catalogue A–V (adopted target)

**Status:** Adopted as the product wish-list / acceptance catalogue for Sumesh Petroleum ERP.  
**Architecture:** Live Next.js + NestJS + Prisma only (no IndexedDB mock ERP).  
**Traceability:** Every item maps into the 350-ID registries in `docs/*_REGISTRY.md` and `FEATURE_MODULE_MAPPING.md`.

## Coverage (as of registry regen)

| Layer | Catalogue | Live / in product* | Notes |
|-------|-----------|--------------------|-------|
| Smart (S) | 75 | ~50 | UX foundation largely in; Gantt/mobile depth open |
| Automation (AU) | 75 | ~26 | Studio + templates; many domain jobs still Nest |
| AI (AI) | 100 | ~8 | Assist + labeled simulations; OCR/predictive = backend |
| Engines (EN) | 25 | ~14 | Partial surfaces |
| Workspaces (WS) | 25 | 25 | Stubs or live shells present |
| Workflows (WF) | 30 | 30 | Convert APIs + UI actions |
| Security (SEC) | 20 | ~14 | Autonomy + confidence/sources shipping |
| **Total** | **350** | **~167 (~48%)** | Remainder is roadmap |

\*Live = `existing_verified` · `frontend_implemented` · `simulation_implemented`.

## Section → registry mapping

| Section | Theme | Primary IDs |
|---------|-------|-------------|
| A Global smart | Search, drafts, tables, themes, approvals UX | S001–S045 (+ shared) |
| B Smart documents | PDF, templates, share, versions, library | S042–S052, documents module |
| C CRM & sales | 360, pipeline, convert, lead AI | CRM modules + AU/AI sales |
| D Engineering & BOM | BOM, drawings, approvals | BOM/products + AU/AI eng |
| E Manufacturing | Gantt, MO, MRP, passport | Production + AU/AI mfg |
| F Purchase & vendors | Vendor 360, RFQ→PO→GRN | Purchase + AU/AI buy |
| G Inventory | Material 360, serial/batch, reorder | Inventory + AU/AI stock |
| H Challan / gate / logistics | Challans, custody, returns | Dispatch/challans + AU/AI |
| I Quality | Inspections, NCR, FAT/SAT | Quality + AU/AI QC |
| J Service | Field, AMC, SLA | Services + AU/AI service |
| K Rental | Calendar, fleet, settlement | Rental + AU/AI rental |
| L Assets / maintenance / projects | Twin, PM, projects | Equipment/projects + AI |
| M Finance | GST, ageing, Tally | Finance + AU/AI finance |
| N HR / compliance | ESS, payroll, expiry | HR + AU/AI HR |
| O Portals | Customer/vendor portal | Portal module |
| P AI document IQ | OCR, extract, classify | AI001–AI025 (+ doc IQ WS) |
| Q AI engines | Brain, agents, simulation | EN001–EN025 (+ AI) |
| R Automation engine | Studio, triggers, templates | AU + `/automations` |
| S One-click workflows | Lead→…→Payment | WF001–WF030 |
| T Intelligent workspaces | Executive, risk, twin, etc. | WS001–WS025 |
| U Mobile | PWA, scan, field, offline | S067–S074 + responsive shell |
| V AI security & governance | Autonomy, confidence, pause | SEC001–SEC020 |

## Non-negotiables (unchanged)

- AI never invents GST, stock, or money.
- AI never bypasses approvals.
- External WhatsApp/email **sends** stay draft/client-link until integrations land.
- OCR / IndiaMART / IoT / Level-5 autonomy require Nest integrations — labeled until then.

## Delivery rule

Ship finishable Nest+UI increments continuously; keep registries honest. Do **not** claim 100% complete until live coverage and smoke prove it.
