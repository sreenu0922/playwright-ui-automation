import { test, expect, Page } from "@playwright/test";
import fs from "fs";

/* -----------------------------
   🔹 Generic utilities
-------------------------------- */

function normalize(value: string | null) {
  if (!value || value.trim() === "" || value.trim() === "NA") return null;
  return isNaN(Number(value)) ? value.trim() : Number(value);
}

type TableConfig = {
  pageUrl: string;
  tableSelector: string;
  sectionKey: string;
  rows: { label: string; key: string }[];
};

/* -----------------------------
   🔹 Generic extractor
-------------------------------- */
async function extractMatrixTable(page: Page, config: TableConfig) {

  await page.goto(config.pageUrl);
  await page.waitForSelector(config.tableSelector);

  // Get hour headers
  const hours = await page
    .locator(`${config.tableSelector} tr:has-text("Hour") td`)
    .allTextContents();

  const hourNumbers = hours.map(h => Number(h.trim())).filter(Boolean);
  expect(hourNumbers.length).toBeGreaterThan(0);

  // Read rows by label
  const readRow = async (label: string) => {
    const cells = await page
      .locator(`${config.tableSelector} tr:has(td:text-is("${label}")) td`)
      .allTextContents();

    return cells.slice(1).map(normalize);
  };

  const rowData: Record<string, any[]> = {};
  for (const row of config.rows) {
    rowData[row.key] = await readRow(row.label);
  }

  // Build section JSON
  return hourNumbers.map((hour, index) => {
    const obj: any = { hour };
    for (const row of config.rows) {
      obj[row.key] = rowData[row.key][index] ?? null;
    }
    return obj;
  });
}

/* -----------------------------
   🔹 TEST
-------------------------------- */
test("Extract forecast tables from different pages", async ({ page }) => {

  const configs: TableConfig[] = [
    {
      pageUrl: "file:///Users/srinivas/Documents/Playwrite/playwright-ui-automation/tests/forecast-demo.html",
      tableSelector: "table",
      sectionKey: "hourlyLoad",
      rows: [
        { label: "Actual Hourly Load", key: "actualLoad" },
        { label: "Hourly Forecast", key: "forecastLoad" },
        { label: "% Error", key: "percentError" },
        { label: "Delta", key: "delta" }
      ]
    },
    {
      pageUrl: "file:///Users/srinivas/Documents/Playwrite/playwright-ui-automation/tests/forecast-demo.html",
      tableSelector: "table",
      sectionKey: "peakLoad",
      rows: [
        { label: "Actual Peak Load", key: "actualPeakLoad" },
        { label: "Peak Forecast", key: "forecastPeakLoad" },
        { label: "% Error", key: "percentError" },
        { label: "Delta", key: "delta" }
      ]
    }
  ];

  const result: any = {
    member: "NEXTERA 5",
    date: "2026-01-02",
    data: {}
  };

  for (const config of configs) {
    result.data[config.sectionKey] =
      await extractMatrixTable(page, config);
  }
  console.log(result);

  fs.writeFileSync(
    "forecast-data.json",
    JSON.stringify(result, null, 2)
  );

  console.log("✅ Forecast data saved as JSON");
});
