import { BrowserContext, Page } from "@playwright/test";

export class WindowUtils {
  static async waitForNewPage(context: BrowserContext): Promise<Page> {
    const page = await context.waitForEvent("page");
    await page.waitForLoadState("domcontentloaded");
    return page;
  }

  static getLatestPage(context: BrowserContext): Page {
    const pages = context.pages();
    return pages[pages.length - 1];
  }
}
