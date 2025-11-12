import { Page, expect } from '@playwright/test';
import { waitForFileDownload } from '../utils/helpers';

export class DropdownPage {
  constructor(private page: Page) {}

  async selectDropdownValue(label: string, value: string) {
    const dropdown = this.page.locator(`label:has-text("${label}") + select`);
    await expect(dropdown).toBeVisible();
    await dropdown.selectOption({ label: value });
  }

  async downloadReport() {
    await waitForFileDownload(this.page, 'Quarterly_Report.pdf');
  }
}
