// import { Page, BrowserContext, Frame } from "@playwright/test";

// export class AutoUIContext {
//   private lastPage: Page;

//   constructor(private page: Page, private context: BrowserContext) {
//     this.lastPage = page;
//   }

//   async sync(): Promise<Page> {
//     const pages = this.context.pages();
//     const latest = pages[pages.length - 1];
// console.log(`AutoUIContext: Switching to latest page with URL: ${latest.url()}`);
// console.log(`Current lastPage URL: ${this.lastPage.url()}`);
// console.log(`Number of open pages: ${pages.length}`);
//     if (latest !== this.lastPage) {
//       await latest.waitForLoadState("domcontentloaded");
//       this.lastPage = latest;
//     }
//     return this.lastPage;
//   }

//   async getMainFrame(page: Page): Promise<Frame> {
//     const frame = page.frame({ name: "main" }) || page.mainFrame();
//     return frame;
//   }
// }



// import { Page, Frame, BrowserContext } from "@playwright/test";
// import { logger } from "./logger";

// export class AutoUIContext {
//   private activePage: Page;
//   private activeFrame: Frame | null = null;

//   constructor(private page: Page, private context: BrowserContext) {
//     this.activePage = page;
//     this.activeFrame = page.mainFrame();
//   }

//   /**
//    * Call AFTER any action that may open window/tab/frame
//    */
//   async sync(): Promise<void> {
//     logger.info("Auto UI sync started");
//     await this.activePage.waitForLoadState("domcontentloaded");
//     // 1️⃣ Check for new page (tab or window)
//     const pages = this.context.pages();
//     const latestPage = pages[pages.length - 1];

//     if (latestPage !== this.activePage) {
//       logger.info("New page detected → switching");
//       await latestPage.waitForLoadState("domcontentloaded");
//       this.activePage = latestPage;
//       this.activeFrame = latestPage.mainFrame();
//       return;
//     }

//     // 2️⃣ Check for new iframe
//     const currentFrames = this.activePage.frames();
//     const mainFrame = this.activePage.mainFrame();
// console.log("Current frames:", currentFrames.length);
//     const candidateFrame = currentFrames.find(
//       f => f !== mainFrame && f.isDetached() === false
//     );

//     if (candidateFrame && candidateFrame !== this.activeFrame) {
//       logger.info(`New iframe detected → switching to frame: ${candidateFrame.name()}`);
//       this.activeFrame = candidateFrame;
//       return;
//     }

//     logger.info("No context change detected → staying on current page");
//   }



//   // while (Date.now() - start < timeout) {
//   //     const frames = this.activePage.frames();

//   //     // Prefer MainWindow explicitly
//   //     const mainWindowFrame = frames
//   //       .filter(f => !f.isDetached())
//   //       .find(f => f.name() === "MainWindow");

//   //     if (mainWindowFrame) {
//   //       this.activeFrame = mainWindowFrame;
//   //       logger.info("🧩 MainWindow frame resolved");
//   //       return;
//   //     }

//   //     await new Promise(r => setTimeout(r, 300));
//   //   }

//   //   // Fallback to mainFrame (never fail silently)
//   //   logger.warn("⚠️ MainWindow frame not found, falling back to mainFrame");
//   //   this.activeFrame = this.activePage.mainFrame();
//   getPage(): Page {
//     return this.activePage;
//   }

//   getFrame(): Frame {
//     return this.activeFrame ?? this.activePage.mainFrame();
//   }
// }



import { Page, Frame, BrowserContext } from "@playwright/test";
import { logger } from "./logger";

export class AutoUIContext {
  private activePage: Page;
  private activeFrame: Frame;

  constructor(
    private page: Page,
    private context: BrowserContext
  ) {
    this.activePage = page;
    this.activeFrame = page.mainFrame();
  }

  /**
   * Call after any action that MAY change UI context
   */
  async stabilize(timeout = 5000): Promise<void> {
    logger.info("🔄 Stabilizing UI context");

    await this.resolveActivePage(timeout);
    await this.resolveMainWindowFrame(timeout);
  }

  /**
   * Resolve latest active page (tab / window)
   */
  private async resolveActivePage(timeout: number) {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      const pages = this.context.pages().filter(p => !p.isClosed());
      const latest = pages[pages.length - 1];

      if (!latest) break;

      if (this.activePage.isClosed()) {
        logger.warn("⚠ Active page closed → switching to latest");
        this.activePage = latest;
        await this.activePage.waitForLoadState("domcontentloaded");
        return;
      }

      if (latest !== this.activePage) {
        logger.info("🆕 New page detected → switching");
        this.activePage = latest;
        await this.activePage.waitForLoadState("domcontentloaded");
        return;
      }

      await this.sleep(100);
    }

    logger.info("ℹ No page switch required");
  }

  /**
   * Resolve MainWindow frame if exists
   */
  private async resolveMainWindowFrame(timeout: number) {
    const start = Date.now();

    while (Date.now() - start < timeout) {
      const frame = this.activePage.frame({ name: "MainWindow" });

      if (frame && !frame.isDetached()) {
        logger.info("🧩 MainWindow frame resolved");
        this.activeFrame = frame;
        return;
      }

      await this.sleep(100);
    }

    logger.warn("⚠ MainWindow frame not found → using mainFrame()");
    this.activeFrame = this.activePage.mainFrame();
  }

  getPage(): Page {
    return this.activePage;
  }

  getFrame(): Frame {
    return this.activeFrame;
  }

  private sleep(ms: number) {
    return new Promise(res => setTimeout(res, ms));
  }
}
