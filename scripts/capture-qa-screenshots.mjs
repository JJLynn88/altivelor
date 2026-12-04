import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const outputDir = 'qa/screenshots/directive-029';
const viewports = {
  desktop: { width: 1440, height: 1000 },
  tablet: { width: 834, height: 1112 },
  mobile: { width: 390, height: 844 },
};
const routes = [
  ['home', '/'],
  ['virtual-showroom', '/virtual-showroom'],
  ['king-air-cabin', '/virtual-showroom/king-air-360'],
  ['mission-studio', '/mission-studio'],
  ['aircraft-exchange', '/aircraft-exchange'],
];

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];

for (const [name, path] of routes) {
  for (const [viewportName, viewport] of Object.entries(viewports)) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    const response = await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1500);

    const diagnostics = await page.evaluate(() => {
      const brokenImages = [...document.images]
        .filter((image) => !image.complete || image.naturalWidth === 0)
        .map((image) => image.getAttribute('src'))
        .filter((src) => Boolean(src));
      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        brokenImages,
      };
    });

    const file = `${outputDir}/${name}-${viewportName}.png`;
    await page.screenshot({ path: file, fullPage: true });
    results.push({
      name,
      path,
      viewport: viewportName,
      status: response?.status() ?? null,
      file,
      pageErrors,
      consoleErrors,
      ...diagnostics,
    });
    await context.close();
  }
}

await browser.close();
await writeFile(`${outputDir}/capture-summary.json`, JSON.stringify(results, null, 2));

const failures = results.filter((result) =>
  result.status !== 200 || result.horizontalOverflow || result.brokenImages.length > 0 ||
  result.pageErrors.length > 0
);
console.log(JSON.stringify({ captures: results.length, failures: failures.length, failures }, null, 2));
if (failures.length > 0) process.exitCode = 1;
