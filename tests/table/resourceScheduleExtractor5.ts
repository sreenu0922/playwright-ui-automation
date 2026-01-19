import { Page, expect } from "@playwright/test";

/* =========================================================
   Helpers
========================================================= */

function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function parseCellValue(text: string): number | string | null {
  if (!text) return null;

  const t = text.trim();
  if (t === "" || t.toUpperCase() === "NA") return null;
  if (t.toUpperCase() === "OFF") return "OFF";

  const num = Number(t.replace(/,/g, ""));
  return isNaN(num) ? null : num;
}

/* =========================================================
   Types
========================================================= */

type ChildMap = Record<string, number | string | null>;

type RowData =
  | number[]
  | {
      values: number[];
      children: Record<string, (number | string | null)[]>;
    };

export type ExtractConfig = {
  tableSelector: string;
  rowMappings: Record<string, string>;
};

/* =========================================================
   CORE EXTRACTOR
========================================================= */

export async function extractTimeSeriesTable(
  page: Page,
  config: ExtractConfig
) {
  const { tableSelector, rowMappings } = config;

  const table = page.locator(tableSelector);
  await expect(table).toBeVisible();

  /* -------------------------------
     Detect HOURS from header
  -------------------------------- */
  const headerCells = table.locator("thead th");
  const headerTexts = await headerCells.allTextContents();

  const hours = headerTexts
    .map(h => Number(h.trim()))
    .filter(n => !isNaN(n));

  if (hours.length === 0) {
    throw new Error("❌ Unable to detect hour columns");
  }

  console.log("🕒 HOURS:", hours);

  /* -------------------------------
     Process rows
  -------------------------------- */
  const rowData: Record<string, RowData> = {};

  for (const [key, label] of Object.entries(rowMappings)) {
    console.log("\n🔍 Processing:", label);

    const row = table.locator("tbody tr").filter({ hasText: label }).first();
    await expect(row).toBeVisible();

    const cells = row.locator("td");
    const cellTexts = await cells.allTextContents();

    const flatValues = cellTexts
      .slice(1)
      .map(v => parseCellValue(v))
      .map(v => (typeof v === "number" ? v : 0));

    /* ---------- Detect expandable ---------- */
    const expandLink = row.locator("a");
    const isExpandable = (await expandLink.count()) > 0;

    if (!isExpandable) {
      rowData[key] = flatValues;
      continue;
    }

    /* ---------- Expand ---------- */
    await expandLink.first().click();

    const expandRow = row.locator("xpath=following-sibling::tr[1]");
    await expect(expandRow).toBeVisible();

    const childTable = expandRow.locator("table");
    await expect(childTable).toBeVisible();

    const childRows = childTable.locator("tbody tr");

    const children: Record<string, (number | string | null)[]> = {};
    let totals: number[] = [];

    const childCount = await childRows.count();
    console.log("👶 Child rows:", childCount);

    for (let i = 0; i < childCount; i++) {
      const r = childRows.nth(i);
      const tds = r.locator("td");
      if ((await tds.count()) === 0) continue;

      /* ---- Child label may come from multiple spans/a ---- */
      const labelCell = tds.first();
      const labelParts = await labelCell
        .locator("span, a")
        .allTextContents();

      const childKey = normalizeKey(labelParts.join("_"));

      const rawValues = await tds
        .nth(1)
        .locator("span, a")
        .allTextContents();

      const parsedValues = rawValues.map(parseCellValue);

      console.log("   ➤", childKey, parsedValues);

      children[childKey] = parsedValues;

      parsedValues.forEach((v, idx) => {
        if (typeof v === "number") {
          totals[idx] = (totals[idx] ?? 0) + v;
        }
      });
    }

    rowData[key] = {
      values: totals,
      children
    };
  }

  /* -------------------------------
     Build FINAL JSON
  -------------------------------- */
  const result = hours.map((hour, idx) => {
    const record: any = { hour };

    for (const key of Object.keys(rowData)) {
      const data = rowData[key];

      if (Array.isArray(data)) {
        record[key] = data[idx] ?? 0;
      } else {
        record[key] = {
          total: data.values[idx] ?? 0,
          children: Object.fromEntries(
            Object.entries(data.children).map(([k, v]) => [
              k,
              v[idx] ?? null
            ])
          )
        };
      }
    }

    return record;
  });

  return result;
}
