import { Page, expect } from "@playwright/test";

/* ----------------------------------
   Common helpers
----------------------------------- */
export function normalize(value: string | null) {
  if (!value) return null;

  const v = value.trim();
  if (v === "" || v.toUpperCase() === "NA") return null;

  return isNaN(Number(v)) ? v : Number(v);
}

/* ----------------------------------
   Types
----------------------------------- */
export type TimeSeriesRowMap = Record<string, string>;

export type TableExtractConfig = {
  /** CSS selector or #id */
  tableSelector: string;

  /** Header row index (default: 0) */
  headerRowIndex?: number;

  /** Label column index (default: 0) */
  labelColumnIndex?: number;

  /** key → visible row label mapping */
  rowMappings: TimeSeriesRowMap;
};

/* ----------------------------------
   Generic extractor
----------------------------------- */
export async function extractTimeSeriesTable(
  page: Page,
  config: TableExtractConfig
) {
  const {
    tableSelector,
    headerRowIndex = 0,
    labelColumnIndex = 0,
    rowMappings
  } = config;

  const table = page.locator(tableSelector).first();
  await expect(table).toBeVisible();

  /* -----------------------------
     Read column headers
  ------------------------------ */
  const headerTexts = await table
    .locator("tr")
    .nth(headerRowIndex)
    .locator("th")
    .allTextContents();

  const columns = headerTexts
    .slice(labelColumnIndex + 1)
    .map(h => Number(h.trim()));

  if (columns.some(isNaN)) {
    throw new Error(`❌ Invalid column headers in ${tableSelector}`);
  }

  /* -----------------------------
     Read rows dynamically
  ------------------------------ */
  const readRowByLabel = async (label: string) => {
    const row = table.locator("tr").filter({ hasText: label });
    await expect(row).toHaveCount(1);

    const cells = await row.locator("td").allTextContents();

    return cells
      .slice(labelColumnIndex + 1)
      .map(normalize);
  };

  const rowData: Record<string, any[]> = {};

  for (const [key, label] of Object.entries(rowMappings)) {
    rowData[key] = await readRowByLabel(label);
  }

  /* -----------------------------
     Build time-series JSON
  ------------------------------ */
  return columns.map((col, index) => {
    const record: any = { hour: col };

    for (const key of Object.keys(rowData)) {
      record[key] = rowData[key][index];
    }

    return record;
  });
}
