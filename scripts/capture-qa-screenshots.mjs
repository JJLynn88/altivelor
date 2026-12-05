import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const outputDir = process.env.QA_CAPTURE_DIR ?? 'qa/screenshots/directive-029';
const viewports = {
  desktop: { width: 1440, height: 1000 },
  tablet: { width: 834, height: 1112 },
  mobile: { width: 390, height: 844 },
};
const routes = [
  ['home', '/'],
  ['aircraft-exchange', '/aircraft-exchange'],
  ['aircraft-exchange-compare', '/aircraft-exchange/compare'],
  ['aircraft-exchange-listing', '/aircraft-exchange/9009'],
  ['aircraft-exchange-compare-demo', '/aircraft-exchange/compare?ids=9009,9001,9019'],
  ['demo-credits', '/demo-credits'],
  ['aircraft-exchange-detail-not-found', '/aircraft-exchange/__qa_missing__'],
  ['ownership-intelligence', '/ownership-intelligence'],
  ['charter-network', '/charter-network'],
  ['exchange', '/exchange'],
  ['exchange-buyer', '/exchange/buyer'],
  ['exchange-seller', '/exchange/seller'],
  ['exchange-mandates', '/exchange/mandates'],
  ['escrow-settlement', '/escrow-settlement'],
  ['private-office', '/private-office'],
  ['market-intelligence', '/market-intelligence'],
  ['mission-studio', '/mission-studio'],
  ['charter-network-proposals', '/charter-network'],
  ['virtual-showroom', '/virtual-showroom'],
  ['virtual-showroom-compare', '/virtual-showroom/compare?ids=king-air-360,g700'],
  ['king-air-cabin', '/virtual-showroom/king-air-360'],
  ['king-air-260-cabin', '/virtual-showroom/king-air-260'],
  ['king-air-360er-cabin', '/virtual-showroom/king-air-360er'],
  ['pc-12-ngx-cabin', '/virtual-showroom/pc-12-ngx'],
  ['tbm-960-cabin', '/virtual-showroom/tbm-960'],
  ['piper-m600-cabin', '/virtual-showroom/piper-m600'],
  ['citation-latitude-cabin', '/virtual-showroom/citation-latitude'],
  ['g700-cabin', '/virtual-showroom/g700'],
  ['phenom-300e-cabin', '/virtual-showroom/phenom-300e'],
  ['challenger-3500-cabin', '/virtual-showroom/challenger-3500'],
  ['g280-cabin', '/virtual-showroom/g280'],
  ['g500-cabin', '/virtual-showroom/g500'],
  ['g600-cabin', '/virtual-showroom/g600'],
  ['g650er-cabin', '/virtual-showroom/g650er'],
  ['g800-cabin', '/virtual-showroom/g800'],
  ['global-7500-cabin', '/virtual-showroom/global-7500'],
  ['global-8000-cabin', '/virtual-showroom/global-8000'],
  ['falcon-8x-cabin', '/virtual-showroom/falcon-8x'],
  ['falcon-10x-cabin', '/virtual-showroom/falcon-10x'],
  ['vision-jet-sf50-cabin', '/virtual-showroom/vision-jet-sf50'],
  ['hondajet-elite-ii-cabin', '/virtual-showroom/hondajet-elite-ii'],
  ['citation-cj4-gen2-cabin', '/virtual-showroom/citation-cj4-gen2'],
  ['citation-xls-gen2-cabin', '/virtual-showroom/citation-xls-gen2'],
  ['learjet-75-liberty-cabin', '/virtual-showroom/learjet-75-liberty'],
  ['hawker-900xp-cabin', '/virtual-showroom/hawker-900xp'],
  ['login', '/login'],
  ['signup', '/signup'],
  ['client-login', '/client-login'],
  ['my-altivelor', '/my-altivelor'],
  ['admin-media-management', '/admin/media-management'],
  ['admin-aviation-completeness', '/admin/aviation-completeness'],
  ['sell-aircraft', '/sell-aircraft'],
  ['not-found', '/__qa_not_found__'],
];

const routePatterns = [...routes.map(([, route]) => route), '/aircraft-exchange/:id', '/virtual-showroom/:id'].map((route) => {
  const pathname = new URL(route, baseUrl).pathname;
  return new RegExp(`^${pathname.replace(/:[^/]+/g, '[^/]+').replaceAll('/', '\\/')}/?$`);
});
const requestedRoutes = process.env.QA_ROUTES?.split(',').map((name) => name.trim()).filter(Boolean);
const selectedRoutes = requestedRoutes?.length
  ? routes.filter(([name]) => requestedRoutes.includes(name))
  : routes;
