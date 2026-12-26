import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3011";
const OUT_DIR = path.resolve("test-results");
fs.mkdirSync(OUT_DIR, { recursive: true });

const STATIC_APP_ROUTES = [
  "/control-tower",
  "/dashboard",
  "/live-fleet",
  "/dispatch",
  "/shipments",
  "/pod",
  "/routes",
  "/route-optimization",
  "/vehicles",
  "/drivers",
  "/fuel",
  "/maintenance",
  "/warehouses",
  "/incidents",
  "/geofencing",
  "/compliance",
  "/financials",
  "/customer-portal",
  "/vendors",
  "/copilot",
  "/simulator",
  "/notifications",
  "/analytics",
  "/reports",
  "/system-health",
  "/settings",
];

const VALID_DYNAMIC_ROUTES = [
  "/vehicles/VH-001",
  "/vehicles/VH-050",
  "/drivers/DRV-001",
  "/drivers/DRV-040",
  "/shipments/SHP-1001",
  "/shipments/SHP-1460",
  "/routes/RT-001",
  "/routes/RT-025",
];

const INVALID_DYNAMIC_ROUTES = [
  "/vehicles/INVALID-999",
  "/drivers/INVALID-999",
  "/shipments/INVALID-999",
  "/routes/INVALID-999",
];

