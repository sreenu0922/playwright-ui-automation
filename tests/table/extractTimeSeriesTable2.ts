// import { Page, expect, test } from "@playwright/test";
// import fs from "fs";

// /* =====================================================
//    Helpers
// ===================================================== */

// function normalizeNumber(v: string | null): number {
//   if (!v) return 0;
//   const t = v.replace(/,/g, "").replace(/[^\d.-]/g, "").trim();
//   if (t === "" || t.toUpperCase() === "NA" || t === "-") return 0;
//   const n = Number(t);
//   return isNaN(n) ? 0 : n;
// }

// function normalizeKey(label: string): string {
//   return label
//     .replace(/^\+/, "")
//     .trim()
//     .toLowerCase()
//     .replace(/\s+/g, "_");
// }

// function align(values: number[], size: number): number[] {
//   return Array.from({ length: size }, (_, i) => values[i] ?? 0);
// }

// async function getRowTexts(row: any): Promise<string[]> {
//   return row.locator("td").evaluateAll(
//     (tds: HTMLElement[]) => tds.map(td => td.innerText.trim())
//   );
// }

// function isSectionHeaderRow(texts: string[]): boolean {
//   return texts.length > 0 && texts.slice(1).every(t => t === "");
// }

// /* =====================================================
//    Strategy detection
// ===================================================== */

// type Strategy = "FLAT" | "INNER_TABLE" | "INLINE_ROWS";

// async function detectStrategy(table: any, row: any): Promise<Strategy> {
//   const nextRow = row.locator("xpath=following-sibling::tr[1]");

//   if ((await nextRow.count()) === 0) return "FLAT";
//   if ((await nextRow.locator("table").count()) > 0) return "INNER_TABLE";

//   const label = (await row.locator("td").first().innerText()).trim();
//   const nextLabel = (await nextRow.locator("td").first().innerText()).trim();

//   if (label.startsWith("+ ") && !nextLabel.startsWith("+ ")) {
//     return "INLINE_ROWS";
//   }

//   return "FLAT";
// }

// /* =====================================================
//    Main extractor
// ===================================================== */

// export async function extractTimeSeriesTable(
//   page: Page,
//   tableSelector: string
// ) {
//   const table = page.locator(tableSelector);
//   await expect(table).toBeVisible();

//   /* ---------- Detect hours ---------- */
//   const rows = table.locator("tr");
//   let hours: number[] = [];

//   for (let i = 0; i < await rows.count(); i++) {
//     const texts = await rows.nth(i).locator("th,td").allTextContents();
//     const nums = texts.filter(t => /^\d+$/.test(t.trim())).map(Number);
//     if (nums.length >= 2) {
//       hours = nums;
//       break;
//     }
//   }

//   if (!hours.length) {
//     throw new Error("Unable to detect hour headers");
//   }

//   /* ---------- Scan table ---------- */
//   let currentSection: string | null = null;
//   const sections: Record<
//     string,
//     Record<string, number[] | { values: number[]; children: Record<string, number[]> }>
//   > = {};

//   for (let i = 0; i < await rows.count(); i++) {
//     const row = rows.nth(i);
//     const texts = await getRowTexts(row);
//     if (!texts.length) continue;

//     /* ----- Section header ----- */
//     if (isSectionHeaderRow(texts)) {
//       currentSection = normalizeKey(texts[0]).replace("_load", "Load");
//       sections[currentSection] = {};
//       continue;
//     }

//     if (!currentSection) continue;

//     const label = texts[0];
//     const key = normalizeKey(label);
//     const flatValues = align(
//       texts.slice(1).map(normalizeNumber),
//       hours.length
//     );

//     const strategy = await detectStrategy(table, row);

//     /* ----- Flat ----- */
//     if (strategy === "FLAT") {
//       sections[currentSection][key] = flatValues;
//       continue;
//     }

//     /* ----- Inner table ----- */
//     if (strategy === "INNER_TABLE") {
//       const expandRow = row.locator("xpath=following-sibling::tr[1]");
//       const subRows = expandRow.locator("table tbody tr");

//       let totals: number[] = [];
//       const children: Record<string, number[]> = {};

//       for (let j = 0; j < await subRows.count(); j++) {
//         const r = subRows.nth(j);
//         const t = await getRowTexts(r);
//         const childKey = normalizeKey(t[0]);
//         const vals = align(t.slice(1).map(normalizeNumber), hours.length);

//         children[childKey] = vals;
//         totals = totals.length
//           ? totals.map((v, k) => v + vals[k])
//           : [...vals];
//       }

//       sections[currentSection][key] = {
//         values: align(totals, hours.length),
//         children
//       };
//       continue;
//     }

//     /* ----- Inline hierarchy ----- */
//     if (strategy === "INLINE_ROWS") {
//       let totals: number[] = [];
//       const children: Record<string, number[]> = {};

