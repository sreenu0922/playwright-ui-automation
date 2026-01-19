// import { Page, Frame, expect } from '@playwright/test';
// import { logger } from './logger';

// export class WaitUtils {

//   constructor(private page: Page) {}

//   private async retry(action: () => Promise<any>, attempts = 3, delay = 1000) {
//     let attempt = 1;

//     while (attempt <= attempts) {
//       try {
//         return await action();
//       } catch (err) {
//         logger.error(`Retry ${attempt}/${attempts} failed: ${err}`);
//         if (attempt === attempts) throw err;
//         await new Promise(res => setTimeout(res, delay));
//         attempt++;
//       }
//     }
//   }

//   async waitForVisible(selector: string, frame?: Frame) {
//     logger.info(`Waiting visibility for: ${selector}`);
//     return this.retry(async () => {
//       const element = frame ? frame.locator(selector) : this.page.locator(selector);
//       await expect(element).toBeVisible({ timeout: 8000 });
//     });
//   }

//   async waitForClickable(selector: string, frame?: Frame) {
//     logger.info(`Waiting clickable for: ${selector}`);
//     return this.retry(async () => {
//       const element = frame ? frame.locator(selector) : this.page.locator(selector);
//       await element.waitFor({ state: "visible", timeout: 8000 });
//       await expect(element).toBeEnabled({ timeout: 8000 });
//     });
//   }

//   async waitForFrame(name: string): Promise<Frame> {
//     logger.info(`Waiting for iframe: ${name}`);
//     return this.retry(async () => {
//       await this.page.waitForSelector(`iframe[name="${name}"]`, { timeout: 8000 });
//       const frame = this.page.frame({ name });
//       if (!frame) throw new Error(`Frame ${name} not found`);
//       return frame;
//     });
//   }

//   async networkIdle() {
//     logger.info("Waiting for network idle...");
//     await this.page.waitForLoadState('networkidle');
//   }


//   static async getLatestPage(context: BrowserContext, timeout = 15000): Promise<Page> {
//     logger.info("🔍 Waiting for new tab/window...");
    
//     const start = Date.now();
//     while (Date.now() - start < timeout) {
//       const pages = context.pages();
//       if (pages.length > 1) {
//         const page = pages[pages.length - 1];
//         logger.info(✔ New page detected (URL: ${page.url() || "about:blank"}));
//         return page;
//       }
//       await new Promise(res => setTimeout(res, 200));
//     }

//     logger.error("❌ Failed to detect new tab/window");
//     throw new Error("New tab/window not found");
//   }

//   static async waitForPageReady(page: Page, timeout = 15000) {
//     logger.info("⏳ Waiting for page DOM to load...");

//     await page.waitForLoadState("domcontentloaded", { timeout });
//     logger.info("✔ DOM loaded");

//     try {
//       await page.waitForLoadState("networkidle", { timeout: 5000 });
//       logger.info("✔ Network idle (page stable)");
//     } catch {
//       logger.warn("⚠ Network never became idle — continuing anyway");
//     }

//     await page.waitForSelector("body", { timeout });
//     logger.info("✔ Body detected — Page is ready");
//   }

//   static async waitForMainFrame(page: Page, timeout = 15000): Promise<Frame> {
//     logger.info("🔍 Searching for MainWindow frame...");

//     const start = Date.now();
//     while (Date.now() - start < timeout) {
//       const frame = page.frames().find(f => f.name() === "MainWindow");
//       if (frame) {
//         logger.info("✔ MainWindow frame found");
//         return frame;
//       }
//       await new Promise(res => setTimeout(res, 200));
//     }

//     logger.error("❌ MainWindow frame not found");
//     throw new Error("MainWindow frame not found");
//   }

//   static async waitFrameDomReady(frame: Frame) {
//     logger.info("⏳ Waiting for frame DOM ready...");
//     await frame.waitForLoadState("domcontentloaded");
//     logger.info("✔ Frame DOM ready");

//     try {
//       await frame.waitForLoadState("networkidle", { timeout: 5000 });
//       logger.info("✔ Frame network idle");
//     } catch {
//       logger.warn("⚠ Frame network idle timeout — continuing");
//     }
//   }

//   static async getReadyFrame(context: BrowserContext) {
//     logger.info("🚀 Initializing window+frame pipeline...");

//     const page = await this.getLatestPage(context);
//     await this.waitForPageReady(page);

//     const frame = await this.waitForMainFrame(page);
//     await this.waitFrameDomReady(frame);

//     logger.info("✔ Window + Frame FULLY READY");
//     return { page, frame };
//   }

// }


import { Page, Frame } from "@playwright/test";

export class WaitUtils {
  static async pageReady(page: Page) {
    await page.waitForLoadState("domcontentloaded");
    await page.waitForLoadState("networkidle");
  }

  static async frameReady(frame: Frame) {
    await frame.waitForLoadState();
  }
}
