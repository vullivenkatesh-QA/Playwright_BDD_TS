# Playwright BDD Framework

An example browser-automation framework for SauceDemo using Playwright, TypeScript, and Cucumber. Cucumber executes the scenarios; this project does not use the Playwright Test runner.

## A. Project architecture

```text
playwright-bdd-framework/
├── features/
│   └── login.feature           # Human-readable Gherkin scenarios and tags
├── step-definitions/
│   └── login.steps.ts          # Connects each Gherkin step to a page action
├── pages/
│   └── LoginPage.ts            # Login selectors and reusable UI interactions
├── hooks/
│   └── hooks.ts                # Scenario browser lifecycle and failure screenshots
├── config/
│   ├── config.ts               # Loads and validates runtime/environment settings
│   ├── .env.qa                 # QA URL and test credentials
│   └── .env.uat                # UAT URL and test credentials
├── test-runner/
│   └── runner.ts               # Starts Cucumber and creates the HTML report
├── utils/
│   └── htmlReport.ts           # Converts Cucumber JSON results into readable HTML
├── reports/                    # Generated cucumber-report.json and index.html
├── screenshots/                # PNG screenshots saved for failed scenarios
├── cucumber.js                 # Cucumber paths, TypeScript loading, and default formatter
├── playwright.config.ts        # Exposes the shared browser runtime settings
├── tsconfig.json               # TypeScript compiler settings
├── package.json                # Dependencies and npm commands
└── README.md
```

`playwright.config.ts` exposes browser settings for reference; Cucumber hooks consume the shared values in `config/config.ts`. Cucumber, not Playwright Test, is the scenario runner.

## B. Install dependencies

```bash
npm install
```

## C. Install Playwright browsers

Install the browser used by default:

```bash
npx playwright install chromium
```

To use Firefox or WebKit, install them as well:

```bash
npx playwright install firefox webkit
```

## D. Configure environment files

`TEST_ENV` selects `config/.env.qa` or `config/.env.uat`; it defaults to `qa`. Both supplied files target SauceDemo using the credentials provided for this exercise. Edit the values to point to a separately configured environment. Shell environment variables override values from dotenv.

Required variables:

```dotenv
BASE_URL=https://www.saucedemo.com/
USERNAME=standard_user
PASSWORD=secret_sauce
```

Additional optional variables are `BROWSER` (`chromium`, `firefox`, or `webkit`), `HEADLESS` (`true` or `false`), and `TIMEOUT` (milliseconds). On Windows, the operating system already defines `USERNAME`; use `BDD_USERNAME` if you need to override the username from a shell.

PowerShell examples:

```powershell
$env:TEST_ENV = "uat"
npm run test:bdd
Remove-Item Env:TEST_ENV

$env:BROWSER = "firefox"
npx playwright install firefox
npm run test:bdd
Remove-Item Env:BROWSER
```

## E. Run all BDD tests

```bash
npm run test:bdd
```

Every `features/**/*.feature` file is run. The runner creates both `reports/cucumber-report.json` and `reports/index.html`.

## F. Run a specific feature

```bash
npx cucumber-js features/login.feature
```

To also create the generated HTML report, run the framework runner with a path:

```bash
npm run test:bdd -- features/login.feature
```

## G. Run a specific scenario or tag

Run scenarios tagged `@smoke`:

```bash
npm run test:bdd -- --tags "@smoke"
```

Run the invalid-login regression scenario:

```bash
npm run test:bdd -- --tags "@regression"
```

Tags can also be supplied as an environment variable, for example `TAGS=@smoke`.

## H. Run in headed mode

```bash
npm run test:bdd:headed
```

Or set `HEADLESS=false` for an individual run. The headed npm script uses `cross-env` to work across Windows, macOS, and Linux.

## I. Generate/view the HTML report

```bash
npm run test:bdd:html
```

Open `reports/index.html` after the run. The report includes features, scenarios, tags, steps, pass/fail statuses, scenario duration, error messages, and attached failure screenshots.

## J. Failure screenshots

The Cucumber `After` hook takes a full-page PNG screenshot if the scenario failed. It saves the file under `screenshots/` and attaches the image to Cucumber's scenario result. The HTML report embeds that attachment so it can be viewed directly in the report. The hook closes the page, context, and browser even when screenshot handling fails.

## K. End-to-end execution flow

```text
Feature File
     ↓
Cucumber
     ↓
Step Definition
     ↓
Page Object
     ↓
Playwright
     ↓
Browser
     ↓
Application
     ↓
Cucumber Report
```

Gherkin describes the behavior in `features/`. Cucumber matches each `Given`/`When`/`Then` sentence to `step-definitions/`. Step definitions use the `LoginPage` object, which performs interactions through a Playwright `Page`. A `BrowserContext` isolates each scenario's browser state. Hooks create and clean up those resources and attach screenshots on failures. The runner saves Cucumber results as JSON and formats them as HTML.
