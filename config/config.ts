import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import path from 'node:path';

const testEnvironment = process.env.TEST_ENV ?? 'qa';
if (!['qa', 'uat'].includes(testEnvironment)) {
  throw new Error(`Unsupported TEST_ENV "${testEnvironment}". Choose "qa" or "uat".`);
}

// Windows defines USERNAME for the signed-in account, so read the file value explicitly.
const environmentPath = path.resolve(__dirname, `.env.${testEnvironment}`);
const examplePath = path.resolve(__dirname, '.env.example');
const envFile = dotenv.config({
  path: existsSync(environmentPath) ? environmentPath : examplePath,
});

const baseUrl = process.env.BASE_URL;
const username = process.env.BDD_USERNAME ?? envFile.parsed?.USERNAME ?? process.env.USERNAME;
const password = process.env.PASSWORD;

if (!baseUrl || !username || !password) {
  throw new Error(
    `BASE_URL, USERNAME, and PASSWORD must be set in config/.env.${testEnvironment} or the environment.`,
  );
}

const browserName = process.env.BROWSER ?? 'chromium';
if (!['chromium', 'firefox', 'webkit'].includes(browserName)) {
  throw new Error(`Unsupported BROWSER "${browserName}". Choose chromium, firefox, or webkit.`);
}

const timeout = Number(process.env.TIMEOUT ?? 30000);
if (!Number.isFinite(timeout) || timeout <= 0) {
  throw new Error('TIMEOUT must be a positive number of milliseconds.');
}

export const runtimeConfig = {
  baseUrl,
  username,
  password,
  browserName: browserName as 'chromium' | 'firefox' | 'webkit',
  headless: (process.env.HEADLESS ?? 'true').toLowerCase() !== 'false',
  timeout,
};
