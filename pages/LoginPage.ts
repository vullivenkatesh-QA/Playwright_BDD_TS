import type { Locator, Page } from 'playwright';
import { runtimeConfig } from '../config/config';

// The Page object centralizes SauceDemo selectors and all login-page interactions.
export class LoginPage {
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;
  private readonly inventoryList: Locator;
  private readonly loginError: Locator;

  // A Playwright Page represents the browser tab used for this scenario.
  constructor(private readonly page: Page) {
    this.usernameInput = page.locator('#user-name');
    this.passwordInput = page.locator('#password');
    this.loginButton = page.locator('#login-button');
    this.inventoryList = page.locator('.inventory_list');
    this.loginError = page.locator('[data-test="error"]');
  }

  async navigateToLoginPage(): Promise<void> {
    await this.page.goto(runtimeConfig.baseUrl, { waitUntil: 'domcontentloaded' });
  }

  async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async clickLogin(): Promise<void> {
    await this.loginButton.click();
  }

  async verifySuccessfulLogin(): Promise<void> {
    await this.page.waitForURL(
      (url) => url.pathname.endsWith('/inventory.html'),
      { timeout: runtimeConfig.timeout },
    );
    await this.inventoryList.waitFor({ state: 'visible', timeout: runtimeConfig.timeout });
  }

  async verifyLoginError(): Promise<void> {
    await this.loginError.waitFor({ state: 'visible', timeout: runtimeConfig.timeout });
    const message = await this.loginError.innerText();
    if (!message.trim()) {
      throw new Error('The login error element was visible but contained no message.');
    }
  }
}
