// Launch audit crawler. Starts at "/", follows every same-origin link it finds, and records per
// route and viewport: status signals, console errors, failed requests, broken images, horizontal
// overflow and placeholder wording. Then it clicks every visible link and button on the key pages
// and records what each one does. Run against a dev server started with VITE_ACADEMIC_DEMO=true.
//
//   BASE_URL=http://127.0.0.1:5173 AUDIT_DIR=/tmp/qa/shots node scripts/audit-navigation.mjs
//
// Output: <AUDIT_DIR>/<viewport>/<slug>.png and <AUDIT_DIR>/results-<phase>.json
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const outDir = process.env.AUDIT_DIR ?? 'qa/evidence/launch-baseline';
const maxPages = Number(process.env.AUDIT_MAX_PAGES ?? 140);
const skipShots = process.env.AUDIT_NO_SHOTS === 'true';
// AUDIT_PHASE: crawl | cta | all. AUDIT_CTA_VIEWPORTS limits the click pass, e.g. desktop or desktop,mobile.
const phase = process.env.AUDIT_PHASE ?? 'all';
const ctaViewports = (process.env.AUDIT_CTA_VIEWPORTS ?? 'desktop,mobile').split(',');
const ctaLimit = Number(process.env.AUDIT_CTA_LIMIT ?? 60);
const viewports = {
  desktop: { width: 1440, height: 1000 },
  mobile: { width: 390, height: 844 },
};
const placeholderPattern = /coming soon|lorem ipsum|placeholder|\bTODO\b|\bTBD\b|under construction|not yet (built|available)|no page yet/i;
const notFoundPattern = /page not found|404|doesn.t exist|cannot be found/i;
// Non-navigational buttons that only change local UI state; clicking them proves nothing.
const ignoredFileExt = /\.(png|jpe?g|webp|svg|pdf|zip|xml|txt|json|ico|mp4|glb)$/i;

const slugOf = (route) => (route === '/' ? 'home' : route.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/-+$/, '').toLowerCase().slice(0, 90));

function normalize(href, from) {
  let url;
  try { url = new URL(href, from); } catch { return null; }
  if (url.origin !== new URL(baseUrl).origin) return null;
  if (ignoredFileExt.test(url.pathname)) return null;
  // Query-string variants of one pathname render the same page; crawl one representative.
  return url.pathname.replace(/\/+$/, '') || '/';
}

