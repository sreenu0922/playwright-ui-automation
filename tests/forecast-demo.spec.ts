import { test, expect, Page } from "@playwright/test";
import fs from "fs";

/* -----------------------------
   Utils
-------------------------------- */
function normalize(value: string | null) {
  if (!value || value.trim() === "" || value === "NA") return null;
  return isNaN(Number(value)) ? value.trim() : Number(value);
}

/* -----------------------------
   Matrix Extractor
-------------------------------- */
async function extractForecastTable(page: Page) {

  const table = page.locator("#forecastTable");
  await expect(table).toBeVisible();

  // 🔹 Read hours
  const hours = await table
    .locator("tr")
    .first()
    .locator("th")
    .allTextContents();

  const hourNumbers = hours
    .slice(1)
    .map(h => Number(h.trim()));

  // 🔹 Read rows safely
  const readRow = async (label: string) => {
    const row = table.locator("tr").filter({ hasText: label });
    await expect(row).toHaveCount(1);
    const cells = await row.locator("td").allTextContents();
    return cells.slice(1).map(normalize);
  };

  const actual = await readRow("Actual Hourly Load");
  const forecast = await readRow("Hourly Forecast");
  const error = await readRow("% Error");
  const delta = await readRow("Delta");

  // 🔹 Build JSON
  return hourNumbers.map((hour, i) => ({
    hour,
    actualLoad: actual[i],
    forecastLoad: forecast[i],
    percentError: error[i],
    delta: delta[i]
  }));
}

/* -----------------------------
   TEST
-------------------------------- */
test("Extract EXACT forecast matrix table", async ({ page }) => {

  await page.goto(`file:///Users/srinivas/Documents/Playwrite/playwright-ui-automation/tests/forecast-demo.html`);

  const data = await extractForecastTable(page);

  const result = {
    member: "NEXTERA 5",
    date: "2026-01-02",
    hourlyLoad: data
  };
console.log
  fs.writeFileSync(
    "forecast-demo.json",
    JSON.stringify(result, null, 2)
  );

  console.log("✅ Forecast extracted:", result);
});
