import { BasePage } from "./BasePage";

export class HomePage extends BasePage {
  async openMultipleWindows() {
    await this.page.click("a[href='/windows']");
  }

  async openNestedFrames() {
    await this.page.click("a[href='/nested_frames']");
  }

  async clickHereLink() {
    await this.page.click("a[href='/windows/new']");
    console.log("Clicked 'Click Here' link to open new window");
  }
  async verifyNewWindowText() {
    this.page = this.ui.getPage();
    const text = await this.page.textContent("h3");
    console.log("New Window Text:", text);
    if (text !== "New Window") {
      throw new Error("Text does not match 'New Window'");
    }
  }


  async verifyNestedFramesText() {
    
    const text = await this.page.textContent("//*[@id='content']");
    console.log("New frame Text:", text);
    if (text !== "MIDDLE") {
      throw new Error("Text does not match 'New Window'");
    }
  }
  async openFrames() {
    await this.page.click("a[href='/frames']");
  }
}
