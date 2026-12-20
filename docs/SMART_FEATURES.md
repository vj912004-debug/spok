# Smart Features (AI-independent) — Sumesh Petroleum ERP

Smart usability must work with **AI disabled**.

## Implemented foundations

| Feature | Location | Notes |
|---------|----------|-------|
| FormShell / fields / tabs | `components/forms/*` | Sticky actions, sections |
| MasterSelect | `master-select.tsx` | Searchable masters |
| AutofillSelect | `smart/autofill-select.tsx` | Wire per form as needed |
| Form drafts API | `POST/GET/DELETE /workspace/drafts` | Hook: `hooks/use-form-draft.ts` |
| Global search ⌘K | `command-palette.tsx` + `/search` | Non-AI |
| Quick Create | `quick-create.tsx` | Permission-filtered |
| Sidebar search + favourites | `sidebar.tsx` | ★ → `/workspace/favourites` |
| Remember sidebar | `localStorage sumesh_sidebar_collapsed` | |
| Workspace | `/workspace` | Tasks, favs, drafts |
| Approvals inbox | `/approvals` | |
| Notifications | `/notifications` | |
| Workflow stepper | `workflow-stepper.tsx` | Customer 360; expand to SO/PO |
| Customer / Product detail | `/customers/[id]`, `/products/[id]` | |
| Rental calendar | `/rental-calendar` | |
| Operator / field UIs | `/production/operator`, `/services/field` | |
| UI prefs | `/preferences/ui` | Simple/Advanced + locale in Settings |
| Help | `/help` | |

## Planned / partial

- Universal DataTable + saved views adoption
- Equipment 360 detail page
- Excel import
- Barcode scan UI
- One-click conversions everywhere
- Full i18n catalog on every string
