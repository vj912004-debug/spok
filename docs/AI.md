# AI Assistant layer

Optional add-on for Sumesh Petroleum ERP. The ERP remains the system of record; AI only assists employees.

**Full specifications:**

| Doc | Contents |
|-----|----------|
| [`AI_ASSISTANCE.md`](./AI_ASSISTANCE.md) | Features, tools, extraction→draft, admin, phases |
| [`AI_SECURITY.md`](./AI_SECURITY.md) | Prohibitions, RBAC, injection, secrets, budgets |
| [`SMART_AUTOMATION.md`](./SMART_AUTOMATION.md) | Non-AI automation (use this for calculations/workflows) |
| [`USER_EXPERIENCE.md`](./USER_EXPERIENCE.md) | Forms, search, dashboards (AI is optional on top) |

## Principles

- No autonomous create/approve/send/delete of business records.
- All answers and drafts are filtered by the logged-in user’s RBAC permissions.
- LLM credentials live only in API environment variables.
- If `AI_ENABLED` is false or the provider is down, ERP modules continue normally (tools-only / template fallbacks).

## Architecture

| Piece | Location |
|-------|----------|
| Prisma models | `AiConversation`, `AiMessage`, `AiUsageLog`, `AiDocumentAssist` |
| Nest module | `apps/api/src/ai/` |
| LLM provider | Replaceable via `LLM_PROVIDER` (`openai-compatible` or `disabled`) |
| Tools | `AiToolsService` — permission-aware Prisma queries |
| UI | Topbar sparkles icon → right panel; optional AI search toggle; form `AI Assist` buttons |

## Provider swap

Set `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY` to any OpenAI-compatible chat-completions endpoint. No ERP module code changes required.

## Safety

The assistant must not:

- Create purchase orders
- Approve invoices or run payments
- Send email/WhatsApp without explicit user action in the existing messaging flows
- Bypass module permissions
- Reserve/dispatch rental equipment, post stock, or change salaries/permissions

See `AI_SECURITY.md` for the complete control list and test checklist.
