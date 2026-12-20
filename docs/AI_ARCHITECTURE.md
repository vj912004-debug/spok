# AI Architecture — Sumesh Petroleum ERP

**Related:** `AI_ASSISTANCE.md`, `AI_SECURITY.md`, `AI.md`

## Principles

1. Central NestJS `apps/api/src/ai` module — one assistant, one provider swap.
2. Frontend never holds API keys; credentials only in server settings / env.
3. When LLM is off, tools-only / disabled provider still answers from authorized ERP tools.
4. AI never posts inventory, finance, approvals, messages, or deletes.

## Components

| Layer | Path | Role |
|-------|------|------|
| Provider interface | `ai/providers/llm.types.ts` | `LLM_PROVIDER` token |
| OpenAI-compatible | `ai/providers/openai-compatible.provider.ts` | Optional LLM |
| Disabled | `ai/providers/disabled.provider.ts` | Always-safe fallback |
| Chat | `ai-chat.service.ts` | Conversations + system rules |
| Tools | `ai-tools.service.ts` | Permission-aware ERP lookups |
| Search | `ai-search.service.ts` | NL → filters + citations |
| Assist | `ai-assist.service.ts` | Form draft text / organize |
| Documents | `ai-document.service.ts` | Upload + extract draft JSON |
| Settings | `ai-settings.service.ts` | Admin config + usage |
| UI panel | `apps/web/.../ai-assistant-panel.tsx` | Sumesh AI Assistant |
| Form assist | `ai-assist-button.tsx` | Review-before-apply drafts |
| FAB | `floating-ai-button.tsx` | Always-available entry |

## HTTP API

- `GET /ai/status`
- `POST /ai/chat` (module, entityType, entityId, locale)
- `POST /ai/search`
- `POST /ai/assist`
- `POST /ai/documents` (multipart)
- `GET /ai/documents`
- `GET|POST /ai/settings` (admin)
- `GET /ai/usage` (admin)

## Data

Prisma: `AiConversation`, `AiMessage`, `AiUsageLog`, `AiDocumentAssist` (+ company AI settings keys).

## Extending safely

1. Add tools in `AiToolsService` with permission checks.
2. Add assist kinds in DTO + `AiAssistService` (draft only).
3. Never expose raw SQL or unscoped Prisma to the model.
