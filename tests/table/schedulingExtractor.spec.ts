import { test, expect, Page } from "@playwright/test";
import fs from "fs";

/* =====================================================
   Utils
===================================================== */

function toNumber(v: string | null): number {
  if (!v || v.trim() === "" || v === "NA") return 0;
  return Number(v);
}

function normalizeKey(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "_");
}

/* =====================================================
   Extract one resource row (flat OR expanded)
===================================================== */

// async function extractResource(
//   table: any,
//   row: any
// ): Promise<{ key: string; values: number[]; children?: Record<string, number[]> }> {

//   const label = (await row.locator("td").first().innerText()).trim();
//   const key = normalizeKey(label);

//   // hour values if flat
//   const cells = await row.locator("td").allTextContents();
//   const flatValues = cells.slice(1).map(toNumber);

//   // check expand icon
//   const expandIcon = row.locator("a, img, span");
//   const expandable = (await expandIcon.count()) > 0;

//   if (!expandable) {
//     // CASE-1: FLAT ROW
//     return { key, values: flatValues };
//   }

//   // CASE-2: EXPANDED ROW (SUB-TABLE)
//   await expandIcon.first().click();

//   const subTable = table.locator(
//     'table.innerTableSched, table[id*="child"]'
//   ).first();

//   await expect(subTable).toBeVisible();

//   const subRows = subTable.locator("tbody tr");
//   const subCount = await subRows.count();

//   const children: Record<string, number[]> = {};
//   let totals: number[] = [];

//   for (let i = 0; i < subCount; i++) {
//     const subRow = subRows.nth(i);
//     const subLabel = normalizeKey(
//       (await subRow.locator("td").first().innerText()).trim()
//     );

//     const subCells = await subRow.locator("td").allTextContents();
//     const subValues = subCells.slice(1).map(toNumber);

//     children[subLabel] = subValues;

//     if (totals.length === 0) {
//       totals = [...subValues];
//     } else {
//       totals = totals.map((v, idx) => v + (subValues[idx] ?? 0));
//     }
//   }

//   return {
//     key,
//     values: totals,
//     children
//   };
// }

async function extractResource(
  table: any,
  row: any
): Promise<{
  key: string;
  values: number[];
  children?: Record<string, number[]>;
} | null> {

  const cells = row.locator("td");
  const cellCount = await cells.count();

  // 🔴 IMPORTANT: skip non-data rows
  if (cellCount === 0) return null;

  const labelText = (await cells.first().innerText()).trim();

  // skip headers / totals
  if (!labelText || labelText.toLowerCase() === "rsrcs" || labelText === "Total") {
    return null;
  }

  const key = normalizeKey(labelText);

  // read flat values first
  const flatValues = (await cells.allTextContents())
    .slice(1)
    .map(toNumber);

  // check expand icon
  const expandIcon = row.locator("a, img, span");
  const expandable = (await expandIcon.count()) > 0;

  if (!expandable) {
    return { key, values: flatValues };
  }

  // 🔹 EXPANDED CASE (SUB-TABLE)
  await expandIcon.first().click();

  const subTable = table.locator(
    'table.innerTableSched, table[id*="child"]'
  ).first();

  await subTable.waitFor({ state: "visible", timeout: 5000 });

  const subRows = subTable.locator("tbody tr");
  const subCount = await subRows.count();

  const children: Record<string, number[]> = {};
  let totals: number[] = [];

  for (let i = 0; i < subCount; i++) {
    const subCells = subRows.nth(i).locator("td");
    if ((await subCells.count()) === 0) continue;

    const childKey = normalizeKey(
      (await subCells.first().innerText()).trim()
    );

    const values = (await subCells.allTextContents())
      .slice(1)
      .map(toNumber);

    children[childKey] = values;

    totals = totals.length === 0
      ? [...values]
      : totals.map((v, idx) => v + (values[idx] ?? 0));
  }

  return { key, values: totals, children };
}


/* =====================================================
   Build hourly JSON for scheduling page
===================================================== */

async function buildSchedulingJSON(page: Page) {

  const table = page.locator("table").first();

  // Read hours
  const headerTexts = await table
    .locator("thead tr th")
    .allTextContents();

  const hours = headerTexts.slice(1).map(h => Number(h.trim()));

  const rows = table.locator("tbody > tr");
  const rowCount = await rows.count();

  const resourceMap: Record<
    string,
    { values: number[]; children?: Record<string, number[]> }
  > = {};

  for (let i = 0; i < rowCount; i++) {
    const row = rows.nth(i);
    const text = await row.innerText();
    if (!text || text.trim() === "") continue;

    const res = await extractResource(table, row);
    if (!res) continue;
    resourceMap[res.key] = {
      values: res.values,
      children: res.children
    };
  }

  // Build hourly objects
  return hours.map((hour, idx) => {
    const obj: any = { hour };

    for (const [key, data] of Object.entries(resourceMap)) {
      if (data.children) {
        obj[key] = {
          total: data.values[idx] ?? 0,
          children: Object.fromEntries(
            Object.entries(data.children).map(([cKey, vals]) => [
              cKey,
              vals[idx] ?? 0
            ])
          )
        };
      } else {
        obj[key] = data.values[idx] ?? 0;
      }
    }

    return obj;
  });
}

/* =====================================================
   TEST
===================================================== */

test("Extract scheduling table – collapsed & expanded", async ({ page }) => {

  await page.goto(
    "file:///Users/srinivas/Documents/Playwrite/playwright-ui-automation/tests/index.html"
  );

  const hourlyLoad = await buildSchedulingJSON(page);

  const result = {
    member: "NEXTERA 5",
    date: "2026-01-03",
    hourlyLoad
  };
console.log(result);
  fs.writeFileSync(
    "scheduling-output.json",
    JSON.stringify(result, null, 2)
  );

  console.log("✅ Scheduling data extracted successfully");
});
