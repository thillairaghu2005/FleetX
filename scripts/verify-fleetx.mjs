import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3011";
const OUT_DIR = path.resolve("test-results");
fs.mkdirSync(OUT_DIR, { recursive: true });

const ROUTES = [
  { path: "/control-tower", name: "control-tower" },
  { path: "/dashboard", name: "dashboard" },
  { path: "/live-fleet", name: "live-fleet" },
  { path: "/dispatch", name: "dispatch" },
  { path: "/shipments", name: "shipments" },
  { path: "/shipments/SHP-1001", name: "shipment-detail" },
  { path: "/pod", name: "pod" },
  { path: "/routes", name: "routes" },
  { path: "/routes/RT-001", name: "route-detail" },
  { path: "/route-optimization", name: "route-optimization" },
  { path: "/vehicles", name: "vehicles" },
  { path: "/vehicles/VH-001", name: "vehicle-detail" },
  { path: "/drivers", name: "drivers" },
  { path: "/drivers/DRV-001", name: "driver-detail" },
  { path: "/fuel", name: "fuel" },
  { path: "/maintenance", name: "maintenance" },
  { path: "/warehouses", name: "warehouses" },
  { path: "/incidents", name: "incidents" },
  { path: "/geofencing", name: "geofencing" },
  { path: "/compliance", name: "compliance" },
  { path: "/financials", name: "financials" },
  { path: "/customer-portal", name: "customer-portal" },
  { path: "/vendors", name: "vendors" },
  { path: "/copilot", name: "copilot" },
  { path: "/simulator", name: "simulator" },
  { path: "/notifications", name: "notifications" },
  { path: "/analytics", name: "analytics" },
  { path: "/reports", name: "reports" },
  { path: "/settings", name: "settings" },
];

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_EXE || undefined,
  });
  const errors = [];
  const results = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on("pageerror", (err) => errors.push(`PAGEERROR: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (!text.includes("tile.openstreetmap") && !text.includes("Failed to load resource")) {
          errors.push(`CONSOLE_ERROR: ${text}`);
        }
      }
    });

    for (const r of ROUTES) {
      const resp = await page
        .goto(`${BASE_URL}${r.path}`, { waitUntil: "networkidle", timeout: 30000 })
        .catch(() => page.goto(`${BASE_URL}${r.path}`, { waitUntil: "load", timeout: 30000 }));
      await page.waitForTimeout(550);

      const metrics = await page.evaluate(() => {
        const bodyText = document.body.innerText.trim();
        const overflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
        const h1 = document.querySelector("h1")?.textContent?.trim() || "";
        const fonts = new Set();
        document.querySelectorAll("h1, h2, body, p, td").forEach((el) => {
          const ff = getComputedStyle(el).fontFamily;
          if (ff) fonts.add(ff.split(",")[0].replace(/["']/g, "").trim());
        });
        const hasFavicon = Boolean(document.querySelector('link[rel*="icon"]'));
        return {
          statusOk: bodyText.length > 60,
          overflowX,
          h1,
          fonts: Array.from(fonts),
          hasFavicon,
        };
      });

      results.push({
        route: r.path,
        httpStatus: resp ? resp.status() : 0,
        ...metrics,
      });

      if (
        [
          "control-tower",
          "dashboard",
          "live-fleet",
          "route-optimization",
          "financials",
          "copilot",
          "pod",
          "simulator",
        ].includes(r.name)
      ) {
        await page.screenshot({
          path: path.join(OUT_DIR, `desktop-${r.name}.png`),
          fullPage: r.name === "dashboard" || r.name === "control-tower",
        });
      }
    }

    // 1. Verify exact preserved dataset counts
    await page.goto(`${BASE_URL}/vehicles`, { waitUntil: "networkidle" });
    const vehText = await page.locator("body").innerText();
    await page.goto(`${BASE_URL}/drivers`, { waitUntil: "networkidle" });
    const drvText = await page.locator("body").innerText();
    await page.goto(`${BASE_URL}/shipments`, { waitUntil: "networkidle" });
    const shpText = await page.locator("body").innerText();
    await page.goto(`${BASE_URL}/routes`, { waitUntil: "networkidle" });
    const rtText = await page.locator("body").innerText();
    await page.goto(`${BASE_URL}/maintenance`, { waitUntil: "networkidle" });
    const mntText = await page.locator("body").innerText();

    const datasetVerified = {
      vehicles100: vehText.includes("of 100 records"),
      drivers75: drvText.includes("of 75 records"),
      shipments500: shpText.includes("of 500 records"),
      routes50: rtText.includes("of 50 records"),
      maintenance80: mntText.includes("of 80 records"),
    };

    // 2. Verify Live Fleet simulation movement & Historical Playback switch
    await page.goto(`${BASE_URL}/live-fleet`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const progressBefore = await page.locator("text=Route progress").locator("..").innerText();
    await page.waitForTimeout(3100);
    const progressAfter = await page.locator("text=Route progress").locator("..").innerText();
    const simulationMoved = progressBefore !== progressAfter;

    await page.getByRole("button", { name: /Historical Playback/i }).click();
    await page.waitForTimeout(400);
    const playbackSliderVisible = await page
      .getByLabel("Historical playback timeline slider")
      .isVisible();

    // 3. Verify Copilot responds to real dataset query
    await page.goto(`${BASE_URL}/copilot`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /highest maintenance costs/i }).click();
    await page.waitForTimeout(250);
    const copilotAnswered = await page
      .getByText(/Maintenance Cost & Predictive Health Summary/i)
      .isVisible();

    // 4. Verify Command Palette Ctrl+K search
    await page.goto(`${BASE_URL}/control-tower`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Search vehicles/i }).click();
    await page.fill('input[placeholder*="Search vehicles"]', "SHP-1001");
    await page.waitForTimeout(250);
    const commandPaletteWorks = await page.getByText("SHP-1001").first().isVisible();
    await page.keyboard.press("Escape");

    // 4b. Verify left panel stays still while right content scrolls
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const scrollCheck = await page.evaluate(() => {
      const aside = document.querySelector("aside");
      const main = document.querySelector("main");
      if (!aside || !main) return { ok: false };
      main.scrollTop = 500;
      return {
        ok: aside.getBoundingClientRect().top === 0 && main.scrollTop >= 450 && window.scrollY === 0,
        asideTop: aside.getBoundingClientRect().top,
        mainScrollTop: main.scrollTop,
        windowScrollY: window.scrollY,
      };
    });
    await page.screenshot({ path: path.join(OUT_DIR, "desktop-scrolled-lock.png") });

    // 5. Mobile responsive check (390x844)
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mCtx.newPage();
    const mobileOverflows = [];
    for (const r of [
      { path: "/control-tower", name: "control-tower" },
      { path: "/dashboard", name: "dashboard" },
      { path: "/live-fleet", name: "live-fleet" },
      { path: "/route-optimization", name: "route-optimization" },
      { path: "/financials", name: "financials" },
      { path: "/copilot", name: "copilot" },
    ]) {
      await mPage.goto(`${BASE_URL}${r.path}`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
      await mPage.waitForTimeout(450);
      const ov = await mPage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      if (ov) mobileOverflows.push(r.path);
      if (["control-tower", "live-fleet"].includes(r.name)) {
        await mPage.screenshot({ path: path.join(OUT_DIR, `mobile-${r.name}.png`) });
      }
    }

    console.log(
      JSON.stringify(
        {
          routeCount: results.length,
          failedHttp: results.filter((r) => r.httpStatus >= 400 || r.httpStatus === 0),
          emptyPages: results.filter((r) => !r.statusOk).map((r) => r.route),
          desktopOverflows: results.filter((r) => r.overflowX).map((r) => r.route),
          mobileOverflows,
          fontsObserved: Array.from(new Set(results.flatMap((r) => r.fonts))),
          allHaveFavicon: results.every((r) => r.hasFavicon),
          datasetVerified,
          simulationMoved,
          playbackSliderVisible,
          copilotAnswered,
          commandPaletteWorks,
          scrollCheck,
          errors,
        },
        null,
        2
      )
    );

    if (
      errors.length > 0 ||
      results.some((r) => r.httpStatus >= 400 || r.httpStatus === 0 || !r.statusOk)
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
