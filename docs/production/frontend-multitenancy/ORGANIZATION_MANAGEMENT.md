# Organization Management & Simulated Roles

> **Scope Statement:** This implementation provides simulated frontend organization isolation and browser-based data persistence. It does not provide real backend security, server-side authentication, shared cloud storage, or production multi-tenancy.

## Routes & Components

- **Route:** `/organizations` (`src/app/(app)/organizations/page.tsx`)
- **Dialog Component:** `src/components/organizations/organization-form-dialog.tsx`
- **Member Management Panel:** `src/components/organizations/organization-members-panel.tsx`
- **Global Switcher:** Top navigation header inside `src/components/layout/app-shell.tsx`

## Capabilities Implemented

1. **Organization Directory**
   - Lists active and archived organizations with vehicle count, shipment count, member count, industry, location, slug, status badge, and creation date.
   - Search by name, slug, industry, city, or state; filter by Active / Archived / All.
2. **Create & Edit Workflows**
   - Auto-generates URL-safe slugs from organization name until manually edited.
   - Validates all 11 fields via `organizationInputSchema` and prevents duplicate slugs across organizations.
   - New organizations start empty (0 vehicles, 0 shipments) unless the user explicitly enables `"Load optional sample vehicles and shipments"` or clicks `"Load sample dataset"` later in the organization panel.
3. **Archive & Restore**
   - Requires confirmation via `<ConfirmDialog />`.
   - Prevents archiving the last active organization; if archiving the currently selected organization, switches cleanly to an active fallback (`ORG-DEMO` first).
4. **Simulated Membership & Role Management**
   - Supports all 9 `EnterpriseRole` values (`Super Administrator`, `Organization Administrator`, `Fleet Manager`, `Dispatcher`, `Driver`, `Maintenance Manager`, `Finance Manager`, `Customer`, `Read-only Auditor`).
   - Allows adding demo members (unique email per organization), editing details, inline role updates, Active/Inactive status toggles, searching, filtering by role, and removing members.
   - Neutral `"Demo Access · Simulated Roles"` badges communicate that permissions are UI previews rather than server security.
