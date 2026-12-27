# FleetX Design System (`DESIGN.md`)

> FleetX 3.0 visual identity, token system, UX heuristics, component rules, motion guidelines, and accessibility standards. Synthesizes enterprise product precision inspired by Linear and Stripe design documentation with a disciplined light-first operational identity — without copying another brand.

---

## 1. Visual Direction & Art Direction Read

- **Product kind:** Enterprise Fleet & Logistics Operations Control Tower (multi-page SaaS web app + mobile Driver PWA).
- **Audience:** Fleet managers, dispatchers, maintenance leads, finance controllers, operations directors, and field drivers.
- **Visual character:** Quiet, authoritative, high-clarity light-first operational workspace. Hierarchy comes from cool blue-tinted neutral surfaces, crisp hairline borders, restrained deep navy emphasis, generous breathing room, and tabular numeric precision — never decorative noise, gradients, or glassmorphism.
- **Design dials (adapted from `design-taste-frontend`):**
  - `DESIGN_VARIANCE`: `3` (strict enterprise symmetry and scannability for dense tables/KPIs)
  - `MOTION_INTENSITY`: `4` (subtle, fast, purposeful confirmation & orientation motion)
  - `VISUAL_DENSITY`: `6` (balanced enterprise density with toggleable compact table mode)

---

## 2. Color Token System (Cool Blue-Tinted Neutrals)

| Role | Token | Value | Usage |
|---|---|---|---|
| Brand Primary | `--brand-primary` | `#172B4D` | Primary actions, active nav accent, brand mark, selected state |
| Brand Hover | `--color-brand-hover` | `#10203A` | Hover state for primary buttons |
| Brand Soft | `--color-brand-soft` | `#EEF2F7` | Active nav background, selected table/card tint |
| Primary Text | `--text-primary` | `#17191C` | Headings, primary data values, interactive labels |
| Secondary Text | `--text-secondary` | `#646E7D` | Descriptions, metadata, table subtitles |
| Muted Text | `--text-muted` | `#8F98A6` | Tertiary hints, timestamps, empty placeholders |
| Canvas / Background | `--bg-secondary` | `#F8F9FB` | App workspace background |
| Surface | `--bg-surface` | `#FFFFFF` | Cards, dialogs, header, sidebar, tables |
| Subtle Surface | `--fx-surface-subtle` | `#F4F6F9` | Table headers, inset summaries, metric tiles |
| Hover Surface | `--fx-surface-hover` | `#EEF2F6` | Interactive row/menu hover |
| Border Subtle | `--border-color` | `#E6EAF0` | Card hairlines, inputs, layout dividers |
| Border Strong | `--fx-border-strong` | `#CBD2DC` | Hover borders, checkboxes, active outlines |
| Focus Ring | `--fx-focus-ring` | `rgba(23, 43, 77, 0.22)` | Visible keyboard focus indicator |
| Success | `--fx-success` | `#1D5C43` (tint `#F0F7F4`, border `#D4E8DF`) | Available, Delivered, Completed, verified states |
| Warning | `--fx-warning` | `#85520A` (tint `#FAF5EB`, border `#EDE0C6`) | Idle, Maintenance, In Progress, expiring alerts |
| Error / Destructive | `--fx-error` | `#8F2424` (tint `#FBF2F2`, border `#EDD5D5`) | Delayed, Overdue, Critical, destructive actions |
| Informational | `--fx-info` | `#172B4D` (tint `#EEF2F7`, border `#D7E0EC`) | In Transit, Active, simulated mode labels |

### Strict Color Restrictions
- Light-first only; no arbitrary dark sections or decorative gradients.
- One hue per semantic color role — no rainbow tags, no multicolor icon boxes.
- Text on colored surfaces must maintain WCAG AA contrast (`>= 4.5:1` for body text, `>= 3:1` for large text/controls).

---

## 3. Typography System (Strictly Two Families)

| Family | Token | Role |
|---|---|---|
| **Geist** | `--font-heading` (`font-heading`) | Headings, page titles, nav items, buttons, KPI numbers, card titles, table headers |
| **Inter Tight** | `--font-sans` (`font-sans`) | Body copy, descriptions, table cells, form labels, helper text, metadata |

*(Note: `--font-mono` maps intentionally to `Inter Tight` so no third font family enters the bundle.)*

### Scale & Hierarchy
- **Page Title (`h1`):** `22px`, `font-semibold`, `tracking-[-0.02em]`, `leading-[1.2]` (tight headline line-height).
- **Card / Section Title (`h3`):** `14px`, `font-semibold`, `tracking-[-0.01em]`, `leading-[1.35]`.
- **KPI Value:** `22px`, `font-semibold`, `tracking-[-0.025em]`, `leading-none`, `tabular-nums`.
- **Body / Table Text:** `13px`, `font-normal` (regular weight), `leading-[1.5]`.
- **Form Labels:** `12.5px`, `font-medium`, persistent above inputs (never placeholder-only).
- **Table Headers & Captions:** `11.5px`–`12px`, sentence case (no forced ALL-CAPS labels).
- **Numeric Values:** Always `tabular-nums` and right-aligned inside numeric table columns (`text-right`).

---

## 4. Spacing Rhythm & Elevation

