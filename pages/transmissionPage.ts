import { Page, Frame } from '@playwright/test';
import { WaitUtils } from '../utils/waitUtils';
import { logger } from '../utils/logger';

export class TransmissionPage {

  private wait: WaitUtils;

  constructor(private page: Page) {
    this.wait = new WaitUtils(page);
  }

  async openTSR(pageObj: Page) {
    logger.info("Opening TSR link...");
    await this.wait.waitForClickable('//a[text()="TSR"]', pageObj as any);
    await pageObj.locator('//a[text()="TSR"]').click();
  }

  async openTransmissionPosition(pageObj: Page) {
    logger.info("Opening Transmission Position...");
    await this.wait.waitForClickable('//a[text()="Transmission Position"]', pageObj as any);
    await pageObj.locator('//a[text()="Transmission Position"]').click();
  }

  async getMainFrame(pageObj: Page): Promise<Frame> {
    logger.info("Fetching MainWindow iframe...");
    return await this.wait.waitForFrame('MainWindow');
  }

  async clickExportOptions(frame: Frame) {
    logger.info("Clicking export options icon...");
    await this.wait.waitForClickable('//img[@title="Export Options"]', frame);
    await frame.locator('//img[@title="Export Options"]').click();
  }
}
