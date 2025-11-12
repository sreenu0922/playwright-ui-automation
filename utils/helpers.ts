import { Page } from '@playwright/test';
import path from 'path';

export async function waitForFileDownload(page: Page, expectedFileName: string) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Download")')
  ]);
  const filePath = path.join(__dirname, '../../downloads', download.suggestedFilename());
  await download.saveAs(filePath);
  console.log(`✅ File downloaded successfully: ${filePath}`);
}
