# Form Field Specifications

Field-level definitions for upgraded forms.  
**Master requirements:** `docs/ERP_REQUIREMENTS.md` §§7–28 (full field lists per module).  
**This file:** implementation-ready matrices for forms already prioritized in the codebase.  
Legend: **R** required · **O** optional · **C** calculated · **A** auto · **P** permission-gated

---

## Shared design tokens

| Token | Value |
|-------|-------|
| Input height | `h-10` (40px) |
| Label | `text-sm font-medium` |
| Error | `text-xs text-red-600` beside field |
| Required | red asterisk after label |
| Section | `FormSection` with title + optional collapse |
| Sticky footer | Save / Draft / Cancel |
| Layout | Desktop 2-col; mobile 1-col; complex = tabs |

---

## Product Master (`Product`) — Priority 1

### Tab: Basic

| Label | DB | Type | UI | Req | Notes |
|-------|-----|------|-----|-----|-------|
| Product code | productCode | string | read-only | A | `PRD-####` |
| Product name | name | string | text | R | |
| Category | categoryId | FK | searchable select | O | ProductCategory |
| Product type | productType | string | select | O | FINISHED/SEMI/RAW/SPARE/SERVICE |
| SKU | sku | string | text | O | |
| Model | modelNumber | string | text | O | |
| Manufacturer | manufacturer | string | text | O | |
| Brand | brand | string | text | O | |
| Business division | businessDivision | string | select | O | MFG/RENTAL/SERVICE/SHARED |
| UOM | uom | string | select | R | default NOS |
| Description | description | text | textarea | O | full width |
| Active | isActive | bool | toggle | O | default true |

### Tab: Technical

| Label | DB | Type | UI | Req | Notes |
|-------|-----|------|-----|-----|-------|
| Capacity | capacity | string | text | O | |
| Capacity unit | capacityUnit | string | text | O | |
| Power rating | powerRating | string | text | O | |
| Voltage | voltage | string | text | O | |
| Material of construction | materialOfConstruction | string | text | O | |
| Drawing number | drawingNumber | string | text | O | |
| Drawing revision | drawingRevision | string | text | O | |
| Warranty period (months) | warrantyMonths | int | number | O | |
| Technical specs | specifications | text | textarea | O | |
| Extra tech attrs | techAttributes | Json | key-value | O | category-driven later |

### Tab: Pricing & Tax

| Label | DB | Type | UI | Req | Notes |
|-------|-----|------|-----|-----|-------|
| Standard cost | standardCost | decimal | currency | O | **P** view cost |
| Purchase cost | purchaseCost | decimal | currency | O | **P** |
| Selling price | sellingPrice | decimal | currency | O | |
| Min selling price | minSellingPrice | decimal | currency | O | **P** |
| HSN | hsnCode | string | text | O | |
| GST % | gstRate | decimal | percent | O | default 18 |
| Est. gross profit | — | decimal | read-only | C | selling − standard |
| Est. margin % | — | decimal | read-only | C | **P** |

### Tab: Inventory

| Label | DB | Type | UI | Req | Notes |
|-------|-----|------|-----|-----|-------|
| Default warehouse | defaultWarehouseId | FK | select | O | |
| Min / Max / Reorder | minStock, maxStock, reorderLevel | decimal | number | O | |
| Reorder qty | reorderQty | decimal | number | O | |
| Lead time (days) | leadTimeDays | int | number | O | |
| Batch / Serial / Expiry track | trackBatch, trackSerial, trackExpiry | bool | toggles | O | |
| QC required | qcRequired | bool | toggle | O | |
| Procurement method | procurementMethod | string | select | O | MAKE/BUY/BOTH |

### Tab: Related (read-only)

BOM versions, stock by warehouse, recent sales/purchase — from includes.

---

## Customer Master — Priority 1

| Section | Key fields |
|---------|------------|
| Basic | customerCode A, customerType, companyName R, tradeName, industry, category, gstin, pan, website, verticals (JSON), isActive |
| Contacts | repeatable: name R, designation, mobile, email, whatsapp, isPrimary |
| Addresses | billing* + shipping* (existing); later Address table |
| Commercial | creditLimit, creditDays, paymentTerms, notes |
| Autofill | On select → GSTIN, addresses, terms into transactions |

---

## Lead — Priority 1

| Field | Notes |
|-------|-------|
| leadCode A, leadDate A, companyName R, contactPerson R, designation O | |
| mobile R, alternateMobile, email, whatsapp | Duplicate detect mobile/email/company |
| category/vertical, interestedProduct, expectedValue, expectedCloseDate | |
| source, priority, status, assignedToId, followUpDate, followUpMethod, notes | |
| Actions | Convert Customer, Mark Won/Lost |

---

## Quotation / Sales Order — Priority 2

Header: doc no A, dates, customer select+autofill, placeOfSupply, vertical, salesperson.  
Lines: item select autofill HSN/UOM/rate/tax, qty, discount, line totals C.  
Footer: freight/packing, CGST/SGST/IGST C, grand total C, terms, draft/approve/convert.

---

## Rental Equipment — Priority 2

Tabs per master prompt §29: Info, Tech, Ownership, Pricing, Location, Maintenance, Docs.  
Map to existing `RentalEquipment` + new columns (cert dates, deposit, hourly rate, etc.).

---

## Service Request / Job Card — Priority 2

Request: customer equipment, warranty/AMC display, priority, site.  
Job card tabs: info, technical, labour, spares, expenses, completion/signature.

---

## Purchase / GRN / Inventory — Priority 3

PR/PO/GRN line tables with remaining qty C; quarantine flag when qcRequired.

---

## Finance / HR / Logistics / Admin — Priority 3–4

Per master prompt §§70–97; implement after CRM/Mfg/Rental/Service cores.  
CoA/Journal/Payroll: new models when phase starts — do not fake.

---

## Validation standards

- GSTIN: 15-char pattern (checksum optional enhance)  
- PAN: `[A-Z]{5}[0-9]{4}[A-Z]`  
- Mobile: 10-digit IN  
- Email: RFC-lite  
- Money/qty: ≥ 0 decimals  
- Unique: productCode, equipment serial, vendorCode, customerCode  
- Backend always authoritative
