// import { test } from '@playwright/test';
// import { LoginPage } from '../Page/loginPage';
// import { HomePage } from '../Page/homepage';
// import { DropdownPage } from '../Page/dropdownPage';
// import { PopupHandler } from '../Page/PopupHandler';
// import { TransmissionPage } from '../Page/transmissionPage';
// import { DownloadManager } from '../utils/downloadManager';

// test('Login -> Homepage -> Dropdown -> Download CSV', async ({ page, context }) => {

//   const loginPage = new LoginPage(page);
//   const homePage = new HomePage(page);
//   const dropdownPage = new DropdownPage(page);
//   const popupHandler = new PopupHandler(context);
//   const transmission = new TransmissionPage(page);
//   const downloadManager = new DownloadManager(context);

  // // Login
  // await loginPage.goto(env.baseURL);
  // await loginPage.login(env.username, env.password);

  // // Navigate home
  // await homePage.navigateToSection();

  // // Open new tab
  // const newTab = await popupHandler.getNewTab();

  // // Dropdown clicks
  // await dropdownPage.clickMenu(newTab, "Scheduling/OASIS");
  // await dropdownPage.clickMenu(newTab, "webTransmissionManager");

//   // Submenu clicks
//   await transmission.openTSR(newTab);
//   await transmission.openTransmissionPosition(newTab);

//   // Iframe access
//   const frame = await transmission.getMainFrame(newTab);

//   // Export → download CSV → upload to S3
//   await transmission.clickExportOptions(frame);
//   const savePath = await downloadManager.downloadFromFrameClick(
//     frame,
//     "//td[text()='Export As CSV']"
//   );

//   console.log("CSV saved at:", savePath);
// });



// import { test } from "@playwright/test";
// import { WebTransmissionRobot } from "../robots/webTransmission.robot";
// import { TIMEZONE_TSR_MAP } from "../data/timezoneTsrMap";
// import * as dotenv from "dotenv";

// dotenv.config();

// test("OATI Web Transmission – Download CSV for all TSRs", async ({ page, context }) => {
//   const robot = new WebTransmissionRobot(page, context);

//   await page.goto(process.env.BASE_URL!);

//   for (const { uiLabel, tsrs } of Object.values(TIMEZONE_TSR_MAP)) {
//     await robot.processTimezone(uiLabel, tsrs);
//   }
// });



import { test } from "@playwright/test";
import { WebTransmissionRobot } from "../robots/webTransmission.robot";
import { TIMEZONE_TSR_MAP } from "../data/timezoneTsrMap";

test("Download CSV for all Timezones and TSRs", async ({ page, context }) => {
  const robot = new WebTransmissionRobot(page, context);

  const newTab = await robot.loginAndOpenWebTransmission();

  for (const { uiLabel, tsrs } of Object.values(TIMEZONE_TSR_MAP)) {
    await robot.downloadForTimezone(newTab, uiLabel, tsrs);
  }
});
