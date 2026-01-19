import { test } from "@playwright/test";
import fs from "fs";
import { extractAllTables } from "./universal-table-robot";

test("Auto-detect tables and convert to JSON", async ({ page }) => {

  await page.goto("file:///Users/srinivas/Documents/Playwrite/playwright-ui-automation/tests/forecast-demo.html");

  const tables = await extractAllTables(page);
  await page.waitForTimeout(2000);
  console.log(tables);

  fs.writeFileSync(
    "all-tables.json",
    JSON.stringify(tables, null, 2)
  );
});
