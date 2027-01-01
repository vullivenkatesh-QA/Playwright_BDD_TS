import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { createHtmlReport } from '../utils/htmlReport';

async function run(): Promise<void> {
  const projectRoot = process.cwd();
  const reportsDirectory = path.join(projectRoot, 'reports');
  const jsonReportPath = path.join(reportsDirectory, 'cucumber-report.json');
  const htmlReportPath = path.join(reportsDirectory, 'index.html');
  const cucumberCliPath = path.join(
    projectRoot,
    'node_modules',
    '@cucumber',
    'cucumber',
    'bin',
    'cucumber.js',
  );

  if (!existsSync(cucumberCliPath)) {
    throw new Error('Cucumber CLI was not found. Run npm install before starting the tests.');
  }
  mkdirSync(reportsDirectory, { recursive: true });

  // Cucumber runs every feature and loads the TypeScript hooks and step definitions.
  const cucumberArguments = [
    cucumberCliPath,
    '--format',
    'json:reports/cucumber-report.json',
    ...process.argv.slice(2),
  ];
  if (process.env.TAGS && !process.argv.includes('--tags')) {
    cucumberArguments.push('--tags', process.env.TAGS);
  }

  const exitCode = await new Promise<number>((resolve, reject) => {
    const cucumber = spawn(process.execPath, cucumberArguments, {
      cwd: projectRoot,
      env: process.env,
      stdio: 'inherit',
    });
    cucumber.once('error', reject);
    cucumber.once('close', (code) => resolve(code ?? 1));
  });

  if (!existsSync(jsonReportPath)) {
    throw new Error('Cucumber did not produce its JSON report; see the runner output above.');
  }

  // The HTML report is generated from the same Cucumber results and screenshot attachments.
  createHtmlReport(jsonReportPath, htmlReportPath);
  console.log(`HTML report: ${htmlReportPath}`);
  process.exitCode = exitCode;
}

run().catch((error: unknown) => {
  console.error('BDD test run failed:', error);
  process.exitCode = 1;
});
