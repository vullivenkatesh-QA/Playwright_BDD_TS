# Playwright + TypeScript + Cucumber BDD Project Interview Guide

## 1. Project Overview

This project is a browser automation framework that tests the SauceDemo login workflow. It combines:

- **Playwright** for browser automation
- **TypeScript** for type-safe implementation
- **Cucumber** for behavior-driven development using Gherkin
- **Page Object Model (POM)** for maintainable UI selectors and actions
- **Cucumber hooks** for browser setup and cleanup
- **Custom reporting** for JSON and HTML test results

The project does **not** use the Playwright Test runner. Cucumber is the test runner, and Playwright's API is used directly to launch browsers and automate pages.

## 2. What the Project Tests

The application under test is SauceDemo, mainly its login functionality.

### Smoke scenario

The `@smoke` scenario verifies that a valid user can:

1. Navigate to the login page.
2. Enter valid credentials.
3. Click the login button.
4. Land on the inventory page and see the inventory list.

### Regression scenario

The `@regression` scenario verifies that invalid credentials:

1. Enter invalid values.
2. Submit the login form.
3. Display a visible login error message.

Both scenarios are defined in `features/login.feature` using business-readable Given/When/Then syntax.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Playwright | Browser launching, navigation, locators, interactions, assertions, screenshots |
| Cucumber | Feature parsing, scenario execution, step matching, tags, hooks, reporting |
| TypeScript | Static typing and modern JavaScript features |
| ts-node | Executes TypeScript without a separate compilation step |
| dotenv | Loads environment-specific configuration |
| cross-env | Provides cross-platform environment variable scripts |

## 4. High-Level Architecture

```text
Gherkin Feature
      |
      v
Cucumber.js
      |
      v
Step Definitions
      |
      v
LoginPage Page Object
      |
      v
Playwright Page API
      |
      v
Browser / Application
      |
      v
Cucumber JSON + HTML Reports
```

### Responsibility split

- **Feature files** describe expected behavior.
- **Step definitions** translate Gherkin steps into automation calls.
- **Page objects** encapsulate selectors and page interactions.
- **Hooks** create and destroy browser resources.
- **Configuration** selects environment, browser, credentials, and timeout.
- **Runner** invokes Cucumber and generates the HTML report.
- **Report utility** converts Cucumber JSON into a readable HTML report.

## 5. Folder-by-Folder Explanation

| Folder or file | Explanation |
|---|---|
| `features/` | Contains Gherkin feature files |
| `step-definitions/` | Maps Gherkin steps to JavaScript/TypeScript functions |
| `pages/` | Implements the Page Object Model |
| `hooks/` | Creates browsers before scenarios and cleans up after scenarios |
| `config/` | Loads runtime configuration and environment files |
| `test-runner/` | Starts Cucumber and generates reports |
| `utils/` | Contains the HTML report generator |
| `reports/` | Stores the generated JSON and HTML reports |
| `screenshots/` | Stores full-page screenshots captured after failures |
| `cucumber.js` | Configures Cucumber feature paths, TypeScript loading, and formatting |
| `playwright.config.ts` | Exposes shared browser settings for reference |
| `tsconfig.json` | Defines strict TypeScript compiler settings |
| `package.json` | Defines dependencies and npm scripts |

## 6. Execution Flow

1. The user runs `npm run test:bdd`.
2. `test-runner/runner.ts` creates the reports directory.
3. The runner launches Cucumber using the Node.js process.
4. Cucumber reads `features/**/*.feature` according to `cucumber.js`.
5. Cucumber loads the TypeScript step definitions and hooks.
6. Before each scenario, the `Before` hook launches the selected browser.
7. The hook creates a browser context and a new page.
8. A `LoginPage` instance is attached to the Cucumber `CustomWorld`.
9. Cucumber matches each Gherkin step to a step-definition function.
10. The step definitions call methods on `LoginPage`.
11. `LoginPage` uses Playwright locators and actions.
12. The `After` hook captures a screenshot if the scenario fails.
13. The hook closes the page, context, and browser.
14. Cucumber writes `reports/cucumber-report.json`.
15. `htmlReport.ts` reads the JSON and generates `reports/index.html`.
16. The runner exits with Cucumber's exit code.

## 7. Gherkin and Step Definitions

The feature file separates business behavior from implementation details:

```gherkin
Scenario: Successful login with valid credentials
  Given I navigate to the login page
  When I enter valid username and password
  And I click the login button
  Then I should be successfully logged in
```

