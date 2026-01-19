// import { Page, BrowserContext } from "@playwright/test";
// import { TransmissionPage } from "../pages/transmissionPage";
// import { DownloadManager } from "../utils/downloadManager";
// import { WindowUtils } from "../utils/windowUtils";
// import { FrameUtils } from "../utils/frameUtils";
// import { step } from "../utils/stepLogger";

// export class WebTransmissionRobot {
//   private transmission = new TransmissionPage();
//   private downloader: DownloadManager;

//   constructor(
//     private page: Page,
//     private context: BrowserContext
//   ) {
//     this.downloader = new DownloadManager(context);
//   }

//   async processTimezone(timezoneLabel: string, tsrs: string[]) {
//     await step(`Process timezone ${timezoneLabel}`, this.page, async () => {
//       const window = WindowUtils.getLatestPage(this.context);
//       const frame = FrameUtils.getMainFrame(window);

//       await this.transmission.selectTimezone(frame, timezoneLabel);
//       await this.transmission.clickApply(frame);

//       for (const tsr of tsrs) {
//         await step(`Download CSV for ${tsr}`, this.page, async () => {
//           await this.transmission.selectTSR(frame, tsr);
//           await this.transmission.clickApply(frame);
//           await this.transmission.clickExportOptions(frame);

//           await this.downloader.downloadFromFrameClick(
//             frame,
//             "//td[text()='Export As CSV']"
//           );
//         });
//       }
//     });
//   }
// }



import { Page, BrowserContext } from "@playwright/test";
import { LoginPage } from "../pages/loginPage";
import { HomePage } from "../pages/homePage";
import { DropdownPage } from "../pages/dropdownPage";
import { PopupHandler } from "../utils/popupHandler";
import { TransmissionPage } from "../pages/transmissionPage";
import { DownloadManager } from "../utils/downloadManager";
import { FrameUtils } from "../utils/frameUtils";
import { step } from "../utils/stepLogger";
import { env } from "../utils/env";

export class WebTransmissionRobot {
  private loginPage: LoginPage;
  private homePage: HomePage;
  private dropdownPage = new DropdownPage();
  private popupHandler: PopupHandler;
  private transmissionPage = new TransmissionPage();
  private downloadManager: DownloadManager;

  constructor(
    private page: Page,
    private context: BrowserContext
  ) {
    this.loginPage = new LoginPage(page);
    this.homePage = new HomePage(page);
    this.popupHandler = new PopupHandler(context);
    this.downloadManager = new DownloadManager(context);
  }

  async loginAndOpenWebTransmission(): Promise<Page> {
    await step("Login to application", this.page, async () => {
      await this.loginPage.goto(env.baseURL);
      await this.loginPage.login(env.username, env.password);
    });

    await step("Navigate to home section", this.page, async () => {
      await this.homePage.navigateToSection();
    });

    await step("Open Scheduling / OASIS", this.page, async () => {
      await this.dropdownPage.clickMenu(this.page, "Scheduling/OASIS");
    });

    await step("Open Web Transmission Manager", this.page, async () => {
      await this.dropdownPage.clickMenu(this.page, "webTransmissionManager");
    });

    const newTab = await step("Switch to Web Transmission tab", this.page, async () => {
      return await this.popupHandler.getNewTab();
    });

    return newTab;
  }

  async downloadForTimezone(
    newTab: Page,
    timezoneLabel: string,
    tsrs: string[]
  ) {
    const frame = FrameUtils.getMainFrame(newTab);

    await this.transmissionPage.selectTimezone(frame, timezoneLabel);
    await this.transmissionPage.clickApply(frame);

    for (const tsr of tsrs) {
      await step(`Download CSV for ${tsr}`, this.page, async () => {
        await this.transmissionPage.selectTSR(frame, tsr);
        await this.transmissionPage.clickApply(frame);
        await this.transmissionPage.clickExportOptions(frame);

        await this.downloadManager.downloadFromFrameClick(
          frame,
          "//td[text()='Export As CSV']"
        );
      });
    }
  }
}

