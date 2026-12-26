# FleetX — Deployment & Operations Guide

## 1. Environment Configuration

Copy `.env.example` to `.env.local` (development) or configure platform secrets in your hosting provider (Vercel / Docker / Node server):

- `NEXT_PUBLIC_APP_ENV`: `development` | `staging` | `production`
- `NEXT_PUBLIC_DATA_MODE`: `demo` (default) | `api`
- `NEXT_PUBLIC_API_BASE_URL`: Required when `NEXT_PUBLIC_DATA_MODE=api`
- `NEXT_PUBLIC_REALTIME_PROVIDER`: `mock` (default) | `websocket` | `sse`
- `NEXT_PUBLIC_REALTIME_WS_URL` / `NEXT_PUBLIC_REALTIME_SSE_URL`: External stream URL when not using `mock`

Never prefix database credentials (`DATABASE_URL`), auth secrets (`AUTH_SECRET`), or webhook HMAC keys with `NEXT_PUBLIC_`.

---

## 2. Security Headers (`next.config.ts`)

`next.config.ts` disables `X-Powered-By` (`poweredByHeader: false`) and configures HTTP security headers across all routes:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(self), interest-cohort=()`
- `Content-Security-Policy` restricting script, style, font, frame, and image origins while permitting `tile.openstreetmap.org` map tiles and `data:`/`blob:` signatures.

---

## 3. Build, Verification & CI/CD

GitHub Actions workflow `.github/workflows/ci.yml` executes on every push and PR:
1. `npm ci`
2. `npx tsc --noEmit`
3. `npm run lint`
4. `npx vitest run`
5. `npm run build`
6. Playwright regression & Axe accessibility audit against `npx next start`

---

## 4. Production Rollout & Rollback

1. Build and validate:
   ```bash
   npm ci && npx tsc --noEmit && npx vitest run && npm run build
   ```
2. Start production server:
   ```bash
   npm run start
   ```
3. **Rollback:** Revert to the previous immutable release artifact / container digest or Git tag (`git revert` + redeploy). Demo Mode uses zero persistent server database migrations, making frontend rollbacks instantaneous.
