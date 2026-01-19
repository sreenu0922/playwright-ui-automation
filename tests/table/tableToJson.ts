import { Page, expect } from "@playwright/test";

/* ============================
   Helpers
============================ */

function normalizeKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function parseValue(text: string | null): number | string | null {
  if (!text) return null;
  const t = text.trim();
  if (t === "" || t.toUpperCase() === "NA") return null;
  if (t === "ON" || t === "OFF") return t;

  const num = Number(t.replace(/,/g, ""));
  return isNaN(num) ? t : num;
}

/* ============================
   Core extractor
============================ */

export async function tableToJson(
  page: Page,
  tableSelector: string
) {
  const table = page.locator(tableSelector);
  await expect(table).toBeVisible();

  const rows = table.locator("tr");
  const rowCount = await rows.count();

  const nodes: any[] = [];
  let currentParent: any | null = null;

  for (let i = 0; i < rowCount; i++) {
    const row = rows.nth(i);
    const tds = row.locator("td");

    if ((await tds.count()) === 0) continue;

    const label = (await tds.first().innerText()).trim();

    const values = await tds.evaluateAll(cells =>
      cells.slice(1).map(td => (td as HTMLElement).innerText.trim())
    );

    const parsedValues = values.map(parseValue);

    const node: any = {
      label: normalizeKey(label),
      values: parsedValues,
      children: []
    };

    /* ---------- Rule: sub-table ---------- */
    const subTable = row.locator("table");
    if ((await subTable.count()) > 0) {
      currentParent = node;
      nodes.push(node);
      continue;
    }

    /* ---------- Rule: td contains <a>/<span> ---------- */
    const links = row.locator("a, span");
    if ((await links.count()) > 0) {
      const children = await links.evaluateAll(els =>
        els.map(el => ({
          label: el.textContent?.trim() || "",
          values: [],
          children: []
        }))
      );

      children.forEach(c =>
        node.children.push({
          label: normalizeKey(c.label),
          values: [],
          children: []
        })
      );
    }

    /* ---------- Rule: no numeric data → parent ---------- */
    const hasData = parsedValues.some(v => typeof v === "number");

    if (!hasData) {
      currentParent = node;
      nodes.push(node);
    } else if (currentParent) {
      currentParent.children.push(node);
    } else {
      nodes.push(node);
    }
  }

  return nodes;
}
