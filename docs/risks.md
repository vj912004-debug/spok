# Risks — Phase 0 audit

**Audit date:** 2026-03-12

---

## 1. Data-model conflicts / naming mismatches

| Risk | Severity | Detail |
|------|----------|--------|
| No shared **Machine** entity | **High** | Spec’s core principle (one Machine for sale/rental/service history) is not implemented. `RentalEquipment` is fleet-oriented. Extending it vs adding `Machine` changes all FKs — **NEEDS DECISION** before P1 Machine work. |
| Dual “job card” meaning | Medium | Manufacturing stage `WorkOrder` vs service `JobCard`. Docs/UI must keep names distinct to avoid operator confusion. |
| Lead statuses ≠ spec | Low | `REQUIREMENT_RECEIVED` / `QUOTATION_SENT` vs Quoted; mapping needed if SLA reports expect spec labels. |
| Document number prefixes | Medium | Runtime `generateCode` (`QUO`, `MO`, `SR`…) ≠ spec (`QT-`, `WO-`, `TKT-`) and ≠ unused `NumberSeries` table — collision risk if both wired naively. |
| AMC not machine-linked | High | `AmcContract` → Customer only; entitlement-by-serial cannot be correct. |
| Inventory serial flags unused | Medium | `trackSerial` without lot/serial ledger → false confidence in traceability. |

---

## 2. Permission / audit / security gaps

| Risk | Severity | Detail |
|------|----------|--------|
| 2FA fields unused | High | `twoFactorEnabled` exposed on `/me` but login never verifies TOTP; Owner/Accounts “mandatory 2FA” unmet. |
| No login lockout | Medium | Brute-force possible; `LOCKED` status unused by failed attempts. |
| Field-level cost/margin | High (commercial) | Cost/purchase prices return from API to any role with module view/edit; UI-only hiding is bypassable. |
| Approval inbox without rules | Medium | Any DRAFT/SENT quote may appear for approvers; no self-approval prevention; approve action may still be on source screens without inbox linkage. |
| Soft delete incomplete | Medium | Hard deletes possible on several entities (e.g. documents) → audit/history gaps. |
| Roles matrix not editable in API | Medium | Permissions seeded; `GET /roles` only — no assign/revoke endpoints; ops must change DB/seed. |
| Audit trail not queryable | Medium | Writes exist; no list API for compliance review. |
| `Session` / `MaterialReservation` / `SavedReport` / trip link fields unused | Medium | Schema suggests coverage that runtime does not provide (false confidence). |
| Local file uploads | Medium | `apps/api/uploads` — no virus scan, no signed URL expiry; path traversal must stay guarded. |
| Secrets | Low (current) | AI keys via env (good); ensure `.env` never committed (`.gitignore` present). Seed passwords are demo-only — change for any shared deploy. |

---

## 3. Workflow / money integrity

| Risk | Severity | Detail |
|------|----------|--------|
| Credit limit not enforced | High | Field exists; SO/invoice can exceed limit. |
| Deposit without ledger | High | Rental deposits not in payments/ledger → refund disputes. |
| QC not gating serial | High | Can invoice/dispatch without machine identity. |
| GST e-compliance | High (India ops) | No IRN/e-way → cannot legally scale e-invoicing. |
| Numbering concurrency | Medium | `generateCode` count+retry is safer than naive max+1 but not transactional with `NumberSeries` row lock; stress under parallel creates. |
| Rental operational gap | High | Billing without handover/site-log/return inspection → weak claims evidence. |

---

## 4. Testing / quality

| Risk | Severity | Detail |
|------|----------|--------|
| Near-zero domain tests | High | Only `auth.service.spec.ts` + thin e2e; regressions in GST, overlap, stock negative, approvals likely. |
| Recent modal→page migration | Medium | Many `/new` pages recovered from splits; smoke-test all create routes before demo. |
| Web has no unit/e2e suite | Medium | UI regressions undetected. |

---

## 5. Performance / ops

| Risk | Severity | Detail |
|------|----------|--------|
| Approval inbox N+1 style queries | Low–Med | Multiple `findMany` per request; OK at small data, watch scale. |
| No backup/health UI | Medium | Spec M1 backups/health missing — ops blind. |
| No job runner | Medium | Renewals, SLA, billing cycles, expiry need cron/worker eventually. |
| AI cost controls | Low–Med | `AiSettings` budget fields exist; enforcement must be verified under load. |

---

## 6. Integration surface

| Risk | Severity | Detail |
|------|----------|--------|
| WhatsApp “PENDING” without dispatcher | Medium | Misread as delivered if UI unclear. |
| Lead source integrations absent | Medium | Sales still on manual entry. |

---

## 7. Assumptions to confirm (also see gap list)

1. Prefer **extend `RentalEquipment` → shared Machine** vs new table.  
2. Is **Tally export** in Phase 1 scope?  
3. Are **IndiaMART/TradeIndia** API credentials available or stub webhooks only?  
4. Engineer mobile: **PWA first** vs native later?  
5. E-invoice: **NIC/GSP partner** choice before building IRN.
