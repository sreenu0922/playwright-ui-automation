import { Page, expect } from '@playwright/test';

export class LoginPage {
  constructor(private page: Page) {}

  async goto(url: string) {
    await this.page.goto(url);
  }

  async handleCertificatePopup() {
    const certDialog = this.page.locator('text=Select Certificate');
    if (await certDialog.isVisible()) {
      await this.page.getByText('OK').click();
    }
  }

  async login(username: string, password: string) {
    await this.page.fill('#user-name', username);
    await this.page.fill('#password', password);
    await this.page.click('//*[@id="login-button"]');
    await expect(this.page.locator('text=Dashboard')).toBeVisible();
  }
}
