// import { Page, expect } from "@playwright/test";

// /* ----------------------------------
//    Common helpers (UNCHANGED)
// ----------------------------------- */
// export function normalize(value: string | null) {
//   if (!value) return null;

//   const v = value.trim();
//   if (v === "" || v.toUpperCase() === "NA") return null;

//   return isNaN(Number(v)) ? v : Number(v);
// }

// function normalizeNumber(v: string | null): number {
//   if (!v) return 0;
//   const t = v.trim();
//   if (t === "" || t.toUpperCase() === "NA") return 0;
//   return Number(t);
// }

// function normalizeKey(text: string): string {
//   return text.toLowerCase().replace(/\s+/g, "_");
// }
// function alignToColumns(values: number[], columnCount: number): number[] {
//   if (values.length === columnCount) return values;

//   const aligned = [...values];

//   while (aligned.length < columnCount) {
//     aligned.push(0);
//   }

//   return aligned.slice(0, columnCount);
// }

// /* ----------------------------------
//    Types (UNCHANGED)
// ----------------------------------- */
// export type TimeSeriesRowMap = Record<string, string>;

// export type TableExtractConfig = {
//   tableSelector: string;
//   headerRowIndex?: number;
//   labelColumnIndex?: number;

//   /** key → visible row label mapping */
//   rowMappings: TimeSeriesRowMap;

//   /** optional selector for inner sub-table */
//   subTableSelector?: string;
// };

// /* ----------------------------------
//    FINAL Generic extractor
// ----------------------------------- */
// export async function extractTimeSeriesTable(
//   page: Page,
//   config: TableExtractConfig
// ) {
//   const {
//     tableSelector,
//     headerRowIndex = 0,
//     labelColumnIndex = 0,
//     rowMappings,
//     subTableSelector = 'table[id*="child"], table.innerTableSched'
//   } = config;

//   const table = page.locator(tableSelector);
//   await expect(table).toBeVisible();

//   /* -----------------------------
//      1️⃣ Read column headers (hours)
//   ------------------------------ */
// //   const headerTexts = await table
// //     .locator("tr")
// //     .nth(headerRowIndex)
// //     .locator("th")
// //     .allTextContents();

// //   const columns = headerTexts
// //     .slice(labelColumnIndex + 1)
// //     .map(h => Number(h.trim()));


// let columns: number[] = [];

// const allRows = table.locator("tr");
// const totalRows = await allRows.count();

// for (let i = 0; i < totalRows; i++) {
//   const cells = allRows.nth(i).locator("th, td");
//   const texts = await cells.allTextContents();

//   const nums = texts
//     .map(t => t.trim())
//     .filter(t => /^\d+$/.test(t))
//     .map(Number);

//   // heuristic: hour row has many consecutive numbers
//   if (nums.length >= 4) {
//     columns = nums;
//     break;
//   }
// }


//   if (columns.length === 0 || columns.some(isNaN)) {
//     throw new Error(`❌ Invalid column headers in ${tableSelector}`);
//   }

//   /* -----------------------------
//      2️⃣ Read rows (flat + expandable)
//   ------------------------------ */
//   const rowData: Record<
//     string,
//     number[] | { values: number[]; children: Record<string, number[]> }
//   > = {};

//   for (const [key, label] of Object.entries(rowMappings)) {

//     const row = table.locator("tr").filter({ hasText: label }).first();
//     await expect(row).toBeVisible();

//     const cells = row.locator("td");
//     if ((await cells.count()) === 0) continue;

//     // Read flat values first
//     const flatValues = (await cells.allTextContents())
//       .slice(labelColumnIndex + 1)
//       .map(normalizeNumber);

//     // Check expandable
//     const expandIcon = row.locator("a, img, span");
//     const isExpandable = (await expandIcon.count()) > 0;

//     /* ---------- CASE 1: FLAT ROW ---------- */
//     if (!isExpandable) {
//     //   rowData[key] = flatValues;
//     rowData[key] = alignToColumns(flatValues, columns.length);
//       continue;
//     }

//     /* ---------- CASE 2: EXPANDABLE ROW ---------- */
//     await expandIcon.first().click();

//     // 🔑 Wait for expand container row
//     const expandRow = row.locator("xpath=following-sibling::tr[1]");
//     await expect(expandRow).toBeVisible({ timeout: 5000 });

