import { test } from "@playwright/test";
import { AutoUIContext } from "../utils/autoUiContext";
import { step } from "../utils/stepLogger";

import { HomePage } from "../pages/HomePage";
// import { LoginPage } from "../pages/LoginPage";
// import { WindowsPage } from "../pages/WindowsPage";
// import { FramesPage } from "../pages/FramesPage";

test("HerokuApp end-to-end flow", async ({ page, context }) => {
  const ui = new AutoUIContext(page, context);

  const home = new HomePage(page, ui);
//   const login = new LoginPage(page, ui);
//   const windows = new WindowsPage(page, ui);
//   const frames = new FramesPage(page, ui);

  await step("Open application", page, async () => {
    await page.goto("/");
  });

//   await step("Login flow", page, async () => {
//     await login.openLogin();
//     await login.login("tomsmith", "SuperSecretPassword!");
//   });

  // await step("Open new window", page, async () => {
  //   await home.openMultipleWindows();
  //   await home.clickHereLink();
  //   await page.waitForTimeout(1000); // wait for new window to open
  //   await ui.sync(); // AUTO SWITCH
  //   console.log("Switched to new window");
  //   await home.verifyNewWindowText();
  //   console.log("Verified new window text");
    
  // });

  await step("Work with iframe", page, async () => {
    await home.openNestedFrames();
    // await frames.openIFrame();
    await ui.sync();
    // await frames.typeInsideFrame("Hello from Playwright");
  });
});