async function inspectPage(page, route, viewportName) {
  const record = { route, viewport: viewportName, consoleErrors: [], pageErrors: [], failedRequests: [], badResponses: [], imageRequests: [] };
  const onConsole = (m) => { if (m.type() === 'error') record.consoleErrors.push(m.text().slice(0, 240)); };
  const onPageError = (e) => record.pageErrors.push(String(e.message ?? e).slice(0, 240));
  const onFailed = (r) => record.failedRequests.push(`${r.method()} ${new URL(r.url()).pathname} ${r.failure()?.errorText ?? ''}`.trim());
  const onResponse = (r) => {
    const u = new URL(r.url());
    if (r.request().resourceType() === 'image') record.imageRequests.push(`${u.origin === new URL(baseUrl).origin ? '' : u.origin}${u.pathname}`);
    if (u.origin === new URL(baseUrl).origin && r.status() >= 400 && !u.pathname.endsWith('favicon.ico')) record.badResponses.push(`${r.status()} ${u.pathname}`);
  };
  page.on('console', onConsole); page.on('pageerror', onPageError); page.on('requestfailed', onFailed); page.on('response', onResponse);
  const started = Date.now();
  try {
    const response = await page.goto(new URL(route, baseUrl).toString(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    record.httpStatus = response?.status() ?? null;
    // Network idle is never reached: public/airo-video-slots.js and airo-logo-orientation.js keep
    // re-fetching /airo-media.json. Use load plus a fixed settle delay instead.
    await page.waitForLoadState('load', { timeout: 15000 }).catch(() => { record.loadTimeout = true; });
    await page.waitForTimeout(1500);
    record.finalPath = new URL(page.url()).pathname + new URL(page.url()).search;
    record.redirectedTo = record.finalPath !== route ? record.finalPath : undefined;
    Object.assign(record, await page.evaluate(() => {
      const text = document.body.innerText || '';
      const imgs = [...document.images];
      const broken = imgs.filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => (i.getAttribute('src') || '').slice(0, 120));
      const links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
      return {
        title: document.title,
        h1: (document.querySelector('h1')?.textContent || '').trim().slice(0, 140),
        textLength: text.length,
        textSample: text.replace(/\s+/g, ' ').slice(0, 300),
        bodyText: text.slice(0, 20000),
        imageCount: imgs.length,
        brokenImages: [...new Set(broken)],
        links,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        scrollWidth: document.documentElement.scrollWidth,
        pageHeight: document.documentElement.scrollHeight,
        errorBoundary: /something went wrong|application error|unexpected error|failed to load/i.test(text),
      };
    }));
    record.imageRequests = [...new Set(record.imageRequests)];
    record.placeholderHits = [...new Set((record.bodyText.match(new RegExp(placeholderPattern, 'gi')) ?? []).map((s) => s.toLowerCase()))];
    record.looksNotFound = notFoundPattern.test(record.h1 + ' ' + record.textSample) && record.textLength < 1500;
  } catch (error) {
    record.navigationError = String(error.message ?? error).slice(0, 240);
  }
  record.loadMs = Date.now() - started;
  page.off('console', onConsole); page.off('pageerror', onPageError); page.off('requestfailed', onFailed); page.off('response', onResponse);
  return record;
}

const browser = await chromium.launch({ headless: true });
const results = { baseUrl, generatedAt: new Date().toISOString(), pages: [], ctas: [], routesFound: [] };
let desktopRoutes = [];

for (const [viewportName, size] of phase === 'cta' ? [] : Object.entries(viewports)) {
  let context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  let page = await context.newPage();
  await mkdir(`${outDir}/${viewportName}`, { recursive: true });
  const seen = new Set();
  // Mobile re-visits every route desktop discovered, then follows any extra links it finds.
  const queue = ['/', ...desktopRoutes];
  while (queue.length && seen.size < maxPages) {
    const route = queue.shift();
    if (seen.has(route)) continue;
    seen.add(route);
    if (page.isClosed()) {
      await context.close().catch(() => {});
      context = await browser.newContext({ viewport: size });
      page = await context.newPage();
    }
    const record = await inspectPage(page, route, viewportName);
    if (!skipShots && !record.navigationError) {
      const file = `${viewportName}/${slugOf(route)}.png`;
      await page.screenshot({ path: `${outDir}/${file}`, fullPage: true, timeout: 30000 }).then(() => { record.screenshot = file; }).catch((e) => { record.screenshotError = String(e.message).slice(0, 120); });
    }
    for (const href of record.links ?? []) {
      const next = normalize(href, new URL(route, baseUrl).toString());
      if (next && !seen.has(next) && !queue.includes(next)) queue.push(next);
    }
    delete record.links;
    results.pages.push(record);
    process.stdout.write(`${viewportName} ${route} -> ${record.finalPath ?? 'ERR ' + (record.navigationError ?? '')} | ${record.h1 ?? ''}\n`);
  }
  if (viewportName === 'desktop') desktopRoutes = [...seen];
  results.routesFound = [...new Set([...results.routesFound, ...seen])];
  await context.close().catch(() => {});
}

// CTA pass: click every visible link and button on the pages a visitor reaches first.
const ctaPages = (process.env.AUDIT_CTA_PAGES ?? '/,/aircraft-exchange,/virtual-showroom,/mission-studio,/ownership-intelligence,/exchange/seller,/client-login,/signup,/exchange,/exchange/buyer,/charter-network,/private-office,/escrow-settlement,/market-intelligence,/partner-alliance,/transaction-room,/aircraft-models,/my-altivelor').split(',');
for (const [viewportName, size] of phase === 'crawl' ? [] : Object.entries(viewports).filter(([name]) => ctaViewports.includes(name))) {
  const context = await browser.newContext({ viewport: size });
  const page = await context.newPage();
  for (const route of ctaPages) {
    await page.goto(new URL(route, baseUrl).toString(), { waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.waitForLoadState('load', { timeout: 12000 }).catch(() => {});
    await page.waitForTimeout(900);
    const total = await page.locator('a[href], button, [role="button"]').count();
    for (let i = 0; i < Math.min(total, ctaLimit); i += 1) {
      // Reload for each click so state from one click never masks another.
      if (i > 0) {
        await page.goto(new URL(route, baseUrl).toString(), { waitUntil: 'domcontentloaded' }).catch(() => {});
        await page.waitForLoadState('load', { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(600);
      }
      const target = page.locator('a[href], button, [role="button"]').nth(i);
      if (!(await target.isVisible().catch(() => false))) continue;
      const info = await target.evaluate((el) => ({ tag: el.tagName.toLowerCase(), text: (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 70), href: el.getAttribute('href'), disabled: el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true', type: el.getAttribute('type') })).catch(() => null);
      if (!info || info.disabled) continue;
      if (info.href && (info.href.startsWith('mailto:') || info.href.startsWith('tel:') || /^https?:/.test(info.href) && !info.href.startsWith(baseUrl))) { results.ctas.push({ viewport: viewportName, route, ...info, outcome: 'external-or-mailto', note: 'not followed' }); continue; }
      const errors = [];
      const onErr = (e) => errors.push(String(e.message ?? e).slice(0, 160));
      page.on('pageerror', onErr);
      const beforeUrl = page.url();
      const beforeText = await page.evaluate(() => document.body.innerText.length).catch(() => 0);
      await target.click({ timeout: 4000 }).catch((e) => errors.push('click: ' + String(e.message).split('\n')[0].slice(0, 120)));
      await page.waitForTimeout(700);
      const afterUrl = page.url();
      const state = await page.evaluate(() => ({
        dialog: !!document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open]'),
        toast: !!document.querySelector('[data-sonner-toast], [role="status"]:not(:empty)'),
        h1: (document.querySelector('h1')?.textContent || '').trim().slice(0, 100),
        len: document.body.innerText.length,
        expandedCount: document.querySelectorAll('[aria-expanded="true"]').length,
        nf: /page not found/i.test(document.body.innerText) && document.body.innerText.length < 1500,
      })).catch(() => ({}));
      page.off('pageerror', onErr);
      let outcome = 'no-visible-effect';
      if (afterUrl !== beforeUrl) outcome = state.nf ? 'navigates-to-404' : 'navigates';
      else if (state.dialog) outcome = 'opens-dialog';
      else if (state.toast) outcome = 'shows-toast';
      else if (Math.abs((state.len ?? 0) - beforeText) > 40 || state.expandedCount > 0) outcome = 'changes-page-content';
      if (errors.length) outcome += '+errors';
      results.ctas.push({ viewport: viewportName, route, index: i, ...info, outcome, landed: afterUrl !== beforeUrl ? new URL(afterUrl).pathname + new URL(afterUrl).search : undefined, errors: errors.length ? errors : undefined });
    }
    process.stdout.write(`cta ${viewportName} ${route} done (${results.ctas.filter((c) => c.viewport === viewportName && c.route === route).length} recorded)\n`);
  }
  await context.close();
}

await browser.close();
await mkdir(outDir, { recursive: true });
await writeFile(`${outDir}/results-${phase}.json`, JSON.stringify(results, null, 2));
console.log(`pages=${results.pages.length} ctas=${results.ctas.length}`);
