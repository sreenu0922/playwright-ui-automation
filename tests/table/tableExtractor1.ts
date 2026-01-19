import { Page, expect } from "@playwright/test";

/* =========================================================
   HELPERS
========================================================= */
function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^\w]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

function normalizeNumber(v: string | null): number {
  if (!v) return 0;
  const t = v.replace(/,/g, "").trim();
  if (t === "" || t.toUpperCase() === "NA") return 0;
  const n = Number(t);
  return isNaN(n) ? 0 : n;
}

function align(values: any[], size: number) {
  const out = [...values];
  while (out.length < size) out.push(0);
  return out.slice(0, size);
}

/* =========================================================
   TYPES
========================================================= */
export type TableExtractConfig = {
  tableSelector: string;
  rowMappings: Record<string, string>;
};

/* =========================================================
   FINAL EXTRACTOR
========================================================= */
export async function extractTimeSeriesTable(
  page: Page,
  config: TableExtractConfig
) {
  const { tableSelector, rowMappings } = config;

  const table = page.locator(tableSelector).first();
  await expect(table).toBeVisible();

  /* -------------------------------------------------------
     1️⃣ Detect hour columns automatically
  ------------------------------------------------------- */
  let columns: number[] = [];
  const rows = table.locator("tr");

  for (let i = 0; i < await rows.count(); i++) {
    const texts = await rows.nth(i).locator("th,td").allTextContents();
    const nums = texts
      .map(t => t.trim())
      .filter(t => /^\d+$/.test(t))
      .map(Number);

    if (nums.length >= 2) {
      columns = nums;
      break;
    }
  }

  if (!columns.length) {
    throw new Error("❌ Unable to detect hour headers");
  }

  /* -------------------------------------------------------
     2️⃣ Read configured rows
  ------------------------------------------------------- */
  const rowData: Record<
    string,
    { values: number[]; children?: Record<string, any[]> }
  > = {};

  for (const [key, label] of Object.entries(rowMappings)) {
    const row = table.locator("tr").filter({ hasText: label }).first();
    await expect(row).toBeVisible();

    const tds = row.locator("td");
    const flat = (await tds.allTextContents())
      .slice(1)
      .map(normalizeNumber);

    const expander = row.locator("a, span");
    const expandable = (await expander.count()) > 0;

    /* ---------------- FLAT ROW ---------------- */
    if (!expandable) {
      rowData[key] = {
        values: align(flat, columns.length)
      };
      continue;
    }

    /* ---------------- EXPANDABLE ROW ---------------- */
    await expander.first().click();

    const expandRow = row.locator("xpath=following-sibling::tr[1]");
    await expect(expandRow).toBeVisible();

    const subTable = expandRow.locator("table");
    await expect(subTable).toBeVisible();

    const subRows = subTable.locator("tbody tr");

    const totals = Array(columns.length).fill(0);
    const children: Record<string, any[]> = {};

    for (let r = 0; r < await subRows.count(); r++) {
      const cells = subRows.nth(r).locator("td");
      if ((await cells.count()) < 2) continue;

      /* child label */
      const labelCell = cells.first();
      const labelText = (await labelCell.innerText()).trim();
      const childKey = normalizeKey(labelText);

      const values: any[] = [];

      for (let c = 1; c < await cells.count(); c++) {
        const cell = cells.nth(c);

        let pushed = false;

        /* OFF / ON (span) */
        const span = cell.locator("span.textStyle_sched");
        if (await span.count()) {
          const txt = (await span.first().innerText()).trim();
          if (txt === "OFF" || txt === "ON") {
            values.push(txt);
            pushed = true;
          }
        }

        /* numeric anchor */
        const link = cell.locator("a");
        if (!pushed && await link.count()) {
          values.push(normalizeNumber(await link.first().innerText()));
          pushed = true;
        }

        /* fallback */
        if (!pushed) {
          values.push(normalizeNumber(await cell.innerText()));
        }
      }

      const aligned = align(values, columns.length);
      children[childKey] = aligned;

      aligned.forEach((v, i) => {
        if (typeof v === "number") totals[i] += v;
      });
    }

    rowData[key] = {
      values: totals,
      children
    };
  }

  /* -------------------------------------------------------
     3️⃣ Build final JSON
  ------------------------------------------------------- */
  return columns.map((hour, index) => {
    const record: any = { hour };

    for (const key of Object.keys(rowData)) {
      const data = rowData[key];

      if (data.children && Object.keys(data.children).length) {
        record[key] = {
          total: data.values[index] ?? 0,
          children: Object.fromEntries(
            Object.entries(data.children).map(([cKey, cVals]) => [
              cKey,
              cVals[index]
            ])
          )
        };
      } else {
        record[key] = data.values[index] ?? 0;
      }
    }

    return record;
  });
}
