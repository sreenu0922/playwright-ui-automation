import { Page, expect } from "@playwright/test";

/* ----------------------------------
   Common helpers (UNCHANGED)
----------------------------------- */
export function normalize(value: string | null) {
  if (!value) return null;

  const v = value.trim();
  if (v === "" || v.toUpperCase() === "NA") return null;

  return isNaN(Number(v)) ? v : Number(v);
}

/* ----------------------------------
   Types (UNCHANGED)
----------------------------------- */
export type TimeSeriesRowMap = Record<string, string>;

export type TableExtractConfig = {
  tableSelector: string;
  headerRowIndex?: number;
  labelColumnIndex?: number;

  /** key → visible row label mapping */
  rowMappings: TimeSeriesRowMap;

  /** 🔥 NEW (optional): selector for inner sub-table */
  subTableSelector?: string;
};

/* ----------------------------------
   UPDATED Generic extractor
----------------------------------- */
export async function extractTimeSeriesTable(
  page: Page,
  config: TableExtractConfig
) {
  const {
    tableSelector,
    headerRowIndex = 0,
    labelColumnIndex = 0,
    rowMappings,
    subTableSelector = 'table[id*="child"], table.innerTableSched' // 🔥 NEW default
  } = config;

  const table = page.locator(tableSelector);
  await expect(table).toBeVisible();

  /* -----------------------------
     Read column headers (UNCHANGED)
  ------------------------------ */
  const headerTexts = await table
    .locator("tr")
    .nth(headerRowIndex)
    .locator("th")
    .allTextContents();

  const columns = headerTexts
    .slice(labelColumnIndex + 1)
    .map(h => Number(h.trim()));

  if (columns.length === 0 || columns.some(isNaN)) {
    throw new Error(`❌ Invalid column headers in ${tableSelector}`);
  }

  /* -----------------------------
     UPDATED row reader
  ------------------------------ */
  const readRowByLabel = async (label: string) => {

    const row = table.locator("tr").filter({ hasText: label }).first();
    await expect(row).toBeVisible();

    const cells = row.locator("td");
    if (await cells.count() === 0) return [];

    // 🔥 NEW: check if expandable
    const expandIcon = row.locator("a, img, span");
    const isExpandable = (await expandIcon.count()) > 0;

    /* -----------------------------
       CASE 1: FLAT ROW (old behavior)
    ------------------------------ */
    if (!isExpandable) {
      const values = await cells.allTextContents();
      return values
        .slice(labelColumnIndex + 1)
        .map(normalize);
    }

    /* -----------------------------
       CASE 2: EXPANDABLE ROW (NEW)
    ------------------------------ */
    await expandIcon.first().click();

    const subTable = table.locator(subTableSelector).first();
    await expect(subTable).toBeVisible();

    const subRows = subTable.locator("tbody tr");
    const count = await subRows.count();

    let totals: number[] = [];

    for (let i = 0; i < count; i++) {
      const subCells = subRows.nth(i).locator("td");
      if (await subCells.count() === 0) continue;

      const values = (await subCells.allTextContents())
        .slice(labelColumnIndex + 1)
        .map(v => Number(v) || 0);

      if (totals.length === 0) {
        totals = [...values];
      } else {
        totals = totals.map(
          (t, idx) => t + (values[idx] ?? 0)
        );
      }
    }

    return totals;
  };

  /* -----------------------------
     Read all configured rows
  ------------------------------ */
  const rowData: Record<string, any[]> = {};

  for (const [key, label] of Object.entries(rowMappings)) {
    rowData[key] = await readRowByLabel(label);
  }

  /* -----------------------------
     Build time-series JSON (UNCHANGED)
  ------------------------------ */
  return columns.map((col, index) => {
    const record: any = { hour: col };

    for (const key of Object.keys(rowData)) {
      record[key] = rowData[key][index] ?? null;
    }

    return record;
  });
}
