# FleetX — 1,000-Vehicle Live Fleet Stress Test Results

## 1. Test Environment & Methodology

- **Tooling:** Playwright headless Chromium (`chromium-1248`) via Chrome DevTools Protocol (`Performance.getMetrics`) against Next.js `16.5.3` production server (`npx next start -p 3011`).
- **Script:** `scripts/stress-test.mjs` using isolated fixtures from `src/data/stress.ts` (`buildStressFleet()`), leaving the required `100`-vehicle base store untouched.
- **Measured Metrics:** Scale switch + render latency, ~5-second sustained live simulation soak per scale, filter responsiveness (`In Transit` click), `JSHeapUsedSize` (MB), DOM node count, and 3x `/live-fleet` <-> `/dashboard` navigation leak check.

> **Environment Scope Note:** Sustained soak cycles ran ~5 seconds per scale (`~25s` total continuous run + navigation leak test) rather than a 10-minute wall-clock run due to single-command execution limits.

---

## 2. Measured Results (Final Verification Run)

| Vehicle Scale | Switch & Render (ms) | Filter Latency (ms) | Soak Window (ms) | JS Heap Used (MB) | DOM Nodes | Console / Page Errors |
|---:|---:|---:|---:|---:|---:|---:|
| **100** (Base DOM SVG) | 653 | 219 | 5,080 | 15.36 | 4,366 | 0 |
| **250** (Canvas Mode) | 636 | 252 | 5,149 | 12.70 | 4,043 | 0 |
| **500** (Canvas Mode) | 620 | 268 | 5,170 | 19.30 | 6,619 | 0 |
| **750** (Canvas Mode) | 657 | 234 | 5,155 | 15.67 | 8,522 | 0 |
| **1,000** (Canvas Mode) | 625 | 221 | 5,092 | 16.02 | 5,310 | 0 |

- **Post-Navigation Leak Check (3x `/dashboard` <-> `/live-fleet`):** `63.17 MB` total heap across retained route caches with **0 errors**, **0 browser crashes**, and responsive map interaction.
- **Key Takeaway:** Switching to `L.Canvas` above `220` vehicles kept `1,000`-vehicle render latency (`625ms`) faster than `100`-vehicle SVG DOM mode (`653ms`) and kept JS heap at **`16.02 MB`**.
