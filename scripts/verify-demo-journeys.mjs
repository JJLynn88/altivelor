import { chromium } from '@playwright/test';
// Requires the dev server running with VITE_ACADEMIC_DEMO=true.
const base = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const serverPosts = [];
const errors = [];
page.on('request', (r) => { if (r.method() !== 'GET' && r.url().includes('/api/')) serverPosts.push(r.url()); });
page.on('pageerror', (e) => errors.push(e.message));
const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass, detail }); };
const decline = () => page.getByRole('button', { name: 'Decline' }).click({ timeout: 1500 }).catch(() => {});

async function fillRequired(scope) {
  for (const el of await scope.locator('input[required], select[required], textarea[required]').all()) {
    if (!(await el.isVisible())) continue;
    const tag = await el.evaluate((n) => n.tagName.toLowerCase());
    const type = (await el.getAttribute('type')) ?? 'text';
    if (tag === 'select') { const opts = await el.locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean)); if (opts[0]) await el.selectOption(opts[0]); }
    else if (type === 'checkbox') await el.check();
    else if (type === 'email') await el.fill('demo@example.invalid');
    else if (type === 'number') await el.fill('2021');
    else if (type === 'tel') await el.fill('0000000');
    else if (type === 'password') await el.fill('demo-not-real');
    else await el.fill('Demo value');
  }
}

// 1. Exchange search -> listing -> inquiry
await page.goto(`${base}/aircraft-exchange`, { waitUntil: 'domcontentloaded' }); await decline();
await page.getByPlaceholder(/Model, manufacturer or location/).fill('G700'); await page.keyboard.press('Enter');
await page.waitForTimeout(500);
ok('search filters to G700', (await page.locator('article').count()) === 1, `${await page.locator('article').count()} cards`);
await page.getByRole('link', { name: 'View Listing' }).first().click(); await page.waitForURL(/aircraft-exchange\/\d+/);
ok('listing detail shows synthetic label', await page.locator('[data-synthetic-listing]').count() > 0);
await page.getByRole('button', { name: /Request Dossier/i }).click();
const modal = page.locator('div.fixed.inset-0').last();
await fillRequired(modal);
await modal.getByRole('button', { name: /submit|send|request/i }).last().click();
await page.waitForTimeout(500);
ok('inquiry completes in demo', await page.getByText(/Demonstration only: this synthetic listing sends nothing/).isVisible());

// 2. Buyer, seller, mandates, escrow, private office, estimator
for (const [name, path, button, success] of [
  ['buyer registration', '/exchange/buyer', /submit|register|create|request/i, /ALT-B-|received|submitted|thank/i],
  ['seller listing', '/exchange/seller', /submit|register|create|list/i, /ALT-L-|received|submitted|thank/i],
]) {
  await page.goto(base + path, { waitUntil: 'domcontentloaded' }); await decline();
  await fillRequired(page.locator('main'));
  // The listing form also needs a location country and a price (or price on request), which are not HTML-required.
  if (path === '/exchange/seller') {
    await page.getByLabel('Current location country').fill('United States');
    await page.getByLabel(/price on request|confidential/i).first().check().catch(() => {});
  }
  await page.locator('main form button[type=submit]').last().click({ timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(900);
  const body = await page.locator('main').innerText();
  ok(name, success.test(body), (body.match(success) ?? [''])[0]);
}
await page.goto(`${base}/market-intelligence`, { waitUntil: 'domcontentloaded' }); await decline();
await page.waitForTimeout(800);
const indicative = (await page.locator('main').innerText()).match(/INDICATIVE/gi)?.length ?? 0;
ok('market reference data populated', indicative > 5, `${indicative} indicative rows`);
await page.goto(`${base}/exchange/mandates`, { waitUntil: 'domcontentloaded' }); await decline(); await page.waitForTimeout(800);
ok('mandates listed', /DEMO-M-001/.test(await page.locator('main').innerText()));
await page.goto(`${base}/escrow-settlement`, { waitUntil: 'domcontentloaded' }); await decline(); await page.waitForTimeout(800);
ok('escrow sample transaction shown', /DEMO-000/.test(await page.locator('main').innerText()));

await browser.close();
console.table(results);
console.log(JSON.stringify({ serverWritesReached: serverPosts, pageErrors: errors }));
process.exitCode = results.every((r) => r.pass) && serverPosts.length === 0 ? 0 : 1;
