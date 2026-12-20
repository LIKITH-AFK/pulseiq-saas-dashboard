# PulseIQ — UI/UX Design System & Screen Specification

> Deliverable 4: Design tokens, typography, component standards, accessibility guidelines, and key screen layouts. (Pairs directly with `src/app/globals.css` and `src/components/ui/*`.)

---

## 1. Visual Identity & Color Tokens

PulseIQ uses a crisp, high-contrast modern SaaS palette inspired by Stripe Dashboard, Linear, and Vercel, supporting seamless **Light** and **Dark** themes via CSS custom properties.

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--background` | `#f8fafc` (slate-50) | `#090d16` | Page canvas |
| `--card` | `#ffffff` | `#0f172a` (slate-900) | Cards, panels, modals, sidebar |
| `--foreground` | `#0f172a` (slate-900) | `#f1f5f9` (slate-100) | Primary text |
| `--muted-foreground` | `#64748b` (slate-500) | `#94a3b8` (slate-400) | Labels, subtitles, metadata |
| `--primary` | `#4f46e5` (indigo-600) | `#6366f1` (indigo-500) | Primary CTAs, active states, AI brand |
| `--accent` | `#eef2ff` (indigo-50) | `#1e1b4b` (indigo-950) | Active nav pill, AI callout backgrounds |
| `--border` | `#e2e8f0` (slate-200) | `#1e293b` (slate-800) | Hairline borders & dividers |
| `--destructive` | `#e11d48` (rose-600) | `#f43f5e` (rose-500) | Destructive actions, errors |

### Semantic Status Palette
- **Success / Active / Positive Delta:** Emerald (`#10b981`)
- **Warning / At Risk:** Amber (`#f59e0b`)
- **Danger / Churned / Negative Delta:** Rose (`#ef4444`)
- **Info / Trial:** Sky (`#0ea5e9`)

---

## 2. Typography Scale

- **Display & UI Sans:** `Plus Jakarta Sans` (`--font-jakarta`), loaded via `next/font/google` with `display: "swap"`.
- **Monospace & Metrics:** `JetBrains Mono` (`--font-jetbrains`) for API keys, IDs, and code references.
- **Numeric Precision:** `tabular-nums` applied to all KPI figures, revenue tables, and chart tooltips to prevent layout jitter.

| Element | Size | Weight | Line Height |
| :--- | :--- | :--- | :--- |
| Hero Headline | `36px` / `60px` (sm+) | 700 | `1.1` |
| Page Title (`h1`) | `24px` (`1.5rem`) | 700 | `1.25` |
| Card Title (`h3`) | `16px` (`1rem`) | 600 | `1.25` |
| KPI Value | `26px` (`1.625rem`) | 700 | `1.1` |
| Body / Table Cell | `14px` (`0.875rem`) | 400–500 | `1.5` |
| Caption / Badge | `11–12px` | 500–600 | `1.3` |

---

## 3. Spacing, Radius & Elevation

- **Base Grid:** `4px` Tailwind spacing scale (`gap-4` = 16px, `gap-6` = 24px, card padding `p-5` = 20px).
- **Border Radius:** `rounded-xl` (`12px`) for cards & drawers, `rounded-lg` (`8px`) for buttons/inputs, `rounded-full` for badges/pills.
- **Elevation:** Subtle `1px` borders with minimal soft shadows (`0 1px 2px rgba(15,23,42,0.04)`) to keep visual hierarchy clean in both light and dark modes.

---

## 4. Reusable Component Library (`src/components/ui/*`)

- `Button` — Variants: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`; sizes: `sm`, `default`, `lg`, `icon`.
- `Card` — Modular `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`.
- `Badge` — Semantic pills (`default`, `secondary`, `outline`, `success`, `warning`, `danger`, `info`).
- `Input`, `Textarea`, `Label` — Consistent accessible form controls with focus rings and `aria-invalid` states.
- `Dialog` — Accessible Radix modal with backdrop blur, focus trap, and Escape close.
- `Tabs`, `Switch`, `Popover`, `DropdownMenu`, `Skeleton`, `Separator`.

---

## 5. Responsive Breakpoints & Key Screens

- **Mobile (`< 640px`):** Single-column KPI cards, slide-over hamburger navigation drawer, horizontally scrollable data tables, stacked chat composer.
- **Tablet (`640px – 1023px`):** 2-column KPI grid, responsive chart containers, compact header search trigger.
- **Desktop (`≥ 1024px`):** Collapsible persistent sidebar (`256px` / `72px`), 4-column KPI row, 12-column asymmetric chart & watchlist grids, max content container `1440px`.

### Key Screens Wireframe Inventory
1. **Landing Page (`/`):** Top sticky nav, Hero + live preview card, 6-card feature grid, architecture flow panel, 3-tier pricing cards, footer.
2. **Auth Split-Screen (`/login`, `/register`):** Form + validation + one-click Demo Role cards on left; dark indigo product narrative on right.
3. **Executive Overview (`/dashboard`):** Date range tabs, AI Brief banner, 4 KPI sparkline cards, 8/4 Revenue Area & Plan Donut charts, 7/5 Watchlist & Activity feed.
4. **Customers Explorer (`/dashboard/customers`):** 4 summary cards, search/filter toolbar, sortable 8-column paginated table, slide-over detail drawer with AI health brief, create/edit modal.
5. **Growth & Cohorts (`/dashboard/analytics`):** 4 unit-economics KPIs, Channel Attribution BarChart, AI Usage & Latency LineChart, Retention Cohort Heatmap, Feature Adoption bars.
6. **AI Revenue Copilot (`/dashboard/ai-assistant`):** Full-height chat viewport with suggested prompts, streaming SSE tokens, safe Markdown tables, copy/regenerate/stop controls.
7. **Team & RBAC (`/dashboard/team`):** Member directory with Admin role dropdowns, Invite Modal, Backend Permissions Matrix.
8. **Settings & API Keys (`/dashboard/settings`):** AI Provider status, workspace metadata, notification switches, appearance toggles, masked API key lifecycle.

---

## 6. Accessibility Checklist (WCAG 2.1 AA)

- Skip-to-content link targeting `<main id="main-content">`.
- Semantic landmarks (`<header>`, `<nav>`, `<aside>`, `<main>`, `<footer>`).
- Keyboard-accessible modals, dropdowns, tabs, and `Ctrl+K` command palette.
- Explicit `aria-label` on all icon-only buttons, selects, and search inputs.
- Visible `focus-visible:ring-2` indicators on every interactive element.
- High-contrast text and status badges tested in both light and dark modes.