//     // 🔑 Locate sub-table RELATIVE to parent
//     const subTable = expandRow.locator(subTableSelector);
//     await expect(subTable).toBeVisible({ timeout: 5000 });

//     const subRows = subTable.locator("tbody tr");
//     const count = await subRows.count();

//     let totals: number[] = [];
//     const children: Record<string, number[]> = {};

//     for (let i = 0; i < count; i++) {
//       const subCells = subRows.nth(i).locator("td");
//       if ((await subCells.count()) === 0) continue;

//       const childKey = normalizeKey(
//         (await subCells.first().innerText()).trim()
//       );

//       const values = (await subCells.allTextContents())
//         .slice(1) // 🔑 first column is child name
//         .map(normalizeNumber);

//       children[childKey] = values;

//       if (totals.length === 0) {
//         totals = [...values];
//       } else {
//         totals = totals.map(
//           (t, idx) => t + (values[idx] ?? 0)
//         );
//       }
//     }
//     rowData[key] = {
//   values: alignToColumns(totals, columns.length),
//   children: Object.fromEntries(
//     Object.entries(children).map(([cKey, vals]) => [
//       cKey,
//       alignToColumns(vals as number[], columns.length)
//     ])
//   )
// };

//     // rowData[key] = {
//     //   values: totals,
//     //   children
//     // };
//   }

//   /* -----------------------------
//      3️⃣ Build FINAL per-hour JSON
//   ------------------------------ */
//   return columns.map((hour, index) => {
//     const record: any = { hour };

//     for (const key of Object.keys(rowData)) {
//       const data: any = rowData[key];

//       if (data?.children) {
//         record[key] = {
//           total: data.values[index] ?? 0,
//           children: Object.fromEntries(
//             Object.entries(data.children).map(([cKey, cVals]) => [
//               cKey,
//               (cVals as number[])[index] ?? 0
//             ])
//           )
//         };
//       } else {
//         record[key] = data[index] ?? null;
//       }
//     }

//     return record;
//   });
// }



import { Page, expect } from "@playwright/test";

/* ----------------------------------
   Helpers
----------------------------------- */
export function normalize(value: string | null) {
  if (!value) return null;
  const v = value.trim();
  if (v === "" || v.toUpperCase() === "NA") return null;
  return isNaN(Number(v)) ? v : Number(v);
}

function normalizeNumber(v: string | null): number {
  if (!v) return 0;

  let t = v
    .replace(/,/g, "")
    .replace(/[^\d.-]/g, "")
    .trim();

  if (t === "" || t === "-" || t.toUpperCase() === "NA") return 0;

  const num = Number(t);
  return isNaN(num) ? 0 : num;
}

function normalizeKey(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "_");
}
function parseCellValue(text: string): number | string {
  const t = text.trim().toUpperCase();
  if (t === "OFF" || t === "ON") return t;
  return normalizeNumber(text);
}

function alignToColumns(values: number[], columnCount: number): number[] {
  const aligned = [...values];
  while (aligned.length < columnCount) aligned.push(0);
  return aligned.slice(0, columnCount);
}

/* ----------------------------------
   Types
----------------------------------- */
export type TimeSeriesRowMap = Record<string, string>;

export type TableExtractConfig = {
  tableSelector: string;
  headerRowIndex?: number;
  labelColumnIndex?: number;
  rowMappings: TimeSeriesRowMap;
  subTableSelector?: string;
};

