import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const base = new URL(process.env.BASE_URL ?? 'http://127.0.0.1:3081');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)) {
  throw new Error('Use a loopback review server with synthetic data.');
}

const root = process.env.QA_CAPTURE_DIR ?? 'qa/evidence/directive-074';
const capturesDir = join(root, 'screenshots');
const viewportSizes = [
  { width: 390, height: 844 },
  { width: 834, height: 1112 },
  { width: 1440, height: 1000 },
];
const routes = [
  ['home', '/'],
  ['collection', '/aircraft-exchange'],
  ['listing-detail', '/aircraft-exchange/9009'],
  ['listing-compare', '/aircraft-exchange/compare?ids=9009,9001'],
  ['mission-studio', '/mission-studio'],
  ['showroom', '/virtual-showroom'],
  ['showroom-compare', '/virtual-showroom/compare?ids=king-air-360,g700'],
  ...['g700', 'g800', 'king-air-360', 'g650er', 'global-7500', 'pc-12-ngx', 'phenom-300e', 'citation-latitude']
    .map(id => [id, `/virtual-showroom/${id}`]),
  ['aircraft-models', '/aircraft-models'],
  ['ownership-intelligence', '/ownership-intelligence'],
  ['exchange', '/exchange'],
  ['buyer-registration', '/exchange/buyer'],
  ['seller-listing', '/exchange/seller'],
  ['buyer-mandates', '/exchange/mandates'],
  ['market-intelligence', '/market-intelligence'],
  ['transaction-room', '/transaction-room'],
  ['escrow-settlement', '/escrow-settlement'],
  ['charter-network', '/charter-network'],
  ['private-office', '/private-office'],
  ['partner-alliance', '/partner-alliance'],
  ['sign-in', '/client-login'],
  ['sign-up', '/signup'],
  ['my-altivelor', '/my-altivelor'],
  ['verification-lookup', '/verify/alt_review_fixture'],
  ['demo-disclosures', '/demo-credits'],
];
const selected = process.env.QA_ROUTES?.split(',').map(value => value.trim()).filter(Boolean);
if (selected?.some(name => !routes.some(([known]) => known === name))) {
  throw new Error('QA_ROUTES includes an unrecognized capture key.');
}
const reviewRoutes = selected?.length ? routes.filter(([name]) => selected.includes(name)) : routes;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const source = {
  commit: git('rev-parse', 'HEAD'),
  trackedWorktreeChanges: git('status', '--porcelain', '--untracked-files=no').split('\n').filter(Boolean),
};

await mkdir(capturesDir, { recursive: true });
const executablePath = process.env.CHROMIUM_EXECUTABLE;
const browser = await chromium.launch({ headless: true, executablePath });

async function sweep(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    // This sweep reads synthetic pages only. External calls and server writes are excluded.
    if (url.origin !== base.origin || !['GET', 'HEAD'].includes(request.method())) return route.abort();
    return route.continue();
  });

  const captures = [];
  try {
    for (const [key, path] of reviewRoutes) {
      const page = await context.newPage();
      const pageErrors = [];
      const failedApiReads = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      page.on('response', response => {
        const url = new URL(response.url());
        if (url.origin === base.origin && url.pathname.startsWith('/api/') && response.status() >= 400) {
          failedApiReads.push({ path: url.pathname, status: response.status() });
        }
      });
      const result = { key, path, width: viewport.width, pageErrors, failedApiReads };
      try {
        const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded', timeout: 20000 });
        result.status = response?.status() ?? null;
        await page.locator('main').first().waitFor({ timeout: 10000 });
        const decline = page.getByRole('button', { name: 'Decline', exact: true });
        if (await decline.isVisible()) await decline.click();
        await page.evaluate(async () => {
          // Trigger native lazy loading for full-page captures while preserving page layout.
          for (const image of document.images) if (image.loading === 'lazy') image.loading = 'eager';
          await Promise.race([
            Promise.all([document.fonts.ready, ...Array.from(document.images, image => image.decode().catch(() => {}))]),
            new Promise(resolve => setTimeout(resolve, 4500)),
          ]);
        });
        result.heading = await page.locator('h1').first().textContent({ timeout: 1500 }).catch(() => null);
        result.finalPath = new URL(page.url()).pathname;
        const { overflow, brokenImages } = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          brokenImages: [...document.images]
            .filter(image => image.getClientRects().length > 0 && image.complete && !image.naturalWidth)
            .map(image => new URL(image.currentSrc || image.src, location.href).pathname),
        }));
        result.overflow = overflow;
        result.brokenImages = brokenImages;
        result.file = join('screenshots', `${key}-${viewport.width}.jpg`);
        await page.screenshot({
          path: join(root, result.file), fullPage: true, animations: 'disabled', type: 'jpeg', quality: 70, timeout: 15000,
        });
      } catch (error) {
        result.error = String(error).split('\n')[0];
      } finally {
        await page.close();
      }
      captures.push(result);
      console.log(`${viewport.width} ${key} ${result.error ?? result.status} overflow=${result.overflow ?? '?'}`);
    }
  } finally {
    await context.close();
  }
  return captures;
}

try {
  const results = (await Promise.all(viewportSizes.map(sweep))).flat();
  await writeFile(join(root, 'capture-manifest.json'), JSON.stringify({
    source,
    review: 'Loopback synthetic visual sweep. External requests and server writes blocked. Results do not attest authorization or real inventory.',
    results,
  }, null, 2) + '\n');
  const failures = results.filter(result => result.error || result.status !== 200 || result.overflow > 1 ||
    result.brokenImages?.length || result.pageErrors.length);
  console.log(`${results.filter(result => result.file && !result.error).length}/${results.length} screenshots. ${failures.length} visual diagnostics flagged.`);
  if (failures.length > 0) process.exitCode = 1;
} finally {
  await browser.close();
}
