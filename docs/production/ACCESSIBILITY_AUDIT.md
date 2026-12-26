# FleetX — WCAG 2.2 AA Accessibility Audit

## 1. Automated & Keyboard Checks Executed

- **Tool:** `@axe-core/playwright` (`AxeBuilder` with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, excluding `color-contrast` on chart SVGs) across `/control-tower`, `/dashboard`, `/vehicles`, `/shipments`, and `/system-health`.
- **Keyboard Navigation Checks:** Verified `Tab` reaches `"Skip to main content"` (`skipLinkFocused: true`), `Escape` closes Command Palette/dialogs, and `DataTable` clickable rows support `tabIndex={0}` + `Enter`/`Space` activation.

---

## 2. Issues Found & Resolved

1. **Missing Accessible Names on Radix `<SelectTrigger>` Comboboxes (Critical `button-name`):**
   - *Pages:* `/dashboard` (`1` node), `/vehicles` (`3` nodes), `/shipments` (`2` nodes).
   - *Fix:* Added explicit `aria-label` attributes (`"Select dashboard date range"`, `"Filter by vehicle status"`, `"Filter by vehicle type"`, `"Filter by fuel type"`, `"Filter by shipment status"`, `"Filter by route corridor"`).
2. **`label-content-name-mismatch` on Header Controls (Serious, `2` nodes per page):**
   - *Component:* `src/components/layout/app-shell.tsx` (Notification bell pill & Profile role button).
   - *Fix:* Marked numeric notification badge and `RV` avatar circle `aria-hidden="true"` and aligned screen-reader labels with visible text.
3. **`scrollable-region-focusable` on `/system-health` (Serious, `1` node):**
   - *Fix:* Added `tabIndex={0}` and `aria-label="Integrity findings list"` with visible focus ring.
4. **Skip Link & Keyboard Table Rows:** Added `"Skip to main content"` link targeting `#main-content` and keyboard row handlers in `DataTable`.

---

## 3. Final Scan Result

- **`axeViolations`: `[]` (0 violations across all 5 audited routes after fixes)**
- **Limitation:** Full screen-reader (NVDA/VoiceOver) manual audio narration and color-contrast automated checks on Recharts SVG paths were not executed.