- **Base spacing grid:** `4px` increment (`gap-1` 4px, `gap-2` 8px, `gap-3` 12px, `gap-4` 16px, `gap-5` 20px, `gap-6` 24px).
- **Page padding:** `px-4 py-5` (mobile), `lg:px-6 lg:py-6` (desktop); max readable content width `1440px` (`1600px` for Live Fleet map).
- **Border radius:** `rounded-md` (`6px`) for inputs/buttons/dropdowns, `rounded-lg` (`8px`) for cards/dialogs, `rounded-full` for avatars and FAB triggers.
- **Layered elevation shadows:**
  - `--fx-shadow-xs`: `0 1px 2px rgba(15, 23, 42, 0.03)` (resting cards/surfaces)
  - `--fx-shadow-sm`: `0 2px 6px -1px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)` (hover lift)
  - `--fx-shadow-md`: `0 10px 28px -10px rgba(23, 25, 28, 0.16), 0 2px 6px rgba(15, 23, 42, 0.04)` (dropdowns, popovers)
  - `--fx-shadow-lg`: `0 18px 42px -14px rgba(15, 23, 42, 0.22), 0 4px 12px rgba(15, 23, 42, 0.06)` (dialogs, overlays)

---

## 5. UX & Practical UI Rules Applied

### Practical UI Standards
1. Left-align long prose, descriptions, labels, and text columns.
2. Right-align numerical table columns (`tabular-nums`).
3. Maintain balanced button padding and descriptive action verbs (`Create shipment`, `Save changes`, `Archive vehicle`).
4. Spatially separate destructive actions (`Cancel` left, `Delete` / `Archive` / `Reset` separated on the right with subtle hairline header border in `ConfirmDialog`).
5. Sentence case across navigation, headings, buttons, badges, and notification categories.
6. Persistent visible `<Label>` on every form control; placeholders only offer example hints.
7. Every meaningful empty state explains what is missing and supplies a clear next-step CTA.
8. More space above major sections/headings than below.

### Psychological Design Heuristics Applied
- **Aesthetic-usability & Law of similarity:** Unified tokens across all 30+ desktop and 8 Driver PWA routes.
- **Von Restorff & Zeigarnik effects:** Semantic badges highlight Delayed/Critical items; Control Tower & Dashboard emphasize pending work orders and unassigned orders.
- **Goal-gradient & Uniform connectedness:** Connected 6-step shipment lifecycle progress bar on `/shipments/[id]`.
- **Tesler's law, Default effect & Occam's razor:** Safe defaults (empty new organizations, auto-generated slugs, sensible capacities) with advanced filters tucked into dropdowns/tabs (**Progressive disclosure**).
- **Recognition over recall & Paradox of the active user:** Persistent command palette (`Ctrl+K`), saved views, recently viewed links, contextual helper text.
- **Peak-end rule:** Tasteful milestone feedback (`SuccessCheck` + `TextStateSwap` on saves; restrained confetti strictly on major completions: shipment delivery and new organization workspace creation).

---

## 6. Motion & Micro-Interaction Tokens

Wrapped globally in `<MotionConfig reducedMotion="user">` and backed by CSS `@media (prefers-reduced-motion: reduce)`:

- **Curves:** `--fx-ease-enter: cubic-bezier(0.22, 1, 0.36, 1)`, `--fx-ease-move: cubic-bezier(0.25, 1, 0.5, 1)`, `--fx-ease-press: cubic-bezier(0.25, 0.46, 0.45, 0.94)`.
- **Durations:**
  - Button press/hover: `120–180ms`
  - Icon swap: `150–200ms`
  - Dropdown/popover morph: `180–220ms`
  - Dialog/panel: `200–260ms`
  - Toast progress/dismiss: `260ms` (4s auto-dismiss)
  - Number pop-in: `650ms`
  - Milestone success check: `520ms`
  - Heading reveal: `420ms`
- **Restraint rules:** Zero blinking/pulsing dots, zero infinite decorative card animations, mouse-only 3D tilt/avatar hover gating, fast non-staggered exits (`120ms`).
- **Confetti discipline:** Reserved strictly for **exceptional milestones** (completing shipment delivery to `Delivered`, launching a new organization workspace) — never ordinary CRUD saves.

---

## 7. Responsive & Accessibility Contract

- **Desktop (`1440px+`):** Fixed non-scrolling left sidebar (`236px` expanded / `68px` collapsed), scrollable right `<main>`, full KPI grids, horizontal data tables.
- **Tablet (`~768px`):** Adaptive grids, accessible topbar organization switcher, scrollable tables, zero overlap.
- **Mobile (`390px`):** Collapsible drawer navigation, stacked forms/dialogs, touch-friendly controls, zero horizontal page overflow.
- **Accessibility (WCAG 2.2 AA target):** Semantic HTML (`main`, `nav`, `header`, `ol`), skip link (`Skip to main content`), visible focus rings (`focus-visible:ring-2`), accessible names matching visible labels (`label-content-name-mismatch` clean), `role="alert"` validation errors, keyboard-navigable rows/menus/dialogs, reduced-motion compliance.

---

## 8. Frontend-Only Simulation Boundary

FleetX 3.0 runs strictly in the browser (`localStorage` key `fleetx-multitenant-v3`, `fleetx-favorites-v1`). Organization isolation, role switches, and live tracking coordinates are **simulated client-side demonstrations** — never claim server-side security or live GPS connectivity.