//       for (let j = i + 1; j < await rows.count(); j++) {
//         const r = rows.nth(j);
//         const t = await getRowTexts(r);
//         if (t[0].startsWith("+ ")) break;

//         const childKey = normalizeKey(t[0]);
//         const vals = align(t.slice(1).map(normalizeNumber), hours.length);

//         children[childKey] = vals;
//         totals = totals.length
//           ? totals.map((v, k) => v + vals[k])
//           : [...vals];
//       }

//       sections[currentSection][key] = {
//         values: align(totals, hours.length),
//         children
//       };
//     }
//   }

//   /* ---------- Build JSON ---------- */
//   return hours.map((hour, idx) => {
//     const record: any = { hour };

//     for (const section of Object.keys(sections)) {
//       record[section] = {};
//       for (const key of Object.keys(sections[section])) {
//         const data: any = sections[section][key];

//         record[section][key] = data.children
//           ? {
//               total: data.values[idx],
//               children: Object.fromEntries(
//                 Object.entries(data.children).map(([k, v]) => [k, v[idx]])
//               )
//             }
//           : data[idx];
//       }
//     }
//     return record;
//   });
// }

// /* =====================================================
//    Example TEST (unchanged usage)
// ===================================================== */

// test("Save hourly data table as JSON", async ({ page }) => {
//   await page.goto('file:///Users/srinivas/Documents/Playwrite/playwright-ui-automation/tests/index.html');

//   const result = await extractTimeSeriesTable(
//     page,
//     "#peak-load-table"
//   );

//   fs.writeFileSync(
//     "hourly-data.json",
//     JSON.stringify(result, null, 2)
//   );

//   console.log("Saved hourly-data.json");
// });




// import { Page, expect } from "@playwright/test";

// /* =====================================================
//    Helpers
// ===================================================== */

// function normalizeNumber(v: string | null): number {
//   if (!v) return 0;
//   const t = v.replace(/,/g, "").replace(/[^\d.-]/g, "").trim();
//   if (t === "" || t.toUpperCase() === "NA" || t === "-") return 0;
//   const n = Number(t);
//   return isNaN(n) ? 0 : n;
// }

// function normalizeKey(label: string): string {
//   return label
//     .replace(/^\+/, "")
//     .trim()
//     .toLowerCase()
//     .replace(/\s+/g, "_");
// }

// function align(values: number[], size: number): number[] {
//   return Array.from({ length: size }, (_, i) => values[i] ?? 0);
// }

// async function getRowTexts(row: any): Promise<string[]> {
//   return row.locator("td").evaluateAll(
//     (tds: HTMLElement[]) => tds.map(td => td.innerText.trim())
//   );
// }

// function isSectionHeaderRow(texts: string[]): boolean {
//   // e.g. "Hourly Load", "Peak Load"
//   return texts.length > 0 && texts.slice(1).every(t => t === "");
// }

// type Strategy = "FLAT" | "INNER_TABLE" | "INLINE_ROWS";

// async function detectStrategy(table: any, row: any): Promise<Strategy> {
//   const nextRow = row.locator("xpath=following-sibling::tr[1]");

//   if ((await nextRow.count()) === 0) return "FLAT";
//   if ((await nextRow.locator("table").count()) > 0) return "INNER_TABLE";

//   const label = (await row.locator("td").first().innerText()).trim();
//   const nextLabel = (await nextRow.locator("td").first().innerText()).trim();

//   if (label.startsWith("+ ") && !nextLabel.startsWith("+ ")) {
//     return "INLINE_ROWS";
//   }

//   return "FLAT";
// }

// /* =====================================================
//    MAIN EXTRACTOR (TEST-COMPATIBLE)
// ===================================================== */

// export async function extractTimeSeriesTable(
//   page: Page,
//   config: {
//     tableSelector: string;
//     rowMappings: Record<string, string>;
//   }
// ) {
//   const { tableSelector, rowMappings } = config;

//   const table = page.locator(tableSelector);
//   await expect(table).toBeVisible();

//   /* ---------- Detect hours ---------- */
//   const rows = table.locator("tr");
//   let hours: number[] = [];

//   for (let i = 0; i < await rows.count(); i++) {
//     const texts = await rows.nth(i).locator("th,td").allTextContents();
//     const nums = texts.filter(t => /^\d+$/.test(t.trim())).map(Number);
//     if (nums.length >= 2) {
//       hours = nums;
//       break;
//     }
//   }

//   if (!hours.length) {
//     throw new Error("❌ Unable to detect hour headers");
//   }

//   /* ---------- Scan table ---------- */
//   let currentSection: string | null = null;

