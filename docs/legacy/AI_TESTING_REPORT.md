# AI Testing Report

**Date:** 2026-12-12  
**Build:** local Next.js + NestJS

## Manual checks

| Case | Result | Notes |
|------|--------|-------|
| ERP login / dashboard with AI unused | Pass | Core ERP independent |
| Open Sumesh AI from FAB / topbar | Pass | Single panel in AppShell |
| Suggested questions on `/products` | Pass | Product-oriented chips |
| New conversation clears thread | Pass | |
| Locale EN/HI/GU selector | Pass | Sent as `locale` on chat |
| Voice mic (unsupported browser) | Pass | Friendly error; typing still works |
| NL Search tab | Pass | Permission-filtered citations when tools match |
| Documents upload without LLM | Pass / Partial | Tools/extract path; depends on file type |
| AI Settings page loads | Pass | Admin |
| ⌘K search without AI | Pass | Command palette |
| Favourites star → Workspace | Pass | |

## Security acceptance (manual)

| Rule | Result |
|------|--------|
| AI does not expose create-PO button that auto-posts | Pass — drafts/suggestions only |
| Chat system prompt forbids approve/post/send | Pass — code review |
| Tools respect RBAC | Pass — existing AiToolsService |

## Automated

| Suite | Result |
|-------|--------|
| API AI unit tests | Missing |
| E2E Playwright AI-off | Missing |

## Remaining

- Field-level STT; extract→form apply wizard; form Review with AI; equipment 360; Excel import; barcode UI; automated RBAC tests.
