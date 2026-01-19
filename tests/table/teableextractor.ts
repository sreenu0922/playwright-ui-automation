import { Page, expect } from "@playwright/test";

/* ============================================================
   NORMALIZERS
============================================================ */

function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function parseCellValue(text: string): number | string {
  const t = text.trim();

  if (t === "" || t.toUpperCase() === "NA") return 0;
  if (t.toUpperCase() === "OFF") return "OFF";

  const n = Number(t.replace(/,/g, ""));
  return isNaN(n) ? t : n;
}

/* ============================================================
   TYPES
============================================================ */

export type TimeSeriesRowMap = Record<string, string>;

export type TableExtractConfig = {
  tableSelector: string;
  rowMappings: TimeSeriesRowMap;
};

/* ============================================================
   MAIN EXTRACTOR
============================================================ */

export async function extractTimeSeriesTable(
  page: Page,
  config: TableExtractConfig
) {
  const { tableSelector, rowMappings } = config;

  const table = page.locator(tableSelector);
  await expect(table).toBeVisible();

  const rows = table.locator("tr");
  const rowCount = await rows.count();

  /* ------------------------------------------------------------
     1️⃣ Detect hour columns automatically
  ------------------------------------------------------------ */
  let hours: number[] = [];

  for (let i = 0; i < rowCount; i++) {
    const cells = await rows.nth(i).locator("th,td").allTextContents();
    const nums = cells
      .map(c => c.trim())
      .filter(c => /^\d+$/.test(c))
      .map(Number);

    if (nums.length >= 2) {
      hours = nums;
      break;
    }
  }

  if (hours.length === 0) {
    throw new Error("❌ Unable to detect hour headers");
  }

  /* ------------------------------------------------------------
     2️⃣ Parse rows
  ------------------------------------------------------------ */
  const rowData: Record<string, any> = {};

  for (const [resourceKey, label] of Object.entries(rowMappings)) {
    const parentRow = rows.filter({ hasText: label }).first();
    await expect(parentRow).toBeVisible();

    const parentIndex = await parentRow.evaluate(el =>
      Array.from(el.parentElement!.children).indexOf(el)
    );

    const parentCells = await parentRow.locator("td").allTextContents();
    const flatValues = parentCells.slice(1).map(parseCellValue);

    const isExpandable =
      parentCells[0].trim().startsWith("+") ||
      parentRow.locator("a").first().isVisible();

    /* ---------- CASE 1: FLAT ROW ---------- */
    if (!isExpandable) {
      rowData[resourceKey] = flatValues;
      continue;
    }

    /* ---------- CASE 2: EXPANDABLE (INTERLEAVED ROWS) ---------- */
    const children: Record<
      string,
      { value: number | string; state?: string }
    > = {};

    const totals = Array(hours.length).fill(0);
    let currentState: string | null = null;

    for (let i = parentIndex + 1; i < rowCount; i++) {
      const r = rows.nth(i);
      const firstCell = await r.locator("td").first().innerText();
      const labelText = firstCell.trim();

      // STOP at next parent
      if (labelText.startsWith("+")) break;

      // STATE row
      if (labelText.toLowerCase() === "state") {
        const stateCell = await r.locator("td").nth(1).innerText();
        currentState = stateCell.trim();
        continue;
      }

      // CHILD ROW
      const cells = await r.locator("td").allTextContents();
      const values = cells.slice(1).map(parseCellValue);

      const childKey = normalizeKey(labelText);

      const valueAtHour0 = values[0] ?? 0;

      children[childKey] = {
        value: valueAtHour0,
        ...(currentState ? { state: currentState } : {})
      };

      if (typeof valueAtHour0 === "number") {
        totals[0] += valueAtHour0;
      }
    }

    rowData[resourceKey] = {
      total: totals[0],
      children
    };
  }

  /* ------------------------------------------------------------
     3️⃣ Build final JSON (hour-based)
  ------------------------------------------------------------ */
//   const result = hours.map((hour, hourIndex) => {
//     const record: any = { hour };

//     for (const key of Object.keys(rowData)) {
//       const data = rowData[key];

//       // Flat
//       if (Array.isArray(data)) {
//         record[key] = data[hourIndex] ?? 0;
//       } else {
//         record[key] = data;
//       }
//     }

//     return record;
//   });

//   return result;
// }


const result = hours.map((hour, index) => {
  const record: any = { hour };

  for (const key of Object.keys(rowData)) {
    const data: any = rowData[key];

    // 🟢 CASE 1: expandable rows
    if (data && data.children) {
      const totalValue =
        Array.isArray(data.values) ? data.values[index] ?? 0 : 0;

      record[key] = {
        total: totalValue,
        children: Object.fromEntries(
          Object.entries(data.children).map(([childKey, childValues]) => {
            // Preserve OFF as string
            if (typeof childValues === "string") {
              return [childKey, childValues];
            }

            return [
              childKey,
              Array.isArray(childValues)
                ? childValues[index] ?? 0
                : 0
            ];
          })
        )
      };

      continue;
    }

    // 🟢 CASE 2: flat rows
    record[key] = Array.isArray(data) ? data[index] ?? 0 : 0;
  }

  return record;
});
