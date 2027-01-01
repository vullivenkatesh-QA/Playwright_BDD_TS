import { readFileSync, writeFileSync } from 'node:fs';

interface CucumberResult {
  status?: string;
  duration?: number | { seconds?: number; nanos?: number };
  error_message?: string;
}

interface CucumberEmbedding {
  mime_type?: string;
  data?: string;
}

interface CucumberStep {
  keyword?: string;
  name?: string;
  result?: CucumberResult;
  embeddings?: CucumberEmbedding[];
}

interface CucumberScenario {
  name?: string;
  type?: string;
  tags?: Array<{ name?: string }>;
  steps?: CucumberStep[];
  before?: CucumberStep[];
  after?: CucumberStep[];
}

interface CucumberFeature {
  name?: string;
  elements?: CucumberScenario[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function durationInMilliseconds(duration: CucumberResult['duration']): number {
  if (typeof duration === 'number') {
    return duration / 1_000_000;
  }
  if (duration && typeof duration === 'object') {
    return (duration.seconds ?? 0) * 1000 + (duration.nanos ?? 0) / 1_000_000;
  }
  return 0;
}

function getScenarioStatus(steps: CucumberStep[]): string {
  const statuses = steps
    .map((step) => step.result?.status)
    .filter((status): status is string => Boolean(status))
    .map((status) => status.toUpperCase());
  if (statuses.includes('FAILED')) return 'FAILED';
  if (statuses.includes('AMBIGUOUS') || statuses.includes('UNDEFINED')) return 'FAILED';
  if (statuses.includes('SKIPPED') || statuses.includes('PENDING')) return 'SKIPPED';
  return statuses.length > 0 && statuses.every((status) => status === 'PASSED')
    ? 'PASSED'
    : 'UNKNOWN';
}

function renderStep(step: CucumberStep): string {
  const status = step.result?.status?.toUpperCase() ?? 'UNKNOWN';
  const duration = durationInMilliseconds(step.result?.duration);
  const error = step.result?.error_message
    ? `<pre class="error">${escapeHtml(step.result.error_message)}</pre>`
    : '';
  const screenshots = (step.embeddings ?? [])
    .filter((attachment) => attachment.mime_type?.startsWith('image/') && attachment.data)
    .map(
      (attachment) =>
        `<img class="failure-image" alt="Failure screenshot" src="data:${escapeHtml(
          attachment.mime_type ?? 'image/png',
        )};base64,${attachment.data}" />`,
    )
    .join('');

  return `<li class="step ${status.toLowerCase()}">
    <div><strong>${escapeHtml(step.keyword ?? '')}${escapeHtml(step.name ?? '')}</strong>
      <span class="status">${escapeHtml(status)}</span>
      <span class="duration">${duration.toFixed(2)} ms</span></div>
    ${error}${screenshots}
  </li>`;
}

export function createHtmlReport(jsonPath: string, htmlPath: string): void {
  const features = JSON.parse(readFileSync(jsonPath, 'utf8')) as CucumberFeature[];
  const scenarios = features.flatMap((feature) =>
    (feature.elements ?? [])
      .filter((element) => element.type === 'scenario')
      .map((scenario) => ({ feature, scenario })),
  );
  const passed = scenarios.filter(({ scenario }) => {
    const steps = [...(scenario.before ?? []), ...(scenario.steps ?? []), ...(scenario.after ?? [])];
    return getScenarioStatus(steps) === 'PASSED';
  }).length;
  const failed = scenarios.filter(({ scenario }) => {
    const steps = [...(scenario.before ?? []), ...(scenario.steps ?? []), ...(scenario.after ?? [])];
    return getScenarioStatus(steps) === 'FAILED';
  }).length;

  const featureMarkup = features
    .map((feature) => {
      const featureScenarios = (feature.elements ?? []).filter(
        (element) => element.type === 'scenario',
      );
      if (featureScenarios.length === 0) return '';

      return `<section class="feature">
        <h2>Feature: ${escapeHtml(feature.name ?? 'Unnamed feature')}</h2>
        ${featureScenarios
          .map((scenario) => {
            const allSteps = [
              ...(scenario.before ?? []),
              ...(scenario.steps ?? []),
              ...(scenario.after ?? []),
            ];
            const status = getScenarioStatus(allSteps);
            const duration = allSteps.reduce(
              (total, step) => total + durationInMilliseconds(step.result?.duration),
              0,
            );
            const tags = (scenario.tags ?? [])
              .map((tag) => tag.name ?? '')
              .filter(Boolean)
              .join(' ');
            const failures = allSteps
              .filter((step) => step.result?.error_message)
              .map((step) => `<pre class="error">${escapeHtml(step.result?.error_message ?? '')}</pre>`)
              .join('');

            return `<article class="scenario ${status.toLowerCase()}">
              <h3>${escapeHtml(scenario.name ?? 'Unnamed scenario')}</h3>
              <p class="meta"><span class="status">${status}</span>
                <span>${duration.toFixed(2)} ms</span>
                <span>${escapeHtml(tags)}</span></p>
              ${failures}
              <ol class="steps">${(scenario.steps ?? []).map(renderStep).join('')}</ol>
              ${(scenario.before ?? []).map(renderStep).join('')}
              ${(scenario.after ?? []).map(renderStep).join('')}
            </article>`;
          })
          .join('')}
      </section>`;
    })
    .join('');

  const report = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Cucumber BDD Test Report</title>
  <style>
    body{font:15px/1.5 Arial,sans-serif;margin:0 auto;max-width:1100px;padding:24px;color:#202124}
    h1{margin-bottom:4px}.summary,.meta{display:flex;gap:18px;flex-wrap:wrap;color:#555}
    .feature{margin:28px 0}.scenario{border:1px solid #ddd;border-left:5px solid #777;border-radius:4px;margin:14px 0;padding:14px}
    .scenario.passed{border-left-color:#248a45}.scenario.failed{border-left-color:#c5221f}
    .scenario.skipped{border-left-color:#d28b00}.steps{padding-left:24px}
    .step{margin:8px 0}.step.passed .status{color:#248a45}.step.failed .status{color:#c5221f}
    .status{font-weight:bold}.duration{color:#666;margin-left:12px}.error{white-space:pre-wrap;background:#fff0f0;padding:10px;overflow:auto}
    .failure-image{display:block;max-width:100%;height:auto;border:1px solid #ccc;margin:12px 0}
  </style>
</head>
<body>
  <h1>Cucumber BDD Test Report</h1>
  <p class="summary"><span>Scenarios: ${scenarios.length}</span>
    <span>Passed: ${passed}</span><span>Failed: ${failed}</span>
    <span>Environment: ${escapeHtml(process.env.TEST_ENV ?? 'qa')}</span></p>
  ${featureMarkup || '<p>No scenarios were reported.</p>'}
</body>
</html>`;

  writeFileSync(htmlPath, report, 'utf8');
}