const unknownRoutes = requestedRoutes?.filter((name) => !routes.some(([routeName]) => routeName === name)) ?? [];
if (unknownRoutes.length > 0) throw new Error(`Unknown QA route names: ${unknownRoutes.join(', ')}`);

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];

for (const [name, path] of selectedRoutes) {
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
    if (['login', 'signup', 'client-login', 'my-altivelor'].includes(name)) {
      await page.waitForTimeout(1500);
    }
    if (name === 'charter-network-proposals') {
      await page.getByRole('button', { name: 'Request Proposals' }).click();
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(300);
    await page.evaluate(async () => {
      const scrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      const step = Math.max(300, Math.floor(window.innerHeight * 0.75));
      for (let position = 0; position < document.documentElement.scrollHeight; position += step) {
        window.scrollTo({ top: position, behavior: 'instant' });
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.documentElement.style.scrollBehavior = scrollBehavior;
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => {
        if (image.complete) return Promise.resolve();
        return new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
          setTimeout(resolve, 3000);
        });
      }));
    });
    await page.waitForTimeout(700);

    const diagnostics = await page.evaluate((patterns) => {
      const routePatterns = patterns.map((pattern) => new RegExp(pattern));
      const brokenImages = [...document.images]
        .filter((image) => !image.complete || image.naturalWidth === 0)
        .map((image) => image.currentSrc || image.getAttribute('src'))
        .filter((src) => Boolean(src));
      const brokenLinks = [...document.querySelectorAll('a[href]')]
        .map((anchor) => {
          const href = anchor.getAttribute('href');
          if (!href) return null;
          const target = new URL(href, window.location.href);
          if (target.origin !== window.location.origin || target.hash && target.pathname === window.location.pathname) return null;
          return {
            href: `${target.pathname}${target.search}`,
            text: (anchor.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 80),
          };
        })
        .filter((link) => link && !routePatterns.some((pattern) => pattern.test(new URL(link.href, window.location.origin).pathname)));
      const formIssues = [...document.forms].flatMap((form, index) => {
        const fields = [...form.querySelectorAll('input:not([type="hidden"]), select, textarea')];
        const unlabeledFields = fields
          .filter((field) => !field.labels?.length && !field.getAttribute('aria-label') && !field.getAttribute('aria-labelledby'))
          .map((field) => ({ tag: field.tagName.toLowerCase(), type: field.getAttribute('type'), name: field.getAttribute('name') }));
        const hasSubmit = [...form.querySelectorAll('button, input')].some((control) =>
          control.tagName === 'BUTTON' ? !control.disabled && (control.getAttribute('type') ?? 'submit') === 'submit'
            : control.getAttribute('type') === 'submit' && !control.disabled,
        );
        return [
          ...unlabeledFields.map((field) => ({ form: index, issue: 'unlabeled-field', field })),
          ...(fields.length > 0 && !hasSubmit ? [{ form: index, issue: 'missing-submit-control' }] : []),
        ];
      });
      const showroomIllustrations = [...document.querySelectorAll('img[data-showroom-illustration="true"]')];
      const illustrationCoverage = {
        count: showroomIllustrations.length,
        loaded: showroomIllustrations.filter((image) => image.complete && image.naturalWidth > 0).length,
      };
      const viewportWidth = document.documentElement.clientWidth;
      const offendingElements = [...document.querySelectorAll('*')]
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === 'string' ? element.className.slice(0, 160) : '',
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            width: Math.round(rect.width),
            text: (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 80),
          };
        })
        .filter((element) => element.width > 0 && (element.left < -1 || element.right > viewportWidth + 1))
        .slice(0, 12);
      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth,
        horizontalOverflow: document.documentElement.scrollWidth > viewportWidth,
        brokenImages,
        brokenLinks,
        formIssues,
        illustrationCoverage,
        offendingElements,
      };
    }, routePatterns.map((pattern) => pattern.source));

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
  result.brokenLinks.length > 0 || result.formIssues.length > 0 || result.pageErrors.length > 0 ||
  (result.name === 'virtual-showroom' &&
    (result.illustrationCoverage.count !== 25 || result.illustrationCoverage.loaded !== 25))
);
console.log(JSON.stringify({ captures: results.length, failures: failures.length, failures }, null, 2));
if (failures.length > 0) process.exitCode = 1;
