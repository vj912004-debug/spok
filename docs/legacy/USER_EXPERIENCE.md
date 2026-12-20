# User Experience — Sumesh Petroleum ERP

> **Canonical visual identity:** `docs/DESIGN_SYSTEM.md` (SUMESH ONE) · `docs/UI_UX_GUIDELINES.md`  
> Behavioural UX below remains valid; colours/fonts/shell branding follow the design system when Phase 1 UI is approved.

## Goals

Easy to learn, navigate, and operate for non-technical employees. Reduce typing, clicks, and mistakes.

## Shell

- Collapsible navy sidebar with module search and favourites
- Mobile drawer navigation
- Topbar: breadcrumbs, ⌘K search, Quick Create, Sumesh AI, notifications
- Floating Sumesh AI button (does not block work)
- Sticky form actions inside content (not offset by sidebar width)

## Forms

- Consistent labels, required markers, MasterSelect
- Simple / Advanced preference (Settings → My experience)
- Draft autosave via workspace API where hooked
- AI Assist = reviewable draft only; never auto-submit

## Tables

- `.erp-table-wrap` horizontal scroll
- Server pagination on list APIs

## Errors

Prefer employee language (e.g. “Select a customer before saving”) over raw validation codes. Expand as APIs return structured field errors.

## Accessibility

Focus rings on controls, Escape closes modals, aria-labels on icon buttons.
