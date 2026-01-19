import { test, expect, Page } from "@playwright/test";
import fs from "fs";
import { extractTimeSeriesTable } from "./extractTimeSeriesTable2";
import { tableToJson } from "./tableToJson";
// import { extractTimeSeriesTable } from "./tableExtractor1";

// /* -----------------------------
//    Utils
// -------------------------------- */
// function normalize(value: string | null) {
//   if (!value || value.trim() === "" || value === "NA") return null;
//   return isNaN(Number(value)) ? value.trim() : Number(value);
// }

// /* -----------------------------
//    Extract Forecast Table
// -------------------------------- */
// async function extractHourlyForecast(page: Page) {

//   const table = page.locator("#forecastTable");
//   await expect(table).toBeVisible();

//   // 🔹 Read hour headers
//   const hours = await table
//     .locator("tr")
//     .first()
//     .locator("th")
//     .allTextContents();

//   const hourNumbers = hours.slice(1).map(h => Number(h.trim()));

//   // 🔹 Read rows safely
//   const readRow = async (label: string) => {
//     const row = table.locator("tr").filter({ hasText: label });
//     await expect(row).toHaveCount(1);
//     const cells = await row.locator("td").allTextContents();
//     return cells.slice(1).map(normalize);
//   };

//   const actual = await readRow("Actual Hourly Load");
//   const forecast = await readRow("Hourly Forecast");
//   const error = await readRow("% Error");
//   const delta = await readRow("Delta");

//   // 🔹 Build hourlyLoad array
//   return hourNumbers.map((hour, i) => ({
//     hour,
//     actualLoad: actual[i],
//     forecastLoad: forecast[i],
//     percentError: error[i],
//     delta: delta[i]
//   }));
// }

// /* -----------------------------
//    TEST
// -------------------------------- */
// test("Save hourly forecast in required format", async ({ page }) => {

//   // Demo app (replace with SMApp URL later)
//   await page.goto(`file:///Users/srinivas/Documents/Playwrite/playwright-ui-automation/tests/index.html`);

//   const hourlyLoad = await extractHourlyForecast(page);

//   const result = {
//     member: "NEXTERA 5",
//     date: "2026-01-02",
//     hourlyLoad
//   };


//   console.log(result);
//   fs.writeFileSync(
//     "hourly-forecast.json",
//     JSON.stringify(result, null, 2)
//   );

//   console.log("✅ Data saved in required format");
// });


test("Save hourly forecast in required format", async ({ page }) => {

  // Demo app (replace with SMApp URL later)
  await page.goto(`file:///Users/srinivas/Documents/Playwrite/playwright-ui-automation/tests/index.html`);

  const resources = await extractTimeSeriesTable(page, {
    tableSelector: "#resources-table",
    rowMappings: {
      solar: "SOLAR",
      ct: "CT",
      cc: "CC",
      pump_storage: "PUMP_STORAGE"
    }
  });

  console.log(JSON.stringify(resources[9], null, 2)); // hour 10
//  const json = await tableToJson(page, "#resources-table");

//   console.log(JSON.stringify(json, null, 2));
//   const resources = await extractTimeSeriesTable(page, {
//   tableSelector: "#resources-table",
//   rowMappings: {
//     solar: "Actual Hourly Load",
//     ct: "Hourly Forecast",
//     // cc: "CC",
//     // nuclear: "NUCLEAR"
//   }
// });

 console.log("resources",resources)


// //   console.log(result);
//   fs.writeFileSync(
//     "hourly-forecast.json",
//     JSON.stringify(resources, null, 2)
//   );


//   const peakLoad = await extractTimeSeriesTable(page, {
//   tableSelector: "#peak-load-table",
//   rowMappings: {
//     actualPeakLoad: "Actual Peak Load",
//     peakForecast: "Peak Forecast",
//     percentError: "% Error",
//     delta: "Delta"
//   }
// });
// console.log("peakLoad",peakLoad)

// const hourlyLoad = await extractTimeSeriesTable(page, {
//   tableSelector: "#forecastTable",
//   rowMappings: {
//     actualLoad: "Actual Hourly Load",
//     forecastLoad: "Hourly Forecast",
//     percentError: "% Error",
//     delta: "Delta"
//   }
// });

// console.log("hourlyLoad",hourlyLoad)

// const Cumulative = await extractTimeSeriesTable(page, {
//   tableSelector: "#cumulative-gas-usage-table",
//   rowMappings: {
    
//     ct: "CT",
//     cc: "CC",
//   }
// });

//   console.log("Cumulative Gas Usage Total (MW Hours)",Cumulative)
//   console.log("✅ Data saved in required format");
});



test("convert table to json", async ({ page }) => {
  await page.goto("file:///.../index.html");

  const json = await tableToJson(page, "#resources-table");

  console.log(JSON.stringify(json, null, 2));
});