The corresponding step definitions call `LoginPage` methods:

```typescript
Given('I navigate to the login page', async function (this: CustomWorld) {
  await this.getLoginPage().navigateToLoginPage();
});
```

### Interview explanation

Gherkin improves communication between developers, testers, product owners, and business stakeholders. It is not the automation implementation itself. The step definitions act as the bridge between natural-language scenarios and browser actions.

## 8. Page Object Model

`LoginPage` centralizes:

- Username locator
- Password locator
- Login button locator
- Inventory list locator
- Login error locator
- Navigation method
- Input methods
- Login button method
- Success verification
- Error verification

Example:

```typescript
private readonly usernameInput: Locator;

constructor(private readonly page: Page) {
  this.usernameInput = page.locator('#user-name');
}
```

### Why POM is useful

- UI changes require updates in one class.
- Locators are reusable.
- Step definitions remain readable.
- Page behavior is separate from scenario structure.
- Business steps do not depend directly on CSS or element IDs.

## 9. CustomWorld

`CustomWorld` extends Cucumber's `World` class and stores scenario resources:

- Browser
- BrowserContext
- Page
- LoginPage

It gives step-definition functions access to the Playwright objects through `this`.

Each scenario gets a separate world, context, and page, preventing browser-state leakage between scenarios.

## 10. Browser Lifecycle

The `Before` hook:

- Reads the configured browser name.
- Launches Chromium, Firefox, or WebKit.
- Creates a browser context.
- Opens a new page.
- Creates a `LoginPage`.

The `After` hook:

- Checks whether the scenario failed.
- Takes a full-page screenshot.
- Attaches the screenshot to Cucumber results.
- Always closes the page, context, and browser.

The nested `finally` blocks ensure that cleanup continues even if one browser resource throws an error.

## 11. Environment Configuration

The framework reads configuration from:

- `config/.env.qa`
- `config/.env.uat`
- Shell environment variables

Supported variables include:

| Variable | Purpose | Default |
|---|---|---|
| `TEST_ENV` | Environment file selection | `qa` |
| `BASE_URL` | Application URL | Required |
| `BDD_USERNAME` | Automation username | Environment/file value |
| `USERNAME` | Operating-system fallback value | Not recommended for automation |
| `PASSWORD` | Password | Required |
| `BROWSER` | Chromium, Firefox, or WebKit | `chromium` |
| `HEADLESS` | Headless mode toggle | `true` |
| `TIMEOUT` | Playwright and Cucumber timeout | `30000` ms |
| `TAGS` | Cucumber tags to execute | Optional |

Shell variables override values loaded from the selected environment file.

The project validates:

- Whether `TEST_ENV` is QA or UAT.
- Whether the browser name is supported.
- Whether the timeout is a positive finite number.
- Whether required URL, username, and password values exist.

## 12. Browser and Cross-Browser Support

The framework supports:

- Chromium
- Firefox
- WebKit

The browser is selected in `hooks/hooks.ts` using `runtimeConfig.browserName`.

Although `playwright.config.ts` is present, Cucumber is not using Playwright Test configuration automatically. The real browser settings used during Cucumber execution come from `config/config.ts`, and browsers are launched by the hooks.

## 13. Reporting

The runner creates both:

- `reports/cucumber-report.json`
- `reports/index.html`

The JSON report is produced by Cucumber. The HTML report is created by a custom utility that:

- Reads Cucumber JSON.
- Calculates scenario pass/fail counts.
- Converts scenario and step durations.
- Shows tags and error messages.
- Embeds base64 failure screenshots.
- Applies HTML escaping for safe output.

On a failed scenario, the screenshot is attached to Cucumber, and the HTML report renders it as an embedded image.

## 14. Tags

The feature file uses:

- `@smoke`
- `@regression`

Tags allow targeted execution.

Examples:

```powershell
npm run test:bdd -- --tags "@smoke"
npm run test:bdd -- --tags "@regression"
npm run test:bdd -- --tags "@smoke or @regression"
```

The runner also accepts `TAGS` from the environment.

## 15. Assertions and Synchronization

The success assertion is based on:

- Waiting for the URL path to end in `/inventory.html`.
- Waiting for the `.inventory_list` element to become visible.

The error assertion:

- Waits for `[data-test="error"]` to become visible.
- Reads its text.
- Throws an error if the element is visible but empty.

The framework uses Playwright's explicit waiting and locator state checks instead of fixed `sleep` calls. Each configured timeout is passed to Cucumber and Playwright operations.

