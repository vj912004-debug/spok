# Optional AI Assistance

**Product:** Sumesh Petroleum Pvt. Ltd. — ERP + CRM  
**Related:** `docs/AI.md` (runtime principles), `docs/AI_SECURITY.md` (hard controls), `docs/SMART_AUTOMATION.md` (non-AI automation)  
**Principle:** AI helps employees understand and draft. Employees decide. ERP executes authorized transactions. **ERP must work fully when AI is off.**

---

## 1. What already exists (do not rebuild)

| Piece | Location | Keep / extend |
|-------|----------|---------------|
| Topbar Sparkles → right panel | `apps/web/.../ai-assistant-panel.tsx` | Extend context awareness (module + record) |
| Form AI Assist button | `ai-assist-button.tsx` | More assist kinds; still drafts only |
| AI search toggle in topbar | `topbar.tsx` | Keep; add Cmd/Ctrl+K global search (non-AI) separately |
| Nest `ai` module | `apps/api/src/ai/` | Extend tools, admin, extraction workflows |
| Provider swap | `LLM_PROVIDER`, OpenAI-compatible / disabled | Keep provider-independent |
| Models | `AiConversation`, `AiMessage`, `AiUsageLog`, `AiDocumentAssist` | Extend; add settings/budget tables |
| Endpoints | `/ai/status`, `/chat`, `/search`, `/assist`, `/documents` | Add admin, insights, compare quotes |
| Safety copy in UI/system prompt | Chat service | Align with `AI_SECURITY.md` |

**Do not** create a second assistant, second chat table, or frontend API keys.

---

## 2. Global AI Assistant (context-aware)

### F-AI-01 — Header assistant panel

| Field | Spec |
|-------|------|
| **Module** | Global shell |
| **Roles** | Any user with `dashboard:view` (further tool results filtered by RBAC) |
| **UI** | Existing collapsible right panel; pass `module` + `entityType` + `entityId` from current route |
| **Backend** | `AiChatService` — include page context in tool scope |
| **DB** | `AiConversation.module` already exists; store entity refs in metadata JSON if needed |
| **Trigger** | Icon click; optional hotkey |
| **Input** | Natural language; optional attached doc |
| **Output** | Answer + **citations/links** to ERP records; never invented IDs |
| **Permissions** | Tools call `AiToolsService` permission checks (existing) |
| **Validation** | Refuse out-of-scope; empty tools → “no authorized data” |
| **Errors** | LLM down → tools-only / template fallback (existing) |
| **Tests** | On `/purchase` asks PO questions; without `purchase:view` PO tools empty; AI off still returns tool answers |

**Example intents (map to tools, not free SQL):** delayed production orders; equipment free Monday; pending payments; POs awaiting approval; engineers available; below-min stock; explain costing report; customer history; AMC expiring next month.

---

### F-AI-02 — Natural-language search

| Field | Spec |
|-------|------|
| **Module** | Global |
| **UI** | Topbar AI mode + future command palette “AI search” |
| **Backend** | Existing `AiSearchService` |
| **Trigger** | Enter in AI search |
| **Output** | Summary + citation links |
| **Rule** | Normal global search (`USER_EXPERIENCE` F-UX-16) must work **without** AI |
| **Tests** | AI disabled → AI search explains tools-only or disabled; normal search still works |

---

### F-AI-03 — Form field assistance

| Field | Spec |
|-------|------|
| **Modules** | CRM, Sales, Rental, Service, Production notes |
| **UI** | Existing `AiAssistButton` on textareas / description fields |
| **Backend** | `AiAssistService` kinds (extend list) |
| **Kinds to support** | Enquiry notes, quotation description, email/WhatsApp draft, payment reminder, service report polish, production notes, rental quote text |
| **Output** | Editable draft only — user pastes/applies |
| **Permissions** | Module VIEW minimum; communication drafts do not send |
| **Tests** | Apply does not auto-save remote message send |

---

### F-AI-04 — Explain validation / missing fields / next steps

| Field | Spec |
|-------|------|
| **UI** | Inline “Explain” on validation banner; assistant “What’s missing?” |
| **Backend** | Pass schema validation errors + form state to assist (no DB mutation) |
| **Output** | Plain-language explanation + suggested fills (user confirms) |
| **Tests** | Explanation cites actual missing fields; does not clear errors automatically |