/* ----------------------------------
   FINAL Generic Extractor (DEBUG ENABLED)
----------------------------------- */
export async function extractTimeSeriesTable(
  page: Page,
  config: TableExtractConfig
) {
  const {
    tableSelector,
    labelColumnIndex = 0,
    rowMappings,
    subTableSelector = 'table[id*="child"], table.innerTableSched'
  } = config;

  const table = page.locator(tableSelector);
  await expect(table).toBeVisible();

  console.log("✅ TABLE FOUND");

  /* ----------------------------------
     1️⃣ DETECT HOURS (AUTO)
  ----------------------------------- */
  let columns: number[] = [];
  const allRows = table.locator("tr");
  const totalRows = await allRows.count();

  console.log("TOTAL ROWS IN TABLE:", totalRows);

  for (let i = 0; i < totalRows; i++) {
    const texts = await allRows.nth(i).locator("th, td").allTextContents();
    const nums = texts
      .map(t => t.trim())
      .filter(t => /^\d+$/.test(t))
      .map(Number);

    if (nums.length >= 2) {
      columns = nums;
      break;
    }
  }

  console.log("🕒 DETECTED HOURS:", columns);

  if (columns.length === 0) {
    throw new Error("❌ Unable to detect hour headers");
  }

  /* ----------------------------------
     2️⃣ READ ROWS
  ----------------------------------- */
  const rowData: Record<
    string,
    number[] | { values: number[]; children: Record<string, number[]> }
  > = {};

  for (const [key, label] of Object.entries(rowMappings)) {
    console.log("\n==============================");
    console.log("🔍 LOOKING FOR LABEL:", label);

    // const row = table.locator("tr").filter({
    //   has: table.locator("td").first()
    //   .filter({
    //     hasText: new RegExp(`^\\s*\\+?\\s*${label}\\s*$`, "i")
    //   })
    // }).first();
     const row = table.locator("tr").filter({ hasText: label }).first();

    await expect(row).toBeVisible();

    const firstCellText = await row.locator("td").first().innerText();
    console.log("✅ MATCHED ROW FIRST CELL:", firstCellText);

    const cells = row.locator("td");
    console.log("TD COUNT:", await cells.count());

    const flatValues = (await cells.allTextContents())
      .slice(labelColumnIndex + 1)
      .map(normalizeNumber);

    console.log("FLAT VALUES:", flatValues);

    const expandIcon = row.locator("a, img, span");
    const isExpandable = (await expandIcon.count()) > 0;
    console.log("IS EXPANDABLE:", isExpandable);

    /* ---------- FLAT ROW ---------- */
    if (!isExpandable) {
      rowData[key] = alignToColumns(flatValues, columns.length);
      continue;
    }

    /* ---------- EXPANDABLE ROW ---------- */
    await expandIcon.first().click();
    console.log("⬇ CLICKED EXPAND");

    const expandRow = row.locator("xpath=following-sibling::tr[1]");
    await expect(expandRow).toBeVisible({ timeout: 5000 });
    console.log("⬇ EXPAND ROW VISIBLE");

    const subTable = expandRow.locator(subTableSelector);
    await expect(subTable).toBeVisible({ timeout: 5000 });
    console.log("📋 SUB TABLE FOUND");

    const subRows = subTable.locator("tbody tr");
    const subCount = await subRows.count();
    console.log("SUB ROW COUNT:", subCount);

    let totals: number[] = [];
    const children: Record<string, number[]> = {};

    for (let i = 0; i < subCount; i++) {
      const subCells = subRows.nth(i).locator("td");
      if ((await subCells.count()) === 0) continue;

      const childLabel = normalizeKey(
        (await subCells.first().innerText()).trim()
      );

      const rawTexts = await subCells.allTextContents();
      const values = rawTexts.slice(1).map(t => {
        const parsed = parseCellValue(t);
        return typeof parsed === "string" ? 0 : parsed;
      });

      console.log("  CHILD:", childLabel);
      console.log("  RAW:", rawTexts);
      console.log("  PARSED:", values);

      children[childLabel] = alignToColumns(values, columns.length);

      if (totals.length === 0) {
        totals = [...values];
      } else {
        totals = totals.map(
          (v, idx) => v + (values[idx] ?? 0)
        );
      }
    }

    totals = alignToColumns(totals, columns.length);
    console.log("TOTALS:", totals);

    rowData[key] = {
      values: totals,
      children
    };
  }

  console.log("\n🧩 FINAL ROW DATA:", JSON.stringify(rowData, null, 2));

  /* ----------------------------------
     3️⃣ BUILD FINAL JSON
  ----------------------------------- */
  const result = columns.map((hour, index) => {
    const record: any = { hour };

    for (const key of Object.keys(rowData)) {
      const data: any = rowData[key];

      if (data?.children) {
        record[key] = {
          total: data.values[index] ?? 0,
          children: Object.fromEntries(
            Object.entries(data.children).map(([cKey, cVals]) => [
              cKey,
              (cVals as number[])[index] ?? 0
            ])
          )
        };
      } else {
        record[key] = data[index] ?? 0;
      }
    }

    return record;
  });

  console.log("\n✅ FINAL OUTPUT SAMPLE:", JSON.stringify(result[0], null, 2));

  return result;
}