const DRIVER_PWA_ROUTES = [
  "/driver/dashboard",
  "/driver/my-vehicle",
  "/driver/my-trips",
  "/driver/shipments",
  "/driver/navigation",
  "/driver/proof-of-delivery",
  "/driver/incidents",
  "/driver/profile",
];

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_EXE || undefined,
  });

  const errors = [];
  const routeResults = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on("pageerror", (err) => errors.push(`${page.url()} -> PAGEERROR: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (!text.includes("tile.openstreetmap") && !text.includes("Failed to load resource")) {
          errors.push(`CONSOLE_ERROR: ${text}`);
        }
      }
    });

    // Root redirect check
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    const rootRedirectedToDashboard = page.url().endsWith("/dashboard");

    // PWA manifest + SW check
    const manifestResp = await page.request.get(`${BASE_URL}/manifest.webmanifest`);
    const manifestOk = manifestResp.status() === 200;
    const swResp = await page.request.get(`${BASE_URL}/sw.js`);
    const swOk = swResp.status() === 200;

    // 404 check
    const notFoundResp = await page.goto(`${BASE_URL}/nonexistent-route-check`, { waitUntil: "load" });
    const notFoundStatus = notFoundResp ? notFoundResp.status() : 0;

    // Desktop pass across all static + valid dynamic routes
    for (const routePath of [...STATIC_APP_ROUTES, ...VALID_DYNAMIC_ROUTES]) {
      const resp = await page
        .goto(`${BASE_URL}${routePath}`, { waitUntil: "networkidle", timeout: 30000 })
        .catch(() => page.goto(`${BASE_URL}${routePath}`, { waitUntil: "load", timeout: 30000 }));
      await page.waitForTimeout(350);

      const metrics = await page.evaluate(() => {
        const bodyText = document.body.innerText.trim();
        const overflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
        const fonts = new Set();
        document.querySelectorAll("h1, h2, body, p, td").forEach((el) => {
          const ff = getComputedStyle(el).fontFamily;
          if (ff) fonts.add(ff.split(",")[0].replace(/["']/g, "").trim());
        });
        return {
          statusOk: bodyText.length > 60,
          overflowX,
          fonts: Array.from(fonts),
          hasFavicon: Boolean(document.querySelector('link[rel*="icon"]')),
        };
      });

      routeResults.push({
        route: routePath,
        httpStatus: resp ? resp.status() : 0,
        ...metrics,
      });

      if (routePath === "/system-health") {
        await page.screenshot({ path: path.join(OUT_DIR, "desktop-system-health.png") });
      }
    }

    // Negative dynamic route tests
    const invalidDynamicHandled = [];
    for (const inv of INVALID_DYNAMIC_ROUTES) {
      const resp = await page.goto(`${BASE_URL}${inv}`, { waitUntil: "networkidle" });
      const text = await page.locator("body").innerText();
      invalidDynamicHandled.push({
        route: inv,
        httpStatus: resp ? resp.status() : 0,
        showsNotFoundMessage: /not found/i.test(text),
      });
    }

    // Negative form validation test on /vehicles
    await page.goto(`${BASE_URL}/vehicles`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Add vehicle/i }).click();
    await page.fill("#v-reg", "BAD-PLATE");
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(200);
    const vehicleValidationBlocked = await page.getByText(/Use format XX-00-XX-0000/i).isVisible();
    await page.keyboard.press("Escape");

    // Accessibility audit (axe-core) on 5 key pages
    const axeViolations = [];
    for (const aRoute of ["/control-tower", "/dashboard", "/vehicles", "/shipments", "/system-health"]) {
      await page.goto(`${BASE_URL}${aRoute}`, { waitUntil: "networkidle" });
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .disableRules(["color-contrast"]) // audited separately; avoids false positives on chart SVGs
        .analyze();
      if (results.violations.length > 0) {
        axeViolations.push({
          route: aRoute,
          violations: results.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.length,
          })),
        });
      }
    }

    // Keyboard Tab navigation check
    await page.goto(`${BASE_URL}/control-tower`, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const skipLinkFocused = await page.evaluate(
      () => document.activeElement?.textContent?.includes("Skip to main content") ?? false
    );

    // Mobile Driver PWA verification (390x844)
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mCtx.newPage();
    mPage.on("pageerror", (err) => errors.push(`DRIVER_PAGEERROR: ${err.message}`));

    const driverOverflows = [];
    const driverHttpFailures = [];
    for (const dRoute of DRIVER_PWA_ROUTES) {
      const resp = await mPage
        .goto(`${BASE_URL}${dRoute}`, { waitUntil: "networkidle", timeout: 30000 })
        .catch(() => mPage.goto(`${BASE_URL}${dRoute}`, { waitUntil: "load", timeout: 30000 }));
      await mPage.waitForTimeout(350);
      const ov = await mPage.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      if (ov) driverOverflows.push(dRoute);
      if (!resp || resp.status() >= 400) driverHttpFailures.push(dRoute);
      if (dRoute === "/driver/dashboard" || dRoute === "/driver/my-trips") {
        await mPage.screenshot({
          path: path.join(OUT_DIR, `mobile-${dRoute.replace(/\//g, "-").slice(1)}.png`),
        });
      }
    }

    // Test Driver PWA offline queue + sync flow
    await mPage.goto(`${BASE_URL}/driver/my-trips`, { waitUntil: "networkidle" });
    await mPage.getByLabel("Toggle simulated offline mode").click();
    await mPage.getByRole("button", { name: /Mark:/i }).click();
    await mPage.waitForTimeout(250);
    const syncBtnVisible = await mPage.getByRole("button", { name: /Sync \(1\)/i }).isVisible();
    await mPage.getByLabel("Toggle simulated offline mode").click();
    await mPage.waitForTimeout(450);
    const syncClearedAfterOnline = !(await mPage
      .getByRole("button", { name: /Sync \(1\)/i })
      .isVisible()
      .catch(() => false));

    // Tablet layout check (768x1024)
    const tCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const tPage = await tCtx.newPage();
    await tPage.goto(`${BASE_URL}/control-tower`, { waitUntil: "networkidle" });
    const tabletOverflow = await tPage.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );

    const summary = {
      rootRedirectedToDashboard,
      manifestOk,
      swOk,
      notFoundStatus,
      desktopRoutesTested: routeResults.length,
      failedHttp: routeResults.filter((r) => r.httpStatus >= 400 || r.httpStatus === 0),
      desktopOverflows: routeResults.filter((r) => r.overflowX).map((r) => r.route),
      fontsObserved: Array.from(new Set(routeResults.flatMap((r) => r.fonts))),
      allHaveFavicon: routeResults.every((r) => r.hasFavicon),
      invalidDynamicHandled,
      vehicleValidationBlocked,
      axeViolations,
      skipLinkFocused,
      driverPwaRoutesTested: DRIVER_PWA_ROUTES.length,
      driverOverflows,
      driverHttpFailures,
      offlineQueueWorks: syncBtnVisible && syncClearedAfterOnline,
      tabletOverflow,
      errors,
    };

    console.log(JSON.stringify(summary, null, 2));

    if (
      errors.length > 0 ||
      summary.failedHttp.length > 0 ||
      summary.driverHttpFailures.length > 0 ||
      !manifestOk ||
      !swOk
    ) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
