import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3011";

async function measureScale(page, cdp, scale) {
  const t0 = Date.now();
  await page.getByLabel("Simulation vehicle scale").click();
  const label = scale === 1000 ? "1,000 Stress Fleet" : scale === 100 ? "100 Vehicles (Base)" : `${scale} Stress Fleet`;
  await page.getByRole("option", { name: label }).click();
  await page.waitForTimeout(450);
  const switchMs = Date.now() - t0;

  // Measure 4 live simulation update cycles (~6.5s) and responsiveness during filtering
  const tickStart = Date.now();
  await page.waitForTimeout(4800);
  const filterStart = Date.now();
  await page.getByRole("button", { name: /In Transit/i }).first().click();
  await page.waitForTimeout(150);
  const filterMs = Date.now() - filterStart;
  await page.getByRole("button", { name: /^All/i }).first().click();

  const metrics = await cdp.send("Performance.getMetrics");
  const heapMb = Number(
    ((metrics.metrics.find((m) => m.name === "JSHeapUsedSize")?.value ?? 0) / (1024 * 1024)).toFixed(2)
  );
  const domNodes = metrics.metrics.find((m) => m.name === "Nodes")?.value ?? 0;

  return {
    scale,
    switchRenderMs: switchMs,
    filterResponseMs: filterMs,
    soakDurationMs: Date.now() - tickStart,
    jsHeapUsedMb: heapMb,
    domNodes,
  };
}

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_EXE || undefined,
  });

  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");

    page.on("pageerror", (err) => errors.push(`PAGEERROR: ${err.message}`));

    await page.goto(`${BASE_URL}/live-fleet`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);

    const results = [];
    for (const scale of [100, 250, 500, 750, 1000]) {
      results.push(await measureScale(page, cdp, scale));
    }

    // Navigation leak check: leave /live-fleet -> /dashboard -> back to /live-fleet (repeat 3x)
    for (let i = 0; i < 3; i++) {
      await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
      await page.goto(`${BASE_URL}/live-fleet`, { waitUntil: "networkidle" });
    }
    const postNavMetrics = await cdp.send("Performance.getMetrics");
    const postNavHeapMb = Number(
      ((postNavMetrics.metrics.find((m) => m.name === "JSHeapUsedSize")?.value ?? 0) / (1024 * 1024)).toFixed(2)
    );

    console.log(
      JSON.stringify(
        {
          scales: results,
          postNavigationHeapMb: postNavHeapMb,
          errors,
        },
        null,
        2
      )
    );

    if (errors.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
