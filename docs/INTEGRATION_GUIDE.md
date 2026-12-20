# External Integration Guide

**Updated:** 2026-12-12  
**Rule:** Never fake successful external submissions. Show configuration-required / SKIPPED / PENDING clearly.

---

## Configuration pattern (every adapter)

| Capability | Requirement |
|------------|-------------|
| Enable / disable | Setting or env flag |
| Credentials | Server-only env / encrypted settings |
| Connection test | Explicit “Test connection” |
| Request logs | Persist status, correlation id (no secrets) |
| Webhook verification | Signature / token validation |
| Retry | Bounded retries with backoff |
| Duplicate prevention | Idempotency keys / event ids |
| Error status | Surfaced to admins |

---

## Adapters

### Email (SMTP)

| Env | Purpose |
|-----|---------|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Outbound mail |

Without credentials → log only / `SKIPPED`. Never mark SENT.

### WhatsApp Business API

| Env | Purpose |
|-----|---------|
| `WHATSAPP_API_URL`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Cloud API |

Supports templates and (future) two-way inbox. AI-drafted messages require employee review before send. Consent / quiet hours respected when implemented.

### SMS

Not configured in as-built. Add provider adapter when company selects vendor (MSG91/Twilio/etc.). Same no-fake-SENT rule.

### IndiaMART / website lead ingest

**Phase approach:** webhook stubs first (D5). Verify signature, dedupe lead, create **draft** lead for review — never auto-confirm orders.

### AI provider

| Env | Purpose |
|-----|---------|
| `AI_ENABLED` | Master switch |
| `AI_API_KEY` | Server secret |
| `AI_BASE_URL` | OpenAI-compatible root |
| `AI_MODEL` | Model id |

ERP must fully operate when AI is disabled. See `docs/AI_SECURITY.md`.

### Speech-to-text / OCR

Route through AI service layer or dedicated providers; results are editable suggestions only.

### GST e-invoice / e-way bill

| Mode | Behaviour |
|------|-----------|
| Stub (current) | Store IRN/QR/e-way fields; clear “not submitted to government” |
| Live | Requires GSP/NIC credentials (D3) — sandbox first |

Do not simulate successful government acceptance.

### Electronic signatures (optional)

Distinguish simple acknowledgement (checkbox/photo) from compliant e-sign providers when enabled.

---

## File storage

Current: local `UPLOAD_DIR` / `apps/api/uploads`.  
Production target: secure object storage + signed download URLs + virus scanning.

---

## Health checklist for admins

- [ ] SMTP test  
- [ ] WhatsApp test (if used)  
- [ ] AI connection test (if used)  
- [ ] E-invoice GSP test (when live)  
- [ ] Webhook URL + secret documented  
- [ ] Integration error log reviewed  
