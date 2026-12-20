# Assumptions (implementation)

Approved by user instruction **“start and finish all work”** (2026-12-12). Decisions applied:

| ID | Choice |
|----|--------|
| D1 | **A** — Evolve `RentalEquipment` into the shared Machine register (`/machines` alias) |
| D2 | Spec-aligned prefixes via `NumberSeries` + `allocateDocumentNo` for **all** document creators |
| D3 | E-invoice/e-way: **stub** fields/hooks only — no live GSP until credentials |
| D4 | Tally export: **out** |
| D5 | Lead ingest: **webhook stubs** (secret required; no fake success) |
| D6 | Engineer mobile: **PWA offline draft queue** deepened |

Also applied recommended defaults: FIFO deferred to weighted-average where already used; 2FA gate for roles that enable it; approval thresholds from seed rules.
