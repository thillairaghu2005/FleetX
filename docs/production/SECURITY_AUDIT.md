# FleetX — Application Security Audit & Remediation

## 1. Vulnerabilities Identified During Source Audit

1. **Stored/Reflected HTML Injection Risk in Generated Downloads (Fixed):**
   - *Location:* `downloadPodReceipt()` (`src/components/pod/pod-capture-dialog.tsx`) and `downloadGstInvoice()` (`src/app/(app)/customer-portal/page.tsx`).
   - *Risk:* User-controlled strings (`receiverName`, `remarks`, `customerName`) were interpolated directly into downloadable `.html` documents without HTML entity escaping.
   - *Fix:* Added `escapeHtml()` and `isSafeImageDataUrl()` in `src/lib/security/sanitize.ts` and applied them to all interpolated fields.

2. **CSV Formula Injection Risk (Fixed):**
   - *Location:* `exportToCsv()` (`src/lib/csv.ts`).
   - *Risk:* Cell values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` could execute spreadsheet formulas when opened in Excel.
   - *Fix:* Added `sanitizeCsvCell()` prefix escaping (`'`) before CSV serialization.

3. **Unrestricted File Uploads (Fixed):**
   - *Location:* POD delivery photo upload and Vehicles CSV import.
   - *Fix:* Added `validateUploadFile()` enforcing MIME allowlists, extension checks, non-empty check, and size caps (`5 MB` images, `2 MB` CSV).

4. **Missing HTTP Security Headers & CSP (Fixed):**
   - *Location:* `next.config.ts`.
   - *Fix:* Added `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, disabled `X-Powered-By`, and added Content Security Policy.

5. **Client-Side Only Authorization Boundary (Documented Explicitly):**
   - *Location:* Role switcher in `AppShell` and `Settings`.
   - *Limitation:* UI role switching is strictly a visual preview. `src/lib/auth/permissions.ts` defines the 9-role permission matrix (`Super Administrator` .. `Read-only Auditor`) and exports `AUTHORIZATION_BOUNDARY_NOTE` clarifying that true security requires backend token verification and server-side RBAC enforcement.

6. **Secret Hygiene:**
   - Audited codebase for hardcoded secrets/API keys: **0 secrets found**. Added `.env.example` and Zod-validated `src/lib/env.ts`.