//   const sectionData: Record<
//     string,
//     Record<string, number[] | { values: number[]; children: Record<string, number[]> }>
//   > = {};

//   for (let i = 0; i < await rows.count(); i++) {
//     const row = rows.nth(i);
//     const texts = await getRowTexts(row);
//     if (!texts.length) continue;

//     /* ----- Section header ----- */
//     if (isSectionHeaderRow(texts)) {
//       currentSection = normalizeKey(texts[0]).replace("_load", "Load");
//       sectionData[currentSection] = {};
//       continue;
//     }

//     if (!currentSection) continue;

//     const rawLabel = texts[0];
//     const cleanLabel = rawLabel.replace(/^\+/, "").trim();

//     // Only process rows defined in rowMappings
//     if (!Object.values(rowMappings).includes(cleanLabel)) {
//       continue;
//     }

//     const key = normalizeKey(cleanLabel);
//     const flatValues = align(
//       texts.slice(1).map(normalizeNumber),
//       hours.length
//     );

//     const strategy = await detectStrategy(table, row);

//     /* ----- FLAT ROW ----- */
//     if (strategy === "FLAT") {
//       sectionData[currentSection][key] = flatValues;
//       continue;
//     }

//     /* ----- INNER TABLE ----- */
//     if (strategy === "INNER_TABLE") {
//       const expandRow = row.locator("xpath=following-sibling::tr[1]");
//       const subRows = expandRow.locator("table tbody tr");

//       let totals: number[] = [];
//       const children: Record<string, number[]> = {};

//       for (let j = 0; j < await subRows.count(); j++) {
//         const r = subRows.nth(j);
//         const t = await getRowTexts(r);
//         const childKey = normalizeKey(t[0]);
//         const vals = align(t.slice(1).map(normalizeNumber), hours.length);

//         children[childKey] = vals;
//         totals = totals.length
//           ? totals.map((v, k) => v + vals[k])
//           : [...vals];
//       }

//       sectionData[currentSection][key] = {
//         values: align(totals, hours.length),
//         children
//       };
//       continue;
//     }

//     /* ----- INLINE ROWS ----- */
//     if (strategy === "INLINE_ROWS") {
//       let totals: number[] = [];
//       const children: Record<string, number[]> = {};

//       for (let j = i + 1; j < await rows.count(); j++) {
//         const r = rows.nth(j);
//         const t = await getRowTexts(r);
//         if (t[0].startsWith("+ ")) break;

//         const childKey = normalizeKey(t[0]);
//         const vals = align(t.slice(1).map(normalizeNumber), hours.length);

//         children[childKey] = vals;
//         totals = totals.length
//           ? totals.map((v, k) => v + vals[k])
//           : [...vals];
//       }

//       sectionData[currentSection][key] = {
//         values: align(totals, hours.length),
//         children
//       };
//     }
//   }

//   /* ---------- Build final JSON ---------- */
//   return hours.map((hour, idx) => {
//     const record: any = { hour };

//     for (const section of Object.keys(sectionData)) {
//       record[section] = {};
//       for (const key of Object.keys(sectionData[section])) {
//         const data: any = sectionData[section][key];

//         record[section][key] = data.children
//           ? {
//               total: data.values[idx],
//               children: Object.fromEntries(
//                 Object.entries(data.children).map(([k, v]) => [k, v[idx]])
//               )
//             }
//           : data[idx];
//       }
//     }
//     return record;
//   });
// }




import { Page, expect } from "@playwright/test";

/* =====================================================
   Helpers
===================================================== */

function normalizeNumber(v: string | null): number {
  if (!v) return 0;
  const t = v.replace(/,/g, "").replace(/[^\d.-]/g, "").trim();
  if (t === "" || t.toUpperCase() === "NA" || t === "-") return 0;
  const n = Number(t);
  return isNaN(n) ? 0 : n;
}

