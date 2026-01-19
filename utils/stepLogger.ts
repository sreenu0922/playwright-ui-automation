// import { Page } from "@playwright/test";
// import { logger } from "./logger";

// export async function step(
//   name: string,
//   page: Page,
//   action: () => Promise<void>
// ) {
//   logger.info(`➡️ STEP: ${name}`);
//   try {
//     await action();
//     logger.info(`✓ STEP PASSED: ${name}`);
//   } catch (e) {
//     logger.error(`❌ STEP FAILED: ${name}`);
//     await page.screenshot({
//       path: `screenshots/${name.replace(/\s+/g, "_")}.png`,
//       fullPage: true
//     });
//     throw e;
//   }
// }


import { Page } from "@playwright/test";

export async function step(
  title: string,
  page: Page,
  action: () => Promise<void>
) {
  console.log(`➡️ STEP: ${title}`);
  try {
    await action();
    console.log(`✓ STEP PASSED: ${title}`);
  } catch (err) {
    console.error(`❌ STEP FAILED: ${title}`);
    await page.screenshot({
      path: `test-results/${title.replace(/\s+/g, "_")}.png`
    });
    throw err;
  }
}
