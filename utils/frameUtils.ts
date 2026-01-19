import { Page, Frame } from "@playwright/test";

export class FrameUtils {
  static getMainFrame(page: Page): Frame {
    const frame = page.frames().find(f => f.name() === "MainWindow");
    if (!frame) throw new Error("MainWindow frame not found");
    return frame;
  }
}
