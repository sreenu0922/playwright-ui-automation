import { Page, expect } from '@playwright/test';

export class DashboardPage {
  constructor(private page: Page) {}

  async navigateToSection(sectionName: string) {
    const section = this.page.locator(`text=${sectionName}`);
    await expect(section).toBeVisible();
    await section.click();
  }
}
