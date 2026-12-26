import path from "node:path";
import fs from "node:fs";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3012";
const OUT_DIR = path.resolve("test-results");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_EXE || undefined,
  });

  const errors = [];

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on("pageerror", (err) => errors.push(`PAGEERROR: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (!text.includes("tile.openstreetmap") && !text.includes("Failed to load resource")) {
          errors.push(`CONSOLE_ERROR: ${text}`);
        }
      }
    });

    // 1. Dashboard motion checks (skeleton auto-complete, metric pop-in, Gooey FAB, export swap)
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    const dashboardOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    const dashboardShimmerCount = await page.locator(".fx-text-shimmer").count();

    // Open Gooey Plus Reveal FAB
    await page.getByRole("button", { name: "Open quick actions menu" }).click();
    await page.waitForTimeout(260);
    const gooeyItems = await page.getByRole("menuitem").count();
    await page.screenshot({ path: path.join(OUT_DIR, "desktop-motion-dashboard-fab.png") });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(220);
    const gooeyClosed = (await page.getByRole("menuitem").count()) === 0;

    // 2. Vehicles: ClearableInput dissolve, FavoriteButton bookmark + persistence, AnimatedCheckbox
    await page.goto(`${BASE_URL}/vehicles`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);

    const searchInput = page.getByPlaceholder("Search plate, model, driver...");
    await searchInput.fill("Tata");
    await page.waitForTimeout(150);
    await page.getByRole("button", { name: "Clear search" }).click();
    await page.waitForTimeout(220);
    const searchCleared = (await searchInput.inputValue()) === "";

    const firstFav = page.getByRole("button", { name: /^Bookmark /i }).first();
    await firstFav.click();
    await page.waitForTimeout(180);
    const pinnedState = await page
      .getByRole("button", { name: /^Remove bookmark:/i })
      .first()
      .getAttribute("aria-pressed");
    await page.reload({ waitUntil: "networkidle" });
    const pinPersisted = (await page.getByRole("button", { name: /^Remove bookmark:/i }).count()) >= 1;

    // AnimatedCheckbox row selection check
    const firstRowCheck = page.getByLabel("Select row").first();
    await firstRowCheck.click({ force: true });
    await page.waitForTimeout(150);
    const rowChecked = await firstRowCheck.isChecked();

    // 3. Error shake validation check on /vehicles modal
    await page.getByRole("button", { name: /Add vehicle/i }).click();
    await page.fill("#v-reg", "INVALID");
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(120);
    const shakeAlertVisible = await page.locator(".fx-shake [role='alert']").isVisible();
    await page.keyboard.press("Escape");

    // 4. Reduced motion check
    const rmCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const rmPage = await rmCtx.newPage();
    rmPage.on("pageerror", (err) => errors.push(`RM_PAGEERROR: ${err.message}`));
    await rmPage.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await rmPage.waitForTimeout(350);
    const rmLoaded = (await rmPage.locator("h1").innerText()).includes("Welcome back");
    await rmCtx.close();

    // 5. Mobile viewport check on /dashboard
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mCtx.newPage();
    await mPage.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await mPage.waitForTimeout(450);
    const mobileDashboardOverflow = await mPage.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    await mCtx.close();

    const summary = {
      dashboardOverflow,
      dashboardShimmerCount,
      gooeyItems,
      gooeyClosed,
      searchCleared,
      pinnedState,
      pinPersisted,
      rowChecked,
      shakeAlertVisible,
      rmLoaded,
      mobileDashboardOverflow,
      errors,
    };

    console.log(JSON.stringify(summary, null, 2));

    const ok =
      !dashboardOverflow &&
      dashboardShimmerCount >= 1 &&
      gooeyItems === 4 &&
      gooeyClosed &&
      searchCleared &&
      pinnedState === "true" &&
      pinPersisted &&
      rowChecked &&
      shakeAlertVisible &&
      rmLoaded &&
      !mobileDashboardOverflow &&
      errors.length === 0;

    if (!ok) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