function normalizeKey(label: string): string {
  return label
    .replace(/^\+/, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function align(values: number[], size: number): number[] {
  return Array.from({ length: size }, (_, i) => values[i] ?? 0);
}

async function getRowTexts(row: any): Promise<string[]> {
  return row.locator("td").evaluateAll(
    (tds: HTMLElement[]) => tds.map(td => td.innerText.trim())
  );
}

function isSectionHeaderRow(texts: string[]): boolean {
  // e.g. "Hourly Load", "Peak Load"
  return texts.length > 0 && texts.slice(1).every(t => t === "");
}

/* =====================================================
   Expand strategy detection
===================================================== */

type Strategy = "FLAT" | "INNER_TABLE" | "INLINE_ROWS";

async function detectStrategy(table: any, row: any): Promise<Strategy> {
  const nextRow = row.locator("xpath=following-sibling::tr[1]");

  if ((await nextRow.count()) === 0) return "FLAT";
  if ((await nextRow.locator("table").count()) > 0) return "INNER_TABLE";

  const label = (await row.locator("td").first().innerText()).trim();
  const nextLabel = (await nextRow.locator("td").first().innerText()).trim();

  if (label.startsWith("+ ") && !nextLabel.startsWith("+ ")) {
    return "INLINE_ROWS";
  }

  return "FLAT";
}

/* =====================================================
   MAIN EXTRACTOR (TEST-COMPATIBLE)
===================================================== */

export async function extractTimeSeriesTable(
  page: Page,
  config: {
    tableSelector: string;
    rowMappings: Record<string, string>;
  }
) {
  const { tableSelector, rowMappings } = config;

  const table = page.locator(tableSelector).first();
  await expect(table).toBeVisible();

  /* ---------- Detect hours ---------- */
  const rows = table.locator("tr");
  let hours: number[] = [];

  for (let i = 0; i < await rows.count(); i++) {
    const texts = await rows.nth(i).locator("th,td").allTextContents();
    const nums = texts.filter(t => /^\d+$/.test(t.trim())).map(Number);
    if (nums.length >= 2) {
      hours = nums;
      break;
    }
  }

  if (!hours.length) {
    throw new Error("❌ Unable to detect hour headers");
  }

  /* ---------- Section container ----------
     IMPORTANT FIX:
     If no section headers exist, we default to "resources"
  --------------------------------------- */
  let currentSection: string | null = "resources";

  const sectionData: Record<
    string,
    Record<
      string,
      number[] | { values: number[]; children: Record<string, number[]> }
    >
  > = {
    resources: {}
  };

  /* ---------- Scan table ---------- */
  for (let i = 0; i < await rows.count(); i++) {
    const row = rows.nth(i);
    const texts = await getRowTexts(row);
    if (!texts.length) continue;

    /* ----- Section header ----- */
    if (isSectionHeaderRow(texts)) {
      currentSection = normalizeKey(texts[0]).replace("_load", "Load");
      sectionData[currentSection] ??= {};
      continue;
    }

    if (!currentSection) {
      currentSection = "resources";
      sectionData[currentSection] ??= {};
    }

    const rawLabel = texts[0];
    const cleanLabel = rawLabel.replace(/^\+/, "").trim();

    // Only rows defined in rowMappings
    if (!Object.values(rowMappings).includes(cleanLabel)) {
      continue;
    }

    const key = normalizeKey(cleanLabel);
    const flatValues = align(
      texts.slice(1).map(normalizeNumber),
      hours.length
    );

    const strategy = await detectStrategy(table, row);

    /* ----- FLAT ROW ----- */
    if (strategy === "FLAT") {
      sectionData[currentSection][key] = flatValues;
      continue;
    }

    /* ----- INNER CHILD TABLE ----- */
    if (strategy === "INNER_TABLE") {
      const expandRow = row.locator("xpath=following-sibling::tr[1]");
      const subRows = expandRow.locator("table tbody tr");

      let totals: number[] = [];
      const children: Record<string, number[]> = {};

      for (let j = 0; j < await subRows.count(); j++) {
        const r = subRows.nth(j);
        const t = await getRowTexts(r);
        const childKey = normalizeKey(t[0]);
        const vals = align(t.slice(1).map(normalizeNumber), hours.length);

        children[childKey] = vals;
        totals = totals.length
          ? totals.map((v, k) => v + vals[k])
          : [...vals];
      }

      sectionData[currentSection][key] = {
        values: align(totals, hours.length),
        children
      };
      continue;
    }

    /* ----- INLINE HIERARCHY ----- */
    if (strategy === "INLINE_ROWS") {
      let totals: number[] = [];
      const children: Record<string, number[]> = {};

      for (let j = i + 1; j < await rows.count(); j++) {
        const r = rows.nth(j);
        const t = await getRowTexts(r);
        if (t[0].startsWith("+ ")) break;

        const childKey = normalizeKey(t[0]);
        const vals = align(t.slice(1).map(normalizeNumber), hours.length);

        children[childKey] = vals;
        totals = totals.length
          ? totals.map((v, k) => v + vals[k])
          : [...vals];
      }

      sectionData[currentSection][key] = {
        values: align(totals, hours.length),
        children
      };
    }
  }

  /* ---------- Build final JSON ---------- */
  return hours.map((hour, idx) => {
    const record: any = { hour };

    for (const section of Object.keys(sectionData)) {
      record[section] = {};
      for (const key of Object.keys(sectionData[section])) {
        const data: any = sectionData[section][key];

        record[section][key] = data.children
          ? {
              total: data.values[idx],
              children: Object.fromEntries(
                Object.entries(data.children).map(([k, v]) => [k, (v as number[])[idx]])
              )
            }
          : data[idx];
      }
    }
    return record;
  });
}