---

## 3. Domain AI features

### F-AI-05 — Smart CRM assistance

| Field | Spec |
|-------|------|
| **Module** | CRM |
| **Roles** | Sales Manager/Executive |
| **Capabilities** | Duplicate lead/customer **detection** (rule + optional AI similarity); follow-up date suggestions; lead priority suggestions; email/WhatsApp drafts; meeting note summary; enquiry classification; lost-lead analysis; customer history summary |
| **UI** | Lead/customer detail panels; 360 summary card |
| **Backend** | CRM services for deterministic duplicate match (phone/GSTIN/email); AI for narrative summary only |
| **Hard rule** | AI must **not** contact customers or change lead status |
| **Tests** | Same mobile → duplicate warning; AI suggestion does not PATCH lead status |

---

### F-AI-06 — Manufacturing AI assistance

| Field | Spec |
|-------|------|
| **Module** | Production / Quality / BOM |
| **Capabilities** | Progress summary; shortage explanation; delay highlights; cost variance explanation; QC summary; unusual consumption flags; draft notes; downtime trend explanation; extract tech data from uploads |
| **BOM suggestions** | AI BOM → **DRAFT only** until technical verify + `bom:approve` |
| **Tests** | AI BOM cannot become APPROVED without human approve endpoint |

---

### F-AI-07 — Rental AI assistance

| Field | Spec |
|-------|------|
| **Capabilities** | Find suitable equipment (via tools); explain conflicts; suggest alternatives/dates; summarize contracts; profitability narrative; draft quote text; maintenance history summary; underutilized equipment |
| **Hard rule** | No independent reserve / dispatch / extend |
| **Tests** | Suggestion list only; booking create still requires rental API + permissions |

---

### F-AI-08 — Service AI assistance

| Field | Spec |
|-------|------|
| **Capabilities** | Voice note → structured **draft** report; grammar polish; prior complaint summary; extract equipment from docs; suggest existing checklists; draft job descriptions; customer-friendly completion text |
| **Hard rule** | Engineer verifies before submit; AI must not diagnose safety-critical faults or approve technical work |
| **Tests** | Complete job still requires engineer confirmation workflow |

---

### F-AI-09 — Document reading & extraction → draft only

| Field | Spec |
|-------|------|
| **Module** | AI + Documents + target modules |
| **UI** | Assistant Docs tab + side-by-side review (original | extracted | confidence) |
| **Backend** | Extend `AiDocumentService` — map extract → **draft DTO** for SO / vendor quote / vendor bill / equipment cert / service completion |
| **Supported files** | PDF, images, Excel, Word, scans (as provider allows) |
| **Output** | Highlight uncertain/missing; employee corrects; then populate **draft** |
| **Hard rule** | **Never** auto-post accounts or inventory from extraction |
| **Permissions** | Target module CREATE to accept draft |
| **Tests** | Confirm creates DRAFT sales order; stock unchanged; finance unposted |

**Example mappings:** Customer PO → SO draft; Vendor quotation → VendorQuote draft; Purchase invoice → vendor bill draft; Equipment certificate → equipment document; Service report → completion draft.

---

### F-AI-10 — Vendor quotation comparison

| Field | Spec |
|-------|------|
| **Module** | Purchase (RFQ phase) |
| **UI** | Upload N quotes → comparison grid |
| **Backend** | Extract + normalize lines; compute landed cost in **code**; AI narrates differences |
| **Output** | Spec/qty/rate/discount/GST/freight/delivery/payment/warranty/landed cost; highlight gaps |
| **Hard rule** | Purchase manager **selects** vendor |
| **Tests** | Comparison does not create PO; missing freight flagged |

---

### F-AI-11 — Finance narrative insights

| Field | Spec |
|-------|------|
| **Capabilities** | Explain reports; overdue AR summary; unusual expense flags; possible duplicate bills; monthly performance narrative; draft payment reminders |
| **Hard rule** | Never transfer money, approve payments, post journals, approve invoices, modify balances, change accounting rules (see `AI_SECURITY.md`) |
| **Tests** | Reminder is draft text only |

