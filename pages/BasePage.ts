import { Page } from "@playwright/test";
import { AutoUIContext } from "../utils/autoUiContext";

export class BasePage {
  constructor(
    protected page: Page,
    protected ui: AutoUIContext
  ) {}
}
