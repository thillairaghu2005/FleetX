import fs from "node:fs";
import path from "node:path";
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

    // 1. Open FleetX on /dashboard & verify FleetX Demo Logistics (100 vehicles, 500 shipments)
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: "networkidle" });
    const orgSwitcher = page.getByRole("button", { name: "Switch active organization" });
    const initialOrgText = (await orgSwitcher.innerText()).trim();

    await page.goto(`${BASE_URL}/vehicles`, { waitUntil: "networkidle" });
    const initialVehText = await page.locator("body").innerText();
    const has100Vehicles = initialVehText.includes("of 100 records");

    await page.goto(`${BASE_URL}/shipments`, { waitUntil: "networkidle" });
    const initialShpText = await page.locator("body").innerText();
    const has500Shipments = initialShpText.includes("of 500 records");

    // 2. Navigate to /organizations & verify 3 seeded organizations + member management
    await page.goto(`${BASE_URL}/organizations`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT_DIR, "desktop-organizations.png") });
    const orgPageText = await page.locator("body").innerText();
    const has3PredefinedOrgs =
      orgPageText.includes("FleetX Demo Logistics") &&
      orgPageText.includes("Chennai Express Logistics") &&
      orgPageText.includes("Southern Cargo Solutions");

    // 3. Create a new organization (starts empty by default)
    await page.getByRole("button", { name: /Create organization/i }).click();
    await page.fill("#org-form-name", "Madurai Corridor Transport");
    await page.fill("#org-form-email", "ops@maduraicorridor.example.in");
    await page.fill("#org-form-address", "Kappalur Industrial Estate");
    await page.fill("#org-form-desc", "Madurai to Tuticorin regional corridor carrier.");
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(350);

    // 4. Switch to new organization via Switch button on /organizations
    const newCard = page.locator("div").filter({ hasText: "Madurai Corridor Transport" }).first();
    const switchBtn = page
      .locator('[class*="rounded"]')
      .filter({ hasText: "Madurai Corridor Transport" })
      .getByRole("button", { name: /^Switch$/i })
      .first();
    if (await switchBtn.isVisible().catch(() => false)) {
      await switchBtn.click();
    } else {
      await orgSwitcher.click();
      await page.getByRole("button", { name: /Madurai Corridor Transport/i }).first().click();
    }
    await page.waitForTimeout(300);
    const switchedOrgName = (await orgSwitcher.innerText()).trim();

    // 5. Verify new organization has initially empty vehicles and shipments lists
    await page.goto(`${BASE_URL}/vehicles`, { waitUntil: "networkidle" });
    const emptyVehVisible = await page
      .getByText(/No vehicles in Madurai Corridor Transport/i)
      .isVisible();

    await page.goto(`${BASE_URL}/shipments`, { waitUntil: "networkidle" });
    const emptyShpVisible = await page
      .getByText(/No shipments in Madurai Corridor Transport/i)
      .isVisible();

    // 6. Create a vehicle, edit it, and verify persistence across browser refresh
    await page.goto(`${BASE_URL}/vehicles`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Add vehicle/i }).first().click();
    await page.fill("#v-reg", "TN-58-MC-4421");
    await page.fill("#v-make", "Ashok Leyland");
    await page.fill("#v-model", "Partner 6T");
    await page.fill("#v-cap", "6500");
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(300);

    const createdPlateVisible = await page.getByText("TN-58-MC-4421").first().isVisible();

    await page.getByRole("button", { name: "Edit vehicle" }).first().click();
    await page.fill("#v-model", "Partner 6T Updated");
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(300);

    // Reload and confirm active org + edited vehicle persist
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const persistedOrgAfterReload = (await orgSwitcher.innerText()).trim();
    const vehiclePersistedAfterRefresh = await page
      .getByText("Partner 6T Updated")
      .first()
      .isVisible();

    // 7. Create a shipment, assign the newly created vehicle, update status, and refresh
    await page.goto(`${BASE_URL}/shipments`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Create shipment/i }).first().click();
    await page.fill("#s-cust", "Madurai Cotton Mills");
    await page.fill("#s-wt", "1800");

    // Select the org vehicle in dropdown
    const vehTrigger = page.getByRole("combobox", { name: "Assign vehicle" });
    await vehTrigger.click();
    await page.getByRole("option", { name: /TN-58-MC-4421/i }).click();

    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(300);
    const createdShipmentVisible = await page
      .getByText("Madurai Cotton Mills")
      .first()
      .isVisible();

    // Open Edit shipment and transition status Confirmed -> Picked Up
    await page.getByRole("button", { name: "Edit shipment" }).first().click();
    const statusTrigger = page.getByRole("combobox", { name: "Shipment status" });
    await statusTrigger.click();
    await page.getByRole("option", { name: "Picked Up" }).click();
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(300);

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const shipmentPersistedBody = await page.locator("body").innerText();
    const shipmentUpdatedPersisted =
      shipmentPersistedBody.includes("Madurai Cotton Mills") &&
      shipmentPersistedBody.includes("Picked Up");

    // 8. Switch back to FleetX Demo Logistics and confirm isolation
    await orgSwitcher.click();
    await page.getByRole("button", { name: /FleetX Demo Logistics/i }).first().click();
    await page.waitForTimeout(300);
    const isolatedFromNewShipment = !(await page
      .getByText("Madurai Cotton Mills")
      .isVisible()
      .catch(() => false));
    await page.goto(`${BASE_URL}/vehicles`, { waitUntil: "networkidle" });
    const isolatedFromNewVehicle = !(await page
      .getByText("TN-58-MC-4421")
      .isVisible()
      .catch(() => false));

    // 9. Switch back to Madurai Corridor Transport and confirm its records remain
    await orgSwitcher.click();
    await page.getByRole("button", { name: /Madurai Corridor Transport/i }).first().click();
    await page.waitForTimeout(300);
    const retainedAfterSwitchBack = await page.getByText("TN-58-MC-4421").first().isVisible();

    // 10. Test Chennai Express Logistics count (25 vehicles, 80 shipments)
    await orgSwitcher.click();
    await page.getByRole("button", { name: /Chennai Express Logistics/i }).first().click();
    await page.waitForTimeout(300);
    const chn25Vehicles = (await page.locator("body").innerText()).includes("of 25 records");
    await page.goto(`${BASE_URL}/shipments`, { waitUntil: "networkidle" });
    const chn80Shipments = (await page.locator("body").innerText()).includes("of 80 records");

    // 11. Test Reset Demo Data restores original 100 / 500 counts and removes custom org
    await page.goto(`${BASE_URL}/settings`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Reset demo data/i }).click();
    await page.getByRole("button", { name: "Reset Demo Data" }).last().click();
    await page.waitForTimeout(350);
    await page.goto(`${BASE_URL}/vehicles`, { waitUntil: "networkidle" });
    const restored100Vehicles = (await page.locator("body").innerText()).includes("of 100 records");
    await page.goto(`${BASE_URL}/shipments`, { waitUntil: "networkidle" });
    const restored500Shipments = (await page.locator("body").innerText()).includes("of 500 records");

    // 12. Test corrupted storage recovery on load
    await page.evaluate(() => {
      window.localStorage.setItem("fleetx-multitenant-v3", "{corrupted-json");
    });
    await page.goto(`${BASE_URL}/organizations`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const recoveredOrgText = (await orgSwitcher.innerText()).trim();

    // 13. Responsive mobile & tablet checks on /organizations
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mCtx.newPage();
    await mPage.goto(`${BASE_URL}/organizations`, { waitUntil: "networkidle" });
    await mPage.waitForTimeout(300);
    const mobileOverflowOrg = await mPage.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    await mPage.screenshot({ path: path.join(OUT_DIR, "mobile-organizations.png") });
    await mCtx.close();

    const tCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const tPage = await tCtx.newPage();
    await tPage.goto(`${BASE_URL}/organizations`, { waitUntil: "networkidle" });
    await tPage.waitForTimeout(300);
    const tabletOverflowOrg = await tPage.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    await tCtx.close();

    // Avoid unused warning while documenting
    void newCard;

    const summary = {
      initialOrgText,
      has100Vehicles,
      has500Shipments,
      has3PredefinedOrgs,
      switchedOrgName,
      emptyVehVisible,
      emptyShpVisible,
      createdPlateVisible,
      persistedOrgAfterReload,
      vehiclePersistedAfterRefresh,
      createdShipmentVisible,
      shipmentUpdatedPersisted,
      isolatedFromNewShipment,
      isolatedFromNewVehicle,
      retainedAfterSwitchBack,
      chn25Vehicles,
      chn80Shipments,
      restored100Vehicles,
      restored500Shipments,
      recoveredOrgText,
      mobileOverflowOrg,
      tabletOverflowOrg,
      errors,
    };

    console.log(JSON.stringify(summary, null, 2));

    const allBoolPassed =
      has100Vehicles &&
      has500Shipments &&
      has3PredefinedOrgs &&
      switchedOrgName.includes("Madurai Corridor Transport") &&
      emptyVehVisible &&
      emptyShpVisible &&
      createdPlateVisible &&
      persistedOrgAfterReload.includes("Madurai Corridor Transport") &&
      vehiclePersistedAfterRefresh &&
      createdShipmentVisible &&
      shipmentUpdatedPersisted &&
      isolatedFromNewShipment &&
      isolatedFromNewVehicle &&
      retainedAfterSwitchBack &&
      chn25Vehicles &&
      chn80Shipments &&
      restored100Vehicles &&
      restored500Shipments &&
      recoveredOrgText.includes("FleetX Demo Logistics") &&
      !mobileOverflowOrg &&
      !tabletOverflowOrg &&
      errors.length === 0;

    if (!allBoolPassed) {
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
