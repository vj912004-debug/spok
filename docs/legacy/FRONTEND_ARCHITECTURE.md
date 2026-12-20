# Frontend architecture

## Stack

Next.js App Router (`apps/web`), Tailwind 4, Lucide, live Nest API via `@/lib/api`.

## Smart layer

| Concern | Location |
|---------|----------|
| Command palette | `components/search/command-palette.tsx` |
| Quick create | `components/smart/quick-create.tsx` |
| Next actions | `components/smart/next-actions.tsx` |
| Risk derivation | `lib/derive-risks.ts` |
| Recent records | `lib/recent-records.ts` |
| Form drafts hook | `hooks/use-form-draft.ts` (wire per form) |
| AI panel | `components/ai/*` |

## Workspaces (selected)

| Route | ID |
|-------|-----|
| `/executive` | WS001 |
| `/workspace` | WS002 |
| `/priorities` | WS003 |
| `/approvals` | WS004 |
| `/risk-radar` | WS005 |
| `/intelligence` | WS006 |
| `/automations` | WS007 |
| `/document-intelligence` | WS008 |
| `/challans` | WS018 |

Full map: `WORKSPACE_REGISTRY.md`.
