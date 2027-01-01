import { runtimeConfig } from './config/config';

// Shared Playwright runtime settings; Cucumber (not Playwright Test) runs the scenarios.
export default {
  use: {
    baseURL: runtimeConfig.baseUrl,
    browserName: runtimeConfig.browserName,
    headless: runtimeConfig.headless,
  },
  timeout: runtimeConfig.timeout,
};
