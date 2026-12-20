# SUMESH ONE — Design System

**Product:** SUMESH ONE — Intelligent Business Workspace  
**Company:** Sumesh Petroleum Pvt. Ltd.  
**Updated:** 2026-12-12  
**Status:** Phase 0 — approved tokens & component plan (implementation gated)

---

## 1. Product identity

| Attribute | Value |
|-----------|--------|
| Brand | Sumesh Petroleum |
| Product | SUMESH ONE |
| Tagline | Intelligent Business Workspace |
| Personality | Industrial · Precise · Calm · Premium · Productive |
| Anti-patterns | Generic admin templates · purple-glow SaaS · overcrowded KPI walls · fake charts |

Inspiration principles only (do not copy UIs): Linear clarity, Notion density control, Stripe financial trust, Apple focus hierarchy, enterprise ERP information density.

---

## 2. As-built vs target

| Area | Current (`apps/web`) | SUMESH ONE target |
|------|----------------------|-------------------|
| Navy | `#123a6d` / `#0b2749` | `#10243A` / `#0B1728` |
| Accent | `#2f6fed` | Petroleum teal `#087F8C` + electric blue `#2563EB` |
| Surface | `#f4f6f9` | `#F5F7FA` |
| Text | `#1a2332` / `#5b677a` | `#172033` / `#64748B` |
| Border | `#d7dee8` | `#E2E8F0` |
| Fonts | IBM Plex Sans + Source Sans 3 | Inter **or** Manrope (pick one; Inter recommended for ERP density) |
| Dark mode | Partial / absent | Full semantic dark tokens |
| Density | Single | Comfortable + Compact |
| Vertical accents | Weak | Emerald / Amber / Violet / Blue / Teal |

**Migration rule:** Remap CSS variables in `globals.css`; keep component class contracts (`var(--navy)`, etc.) where possible to avoid rewriting every page.

---

## 3. Colour tokens

### Core (light)

```css
:root {
  --navy: #10243A;              /* deep industrial navy */
  --navy-deep: #0B1728;         /* midnight */
  --teal: #087F8C;              /* petroleum teal / AI */
  --blue: #2563EB;              /* electric blue / finance */
  --workspace: #F5F7FA;
  --surface: #FFFFFF;
  --ink: #172033;
  --ink-muted: #64748B;
  --ink-faint: #94A3B8;
  --border: #E2E8F0;
  --navy-soft: color-mix(in srgb, var(--navy) 15%, transparent);
  --teal-soft: color-mix(in srgb, var(--teal) 14%, transparent);
}
```

### Vertical accents

| Vertical | Token | Suggested |
|----------|-------|-----------|
| Manufacturing | `--accent-mfg` | Emerald `#059669` |
| Rental | `--accent-rental` | Amber `#D97706` |
| Service | `--accent-service` | Violet `#7C3AED` |
| Finance | `--accent-finance` | `#2563EB` |
| AI | `--accent-ai` | `#087F8C` |

Use as left border, chip, or icon tint — not full-card backgrounds.

### Status

| Status | Colour |
|--------|--------|
| Success | `#16A34A` |
| Warning | `#D97706` |
| Error | `#DC2626` |
| Info | `#2563EB` |
| Draft | `#94A3B8` |
| Pending approval | `#7C3AED` |

### Dark mode (`[data-theme="dark"]`)

Map surfaces to midnight navy stack; keep semantic status hues; ensure WCAG AA for text on surfaces.

---

## 4. Typography

| Role | Spec |
|------|------|
| Family | Inter (preferred) or Manrope |
| Page title | 20–24px / semibold |
| Section title | 14–16px / semibold |
| Body | 14px / regular |
| Table | 13px comfortable · 12px compact |
| Meta / label | 12px muted |
| Money | `font-variant-numeric: tabular-nums` |

---

## 5. Spacing, radius, elevation

| Token | Value |
|-------|--------|
| Space scale | 4 / 8 / 12 / 16 / 24 / 32 |
| Radius control | 6–8px |
| Radius card | 10–12px |
| Shadow | 0–1 subtle only (modals/dropdowns) |
| Sidebar width | 16rem · collapsed 4.5rem |
| Topbar height | 3.5–4rem |
| Density comfortable | row h ~44px |
| Density compact | row h ~36px |

---

## 6. Layout architecture

```
┌──────── Sidebar ────────┬──────── Topbar ─────────────────────────┐
│ Logo · SUMESH ONE       │ Breadcrumb · Search · Quick Create      │
│ Vertical switcher       │ Vertical · Branch · FY · Approvals      │
│ Module groups           │ Notifications · AI · Profile            │
│ Favourites · Recent     ├─────────────────────────────────────────┤
│ Settings                │ Page header · actions · filters         │
│                         │ Main content          │ AI panel (opt)  │
└─────────────────────────┴───────────────────────┴─────────────────┘
```

Existing: `app-shell.tsx`, `sidebar.tsx`, `topbar.tsx`, `command-palette.tsx`, `ai-assistant-panel.tsx` — evolve, do not replace wholesale.

---

## 7. Component inventory

### Foundations
Button · Input · Textarea · Select/Combobox · Checkbox · Radio · Switch · Badge · Toast · Modal · Drawer · Tabs · Tooltip · Skeleton · EmptyState

### ERP composites
`FormShell` · `FormSection` · `FormField` · `MasterSelect` (Quick Add) · `DataTable` · `SavedViews` · `WorkflowStepper` · `RecordHeader` · `KpiCard` · `PageHeader` · `ApprovalPreview` · `SplitDocumentViewer` (AI extract)

### Domain
Fleet calendar · Pipeline Kanban · Machine 360 header · Quotation split builder

---

## 8. Motion

Allowed: sidebar width transition · panel slide · modal fade · skeleton pulse · progress bars.  
Forbidden: large parallax, bouncing cards, continuous decorative motion.  
Respect `prefers-reduced-motion`.

---

## 9. Accessibility

- Visible focus rings (navy/teal).  
- Labels on all controls.  
- Contrast AA.  
- Keyboard: Cmd/Ctrl+K, Esc closes, table/row actions.  
- Touch targets ≥ 44px on mobile/field screens.

---

## 10. Implementation order (after Phase 0 approval)

1. Remap `globals.css` tokens + Inter/Manrope + dark theme attribute.  
2. Update shell branding to **SUMESH ONE**.  
3. Density preference (UserPreference / local).  
4. Vertical accent chips on nav + dashboards.  
5. Standardize `PageHeader` + `RecordHeader` + table density.  
6. Quotation split preview; AI panel polish.  
7. Dark mode toggle in profile.

Do not restyle every list page in one pass if shell + tokens already lift the product identity.
