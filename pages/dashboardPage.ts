import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class DashboardPage  extends BasePage{
  constructor(page: Page) {
    super(page);
  }

  async navigateToSection(sectionName: string) {
    // const section = this.page.locator(`text=${sectionName}`);
    // await expect(section).toBeVisible();
    // await section.click();
    await this.page.click(`text=${sectionName}`);
  }
}
