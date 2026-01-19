import { Page, expect } from "@playwright/test";

/* =====================================================
   Helpers
===================================================== */

function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w]+/g, "_")
    .replace(/^_|_$/g, "");
}

function normalizeNumber(value: string | null): number {
  if (!value) return 0;

  const v = value
    .replace(/,/g, "")
    .replace(/[^\d.-]/g, "")
    .trim();

  if (v === "" || v.toUpperCase() === "NA") return 0;

  const n = Number(v);
  return isNaN(n) ? 0 : n;
}

function parseCellPreserveOff(value: string | null): number | "OFF" {
  if (!value) return 0;

  const v = value.trim().toUpperCase();
  if (v === "OFF") return "OFF";
  if (v === "NA" || v === "") return 0;

  return normalizeNumber(value);
}

function align<T>(arr: T[], count: number, filler: T): T[] {
  const out = [...arr];
  while (out.length < count) out.push(filler);
  return out.slice(0, count);
}

/* =====================================================
   Types
===================================================== */

export type TableExtractConfig = {
  tableSelector: string;
  rowMappings: Record<string, string>;
  subTableSelector?: string;
};

/* =====================================================
   MAIN EXTRACTOR
===================================================== */

export async function extractTimeSeriesTable(
  page: Page,
  config: TableExtractConfig
) {
  const {
    tableSelector,
    rowMappings,
    subTableSelector = 'table[id*="child"], table.innerTableSched'
  } = config;

  const table = page.locator(tableSelector).first();
  await expect(table).toBeVisible();

  /* ---------------------------------------------
     1. Detect Hour Columns (AUTO)
  ---------------------------------------------- */
  const rows = table.locator("tr");
  const rowCount = await rows.count();

  let hours: number[] = [];

  for (let i = 0; i < rowCount; i++) {
    const texts = await rows.nth(i).locator("th, td").allInnerTexts();
    const nums = texts.map(t => Number(t.trim())).filter(n => !isNaN(n));
    if (nums.length >= 2) {
      hours = nums;
      break;
    }
  }

  if (hours.length === 0) {
    throw new Error("Unable to detect hour headers");
  }

  /* ---------------------------------------------
     2. Extract Rows
  ---------------------------------------------- */
  const rowData: Record<
    string,
    number[] | { values: number[]; children: Record<string, number | "OFF"> }
  > = {};

  for (const [key, label] of Object.entries(rowMappings)) {
    const row = table.locator("tr").filter({ hasText: label }).first();
    await expect(row).toBeVisible();

    const cells = row.locator("td");
    const rawValues = (await cells.allInnerTexts()).slice(1);
    const parsed = rawValues.map(parseCellPreserveOff);

    const numericValues = parsed.map(v => (typeof v === "number" ? v : 0));

    // detect expandable row
    const expandControl = row.locator("a, span, img");
    const expandable = (await expandControl.count()) > 0;

    /* ---------- Flat Row ---------- */
    if (!expandable) {
      rowData[key] = align(numericValues, hours.length, 0);
      continue;
    }

    /* ---------- Expandable Row ---------- */
    await expandControl.first().click();

    const expandRow = row.locator("xpath=following-sibling::tr[1]");
    await expect(expandRow).toBeVisible({ timeout: 5000 });

    const subTable = expandRow.locator(subTableSelector);
    await expect(subTable).toBeVisible({ timeout: 5000 });

    const subRows = subTable.locator("tbody tr");

    const children: Record<string, number | "OFF"> = {};
    let totals: number[] = [];

    const subCount = await subRows.count();

    for (let i = 0; i < subCount; i++) {
      const subCells = subRows.nth(i).locator("td");
      if ((await subCells.count()) === 0) continue;

      /*const labelCell = subCells.nth(0);

      // collect ALL visible child labels (span + a)
      const spanLabels = await labelCell.locator("span").allInnerTexts();
      const anchorLabels = await labelCell.locator("a").allInnerTexts();

      const labels = [...spanLabels, ...anchorLabels]
        .map(l => l.trim())
        .filter(Boolean);

      if (labels.length === 0) continue;

      const values = (await subCells.allInnerTexts())
        .slice(1)
        .map(parseCellPreserveOff);

      const numeric = values.map(v => (typeof v === "number" ? v : 0));

      labels.forEach(labelText => {
        const childKey = normalizeKey(labelText);
        const value = values[0] ?? 0;

        children[childKey] = value;

        if (typeof value === "number") {
          totals = totals.length === 0
            ? [...numeric]
            : totals.map((t, idx) => t + (numeric[idx] ?? 0));
        }
      });
    }*/
   // ✅ FIXED: extract labels and values POSITIONALLY

const labelCell = subCells.nth(0);
const valueCell = subCells.nth(1);

// 1️⃣ Extract labels in UI order (span + a)
const labels = (await labelCell.locator("span, a").allInnerTexts())
  .map(t => t.trim())
  .filter(Boolean);

// 2️⃣ Extract values in SAME order (span + a)
const values = (await valueCell.locator("span, a").allInnerTexts())
  .map(parseCellPreserveOff);

// 3️⃣ Map label ↔ value by INDEX
labels.forEach((labelText, idx) => {
  const key = normalizeKey(labelText);
  const val = values[idx] ?? 0;

  children[key] = val;

  // totals must be numeric only
  if (typeof val === "number") {
    totals[idx] = (totals[idx] ?? 0) + val;
  }
});


    rowData[key] = {
      values: align(totals, hours.length, 0),
      children
    };
  }
  }
  /* ---------------------------------------------
     3. Build Final JSON
  ---------------------------------------------- */
  return hours.map((hour, index) => {
    const record: any = { hour };

    for (const key of Object.keys(rowData)) {
      const data: any = rowData[key];

      if (data.children) {
        record[key] = {
          total: data.values[index] ?? 0,
          children: Object.fromEntries(
            Object.entries(data.children).map(([cKey, cVal]) => [
              cKey,
              typeof cVal === "number" ? cVal : "OFF"
            ])
          )
        };
      } else {
        record[key] = data[index] ?? 0;
      }
    }

    return record;
  });
}