---

### F-AI-12 — HR explanations

| Field | Spec |
|-------|------|
| **Capabilities** | Explain own attendance/leave/payroll figures to authorized users |
| **Hard rule** | Salary/sensitive fields only if RBAC allows; AI tools must enforce same checks |
| **Tests** | Peer cannot query another’s salary via chat |

---

### F-AI-13 — Voice-to-text assistance

| Field | Spec |
|-------|------|
| **Modules** | CRM notes, production, maintenance, rental inspection, service reports |
| **UI** | Mic control on note fields (mobile-first) |
| **Backend** | Speech-to-text provider (optional); optional AI field mapping |
| **Languages** | English, Hindi, Gujarati where provider supports |
| **Output** | Editable text; user verifies before save |
| **Tests** | Save uses user-edited text; empty transcript does not wipe form |

---

### F-AI-14 — Report NL → configuration

| Field | Spec |
|-------|------|
| **Module** | Reports builder |
| **Backend** | Translate NL to **approved** report config JSON; execute via report APIs only |
| **Example** | “Monthly rental revenue by category last 6 months” |
| **Tests** | Reject requests that need unrestricted SQL |

---

### F-AI-15 — Management insights panel

| Field | Spec |
|-------|------|
| **UI** | `/insights` optional section |
| **Output** | Cards clearly labeled: **Verified fact** (DB aggregate) · **Rule alert** · **AI observation** |
| **Domains** | Mfg, Rental, Services, Finance examples from master §31 |
| **Tests** | Labels present; AI observation never auto-creates tasks without rule |

---

### F-AI-16 — Notification summary

| Field | Spec |
|-------|------|
| **Capability** | Summarize notification list for user |
| **Hard rule** | Must not auto-dismiss urgent/approval alerts |
| **Tests** | After summary, unread urgent remains unread |

---

### F-AI-17 — Approval document summary

| Field | Spec |
|-------|------|
| **UI** | “Summarize for review” on approval inbox item |
| **Output** | Narrative + links; Approve/Reject still human |
| **Tests** | Summarize endpoint cannot change status |

---

## 4. AI Administration & cost control

### F-AI-18 — AI settings (admin)

| Field | Spec |
|-------|------|
| **Roles** | SUPER_ADMIN / ADMIN |
| **UI** | `/settings/ai` |
| **Backend** | Secure settings service; secrets only in env / encrypted server store |
| **Features** | Enable/disable global AI; per-module; per-role; provider/model; usage & monthly budget limits; usage/error/latency views; extraction toggles; data access scopes; retention policies |
| **DB** | `AiSettings`, extend `AiUsageLog`; optional `AiBudget` |
| **Frontend** | Never receives `AI_API_KEY` |
| **Tests** | Module disabled → assist returns disabled; budget exceeded → friendly error, ERP continues |

**Avoid unnecessary calls:** Prefer rule-based calc/filter/stock/tax/workflow. Use AI for language, extraction, explanation.

---

## 5. Architecture (extend existing)

```
Web (panel / assist / extract UI)
        │  JWT
API AiModule
 ├── Chat / Search / Assist / Documents (existing)
 ├── Tools (RBAC Prisma queries) — extend tool catalog
 ├── Insights / Compare / Admin (new)
 └── LlmProvider (openai-compatible | disabled)
```

Async: long extractions and chat streaming must not block ERP HTTP request threads for other modules (queue or background job where appropriate).

---

## 6. Implementation priority (Phase C)

1. Harden context-aware chat + citations  
2. Extraction → draft population with review UI  
3. CRM/service/rental/mfg assist kinds  
4. Vendor quote compare (depends on RFQ models)  
5. Voice-to-text  
6. Insights + report NL  
7. Admin budget controls  

Phases A–B non-AI foundations should land first so AI only wraps real data APIs.

---

## 7. Acceptance

- `AI_ENABLED=false` → all transactional ERP paths work.  
- AI responses include record links when data exists; no fabricated document numbers.  
- AI never approves, posts, dispatches, pays, or sends external messages alone.  
- Failures show friendly errors; users continue in forms/lists.