## 16. Common Commands

```powershell
# Install dependencies
npm install

# Install Chromium
npx playwright install chromium

# Run all tests
npm run test:bdd

# Run headed mode
npm run test:bdd:headed

# Run smoke tests
npm run test:bdd -- --tags "@smoke"

# Run one feature
npm run test:bdd -- features/login.feature

# Check TypeScript
npm run typecheck

# Generate the report through the runner
npm run test:bdd:html
```

Cross-browser example:

```powershell
$env:BROWSER = "firefox"
npx playwright install firefox
npm run test:bdd
Remove-Item Env:BROWSER
```

Environment example:

```powershell
$env:TEST_ENV = "uat"
npm run test:bdd
Remove-Item Env:TEST_ENV
```

## 17. Strengths of the Framework

- Clear separation of feature, automation, and page logic
- Reusable Page Object methods
- Isolated browser state for each scenario
- Environment and browser selection
- Failure screenshots
- JSON and HTML reporting
- TypeScript strict mode
- Tagged test execution
- Explicit synchronization
- Centralized timeout and configuration handling

## 18. Possible Improvements

A senior engineer might extend the project with:

- Playwright traces for failed scenarios
- Video recording
- A retry policy
- Parallel Cucumber execution
- CI/CD integration
- JUnit or Allure reporting
- Multiple environment data sets
- Secure credential management
- Accessibility testing
- API setup and cleanup
- Visual regression testing
- Scenario-level test data instead of hard-coded credentials
- A reusable Page Object base class
- Extended assertions using Playwright `expect`
- Centralized logging

For parallel execution, Playwright browsers, pages, and Cucumber worlds would remain isolated, but report writing and shared directories would need to be made safe.

## 19. Frequently Asked Interview Questions

### Why did you use Cucumber?

Cucumber allows scenarios to be written in Gherkin and shared with non-technical stakeholders. It improves collaboration and makes the project's acceptance criteria readable.

### How does Cucumber connect to Playwright?

Cucumber executes step-definition functions. Those functions call methods on page objects. The page objects use Playwright's `Page`, `Locator`, and browser APIs.

### What is the Page Object Model?

POM is a design pattern that keeps selectors and UI interactions inside a page class. Features and step definitions remain focused on behavior instead of low-level locators.

### How do you isolate test scenarios?

The `Before` hook creates a new browser context and page for every scenario. The `After` hook closes them after execution. Browser context isolation prevents cookies and session state from leaking between scenarios.

### How do you handle failures?

The `After` hook checks Cucumber's scenario status. If failed, it takes a full-page screenshot, saves it to `screenshots/`, and attaches it to Cucumber's JSON result. The custom HTML report embeds the image.

### What browsers are supported?

Chromium, Firefox, and WebKit. The browser is selected through the `BROWSER` environment variable and launched in `hooks/hooks.ts`.

### Is Playwright Test being used?

No. Cucumber is the runner. Playwright is used as the browser automation library. `playwright.config.ts` exposes shared settings, but Cucumber hooks launch Playwright browsers directly.

### How do you run smoke tests?

The smoke scenario is tagged `@smoke`. It can be run with:

```powershell
npm run test:bdd -- --tags "@smoke"
```

### How do you handle environment data?

`TEST_ENV` selects `.env.qa` or `.env.uat`. dotenv loads the file values, and shell environment variables are allowed to override them.

### How does the framework synchronize with the application?

It uses Playwright locator waits, `waitForURL`, visible-state waits, and a configured timeout. It avoids fixed delays such as `waitForTimeout`.

### How does the HTML report work?

Cucumber creates JSON, and `createHtmlReport` converts it into HTML. It calculates status counts, renders step details and durations, and embeds screenshot attachments.

### How would you reduce flaky tests?

- Prefer user-visible locators.
- Use explicit waits.
- Isolate test state.
- Avoid fixed delays.
- Ensure unique test data.
- Handle environmental differences.
- Add robust network or application waits.
- Capture traces and screenshots on failures.
- Use retries only after diagnosing the root cause.

### How would you add a new feature?

1. Add a Gherkin scenario to `features/`.
2. Create or reuse step definitions.
3. Add page methods to a page object.
4. Add locators and waits to the page object.
5. Run the focused feature or tag.
6. Verify the JSON and HTML reports.

### What would you change first for a production framework?

I would add CI/CD integration, Playwright traces, retries, secure secrets, parallel execution, stronger logging, and reporting integrations. I would also centralize test data and expand the framework to cover more application areas.
