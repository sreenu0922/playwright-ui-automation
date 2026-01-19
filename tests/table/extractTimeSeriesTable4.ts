import { Page, expect } from "@playwright/test";

/* =========================================
   Helpers
========================================= */

function normalizeKey(text: string): string {
  return text
    .replace(/^\+/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function parseValueWithState(text: string): {
  value: number;
  state: string | null;
} {
  if (!text) return { value: 0, state: null };

  const t = text.trim().toUpperCase();

  if (t === "ON" || t === "OFF") {
    return { value: 0, state: t };
  }

  if (t === "" || t === "NA") {
    return { value: 0, state: null };
  }

  const cleaned = t.replace(/,/g, "").replace(/[^\d.-]/g, "");
  const num = Number(cleaned);

  return {
    value: isNaN(num) ? 0 : num,
    state: null
  };
}

function alignToColumns<T>(values: T[], count: number): T[] {
  const out = [...values];
  while (out.length < count) out.push(values[0] as T);
  return out.slice(0, count);
}

async function getRowTexts(row: any): Promise<string[]> {
  return row.locator("td").evaluateAll(
    (tds: HTMLElement[]) => tds.map(td => td.innerText.trim())
  );
}

function isParentRow(label: string): boolean {
  return label.trim().startsWith("+ ");
}

/* =========================================
   Types
========================================= */

export type TableExtractConfig = {
  tableSelector: string;
  rowMappings: Record<string, string>;
};

/* =========================================
   FINAL EXTRACTOR
========================================= */

export async function extractTimeSeriesTable(
  page: Page,
  config: TableExtractConfig
) {
  const { tableSelector, rowMappings } = config;

  const table = page.locator(tableSelector);
  await expect(table).toBeVisible();

  /* ---------- Detect hours ---------- */
  const rows = table.locator("tr");
  let hours: number[] = [];

  for (let i = 0; i < await rows.count(); i++) {
    const texts = await rows.nth(i).locator("th, td").allTextContents();
    const nums = texts.filter(t => /^\d+$/.test(t.trim())).map(Number);
    if (nums.length >= 2) {
      hours = nums;
      break;
    }
  }

  if (!hours.length) {
    throw new Error("Unable to detect hour columns");
  }

  /* ---------- Storage ---------- */
  const rowData: Record<
    string,
    {
      values: number[];
      children?: Record<
        string,
        { value: number; state: string | null }[]
      >;
    }
  > = {};

  /* ---------- Read each mapped row ---------- */
  for (const [key, label] of Object.entries(rowMappings)) {
    const row = table.locator("tr").filter({ hasText: label }).first();
    await expect(row).toBeVisible();

    const texts = await getRowTexts(row);
    const parentValues = texts
      .slice(1)
      .map(parseValueWithState)
      .map(v => v.value);

    /* ---------- Non-expandable row ---------- */
    if (!isParentRow(texts[0])) {
      rowData[key] = {
        values: alignToColumns(parentValues, hours.length)
      };
      continue;
    }

    /* ---------- Expandable parent ---------- */
    let totals: number[] = [];
    const children: Record<
      string,
      { value: number; state: string | null }[]
    > = {};

    let next = row.locator("xpath=following-sibling::tr[1]");

    while ((await next.count()) > 0) {
      const childTexts = await getRowTexts(next);
      if (!childTexts.length) break;

      // stop at next parent
      if (isParentRow(childTexts[0])) break;

      const childKey = normalizeKey(childTexts[0]);
      const parsed = childTexts
        .slice(1)
        .map(parseValueWithState);

      children[childKey] = alignToColumns(parsed, hours.length);

      parsed.forEach((p, idx) => {
        totals[idx] = (totals[idx] ?? 0) + p.value;
      });

      next = next.locator("xpath=following-sibling::tr[1]");
    }

    rowData[key] = {
      values: alignToColumns(totals, hours.length),
      children
    };
  }

  /* ---------- Build final JSON ---------- */
  return hours.map((hour, index) => {
    const record: any = { hour };

    for (const key of Object.keys(rowData)) {
      const data = rowData[key];

      if (data.children) {
        record[key] = {
          total: data.values[index] ?? 0,
          children: Object.fromEntries(
            Object.entries(data.children).map(([cKey, cVals]) => [
              cKey,
              {
                value: cVals[index]?.value ?? 0,
                state: cVals[index]?.state ?? null
              }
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
