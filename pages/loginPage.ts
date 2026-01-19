// // import { Page, expect } from '@playwright/test';

// // export class LoginPage {
// //   constructor(private page: Page) {}

// //   async goto(url: string) {
// //     await this.page.goto(url);
// //   }

// //   async handleCertificatePopup() {
// //     const certDialog = this.page.locator('text=Select Certificate');
// //     if (await certDialog.isVisible()) {
// //       await this.page.getByText('OK').click();
// //     }
// //   }

// //   async login(username: string, password: string) {
// //     await this.page.fill('#user-name', username);
// //     await this.page.fill('#password', password);
// //     await this.page.click('//*[@id="login-button"]');
// //     await expect(this.page.locator('text=Dashboard')).toBeVisible();
// //   }
// // }
// import { Page } from '@playwright/test';
// import { WaitUtils } from '../utils/waitUtils';
// import { logger } from '../utils/logger';

// export class LoginPage {

//   private wait: WaitUtils;

//   constructor(private page: Page) {
//     this.wait = new WaitUtils(page);
//   }

//   async goto(url: string) {
//     logger.info(`Navigating to: ${url}`);
//     await this.page.goto(url);
//     await this.wait.networkIdle();
//   }

//   async login(username: string, password: string) {
//     logger.info(`Logging in as ${username}`);

//     await this.wait.waitForVisible('#username');
//     await this.page.fill('#username', username);

//     await this.wait.waitForVisible('#password');
//     await this.page.fill('#password', password);

//     await this.wait.waitForClickable('#btnSubmit');
//     await this.page.click('#btnSubmit');

//     logger.info("Login successful");
//   }
// }

import { Page } from "@playwright/test";

export class LoginPage {
  constructor(private page: Page) {}

  async goto(url: string) {
    await this.page.goto(url);
  }

  async login(username: string, password: string) {
    await this.page.fill("#username", username);
    await this.page.fill("#password", password);
    await this.page.click("#btnSubmit");
  }
}

