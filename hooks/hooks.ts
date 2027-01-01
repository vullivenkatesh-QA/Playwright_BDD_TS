import {
  After,
  Before,
  setDefaultTimeout,
  setWorldConstructor,
  Status,
  World,
} from '@cucumber/cucumber';
import type { ITestCaseHookParameter, IWorldOptions } from '@cucumber/cucumber';
import {
  Browser,
  BrowserContext,
  chromium,
  firefox,
  Page,
  webkit,
} from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { runtimeConfig } from '../config/config';
import { LoginPage } from '../pages/LoginPage';

// A Browser is the launched browser process; each scenario receives its own isolated context and page.
export class CustomWorld extends World {
  browser?: Browser;
  context?: BrowserContext;
  page?: Page;
  loginPage?: LoginPage;

  constructor(options: IWorldOptions) {
    super(options);
  }

  getLoginPage(): LoginPage {
    if (!this.loginPage) {
      throw new Error('LoginPage is unavailable; the scenario setup hook did not complete.');
    }
    return this.loginPage;
  }
}

setWorldConstructor(CustomWorld);
setDefaultTimeout(runtimeConfig.timeout);

Before(async function (this: CustomWorld) {
  switch (runtimeConfig.browserName) {
    case 'firefox':
      this.browser = await firefox.launch({ headless: runtimeConfig.headless });
      break;
    case 'webkit':
      this.browser = await webkit.launch({ headless: runtimeConfig.headless });
      break;
    default:
      this.browser = await chromium.launch({ headless: runtimeConfig.headless });
  }

  this.context = await this.browser.newContext();
  this.page = await this.context.newPage();
  this.loginPage = new LoginPage(this.page);
});

// Hooks manage browser resources and preserve a screenshot attachment for failed scenarios.
After(async function (
  this: CustomWorld,
  scenario: ITestCaseHookParameter,
) {
  try {
    if (scenario.result?.status === Status.FAILED && this.page) {
      const screenshotDirectory = path.resolve(process.cwd(), 'screenshots');
      mkdirSync(screenshotDirectory, { recursive: true });

      const scenarioName = scenario.pickle.name
        .replace(/[^a-z0-9-_]+/gi, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();
      const screenshotPath = path.join(
        screenshotDirectory,
        `${scenarioName || 'failed-scenario'}-${Date.now()}.png`,
      );
      const screenshot = await this.page.screenshot({ path: screenshotPath, fullPage: true });
      await this.attach(screenshot, 'image/png');
    }
  } finally {
    try {
      await this.page?.close();
    } finally {
      try {
        await this.context?.close();
      } finally {
        await this.browser?.close();
      }
    }
  }
});
