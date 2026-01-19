import { Page } from "@playwright/test";

/* ============================
   🔹 NORMALIZATION
============================ */

function normalize(value: string | null) {
  if (!value) return null;

  const v = value.trim();
  if (v === "" || v.toUpperCase() === "NA") return null;

  return isNaN(Number(v)) ? v : Number(v);
}

/* ============================
   🔹 READ ONE TABLE → ROW JSON
============================ */

async function readTableAsRowJson(
  page: Page,
  tableSelector: string
): Promise<any[]> {

  // Read header row
  const headers = await page
    .locator(`${tableSelector} tr:first-child th, ${tableSelector} tr:first-child td`)
    .allTextContents();

  const cleanHeaders = headers.map((h, i) =>
    h.trim() || `column_${i + 1}`
  );

  const rows = page.locator(`${tableSelector} tr`);
  const rowCount = await rows.count();

  const tableData: any[] = [];

  for (let i = 1; i < rowCount; i++) {
    const cells = await rows.nth(i).locator("td").allTextContents();
    if (!cells.length) continue;

    const rowObj: any = {};

    cells.forEach((cell, index) => {
      rowObj[cleanHeaders[index]] = normalize(cell);
    });

    // skip empty rows
    if (Object.values(rowObj).some(v => v !== null)) {
      tableData.push(rowObj);
    }
  }

  return tableData;
}

/* ============================
   🔹 ROW JSON → COLUMN JSON
============================ */

function rowJsonToColumnJson(rowJson: any[]) {
  if (!rowJson.length) return {};

  const columnJson: any = {};
  const headers = Object.keys(rowJson[0]);

  headers.forEach(header => {
    columnJson[header] = rowJson.map(row => row[header] ?? null);
  });

  return columnJson;
}

/* ============================
   🔹 AUTO-DETECT ALL TABLES
============================ */

export async function extractAllTables(
  page: Page
): Promise<any[]> {

  const tables = page.locator("table");
  const tableCount = await tables.count();

  const result: any[] = [];

  for (let i = 0; i < tableCount; i++) {
    const selector = `table:nth-of-type(${i + 1})`;

    const rowJson = await readTableAsRowJson(page, selector);
    if (!rowJson.length) continue;

    const columnJson = rowJsonToColumnJson(rowJson);

    result.push({
      tableIndex: i + 1,
      rowJson,
      columnJson
    });
  }

  return result;
}
