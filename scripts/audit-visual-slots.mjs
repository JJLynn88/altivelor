import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const outputDir = process.env.QA_AUDIT_DIR ?? 'qa/visual-audit';
const viewports = {
  desktop: { width: 1440, height: 1000 },
  mobile: { width: 390, height: 844 },
};

const AIRCRAFT = [
  'pc-12-ngx', 'phenom-300e', 'citation-latitude', 'challenger-3500', 'g280', 'g500', 'g600', 'g650er',
  'g700', 'g800', 'global-7500', 'global-8000', 'falcon-8x', 'falcon-10x', 'king-air-360', 'king-air-260',
  'king-air-360er', 'tbm-960', 'vision-jet-sf50', 'piper-m600', 'hondajet-elite-ii', 'citation-cj4-gen2',
  'citation-xls-gen2', 'learjet-75-liberty', 'hawker-900xp',
];
const routes = [
  ['home', '/'],
  ['virtual-showroom', '/virtual-showroom'],
  ['virtual-showroom-compare', '/virtual-showroom/compare?ids=king-air-360,g700'],
  ['mission-studio', '/mission-studio'],
  ['charter-network', '/charter-network'],
  ['exchange-seller', '/exchange/seller'],
  ['private-office', '/private-office'],
  ['aircraft-exchange', '/aircraft-exchange'],
  ['aircraft-exchange-listing', '/aircraft-exchange/9009'],
  ['aircraft-exchange-compare', '/aircraft-exchange/compare?ids=9009,9001,9019'],
  ['demo-credits', '/demo-credits'],
  ['ownership-intelligence', '/ownership-intelligence'],
  ['my-altivelor', '/my-altivelor'],
  ...AIRCRAFT.map((id) => [`detail-${id}`, `/virtual-showroom/${id}`]),
];

// Functional tool pages outside issue #21's priority list; they carry no visual slots by design.
const IMAGERY_NOT_REQUIRED = new Set(['ownership-intelligence', 'my-altivelor', 'demo-credits']);

const PLACEHOLDER = /(photography|imagery|image|photo)s?\s+(pending|unavailable|coming)|pending photography|no image|placeholder/i;

const only = process.env.AUDIT_ONLY?.split(',');
await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];

for (const [name, path] of routes) {
  if (only && !only.includes(name)) continue;
  for (const [viewportName, viewport] of Object.entries(viewports)) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(800);
    await page.getByRole('button', { name: 'Decline' }).click({ timeout: 1500 }).catch(() => {});
    await page.evaluate(async () => {
      document.documentElement.style.scrollBehavior = 'auto';
      const step = Math.max(300, Math.floor(window.innerHeight * 0.75));
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
      window.scrollTo(0, 0);
      await Promise.all([...document.images].map((image) => image.complete ? null : new Promise((resolve) => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', resolve, { once: true });
        setTimeout(resolve, 3000);
      })));
    });
    await page.waitForTimeout(400);

    const audit = await page.evaluate((placeholderSource) => {
      const placeholderPattern = new RegExp(placeholderSource, 'i');
      const visible = (element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width >= 48 && rect.height >= 48 && style.visibility !== 'hidden' && style.display !== 'none'
          && Number(style.opacity) > 0.05;
      };
      const images = [...document.images].filter(visible).map((image) => {
        const rect = image.getBoundingClientRect();
        return {
          src: image.currentSrc || image.getAttribute('src'),
          alt: image.alt,
          natural: [image.naturalWidth, image.naturalHeight],
          rendered: [Math.round(rect.width), Math.round(rect.height)],
          loaded: image.complete && image.naturalWidth > 0,
          illustration: image.dataset.showroomIllustration === 'true',
        };
      });
      const placeholders = [...document.querySelectorAll('p, span, div, h3')]
        .filter((element) => element.children.length === 0 && visible(element))
        .map((element) => (element.textContent ?? '').trim())
        .filter((text) => text.length > 0 && text.length < 90 && placeholderPattern.test(text));
      const backgroundImages = [...document.querySelectorAll('*')]
        .filter((element) => visible(element) && getComputedStyle(element).backgroundImage.includes('url('))
        .length;
      const illustrationBlocks = [...document.querySelectorAll('[data-showroom-illustration="true"]')]
        .filter((element) => element.tagName.toLowerCase() !== 'img' && visible(element)).length;
      return { images, placeholders, backgroundImages, illustrationBlocks, headings: document.querySelectorAll('h1,h2').length };
    }, PLACEHOLDER.source);

    const counts = new Map();
    for (const image of audit.images) counts.set(image.src, (counts.get(image.src) ?? 0) + 1);
    const duplicates = [...counts.entries()].filter(([, count]) => count > 1).map(([src, count]) => ({ src, count }));
    const lowResolution = audit.images
      .filter((image) => image.loaded && image.natural[0] > 0 && image.natural[0] < image.rendered[0] * 0.9 && image.rendered[0] >= 200)
      .map((image) => ({ src: image.src, natural: image.natural, rendered: image.rendered }));
    const broken = audit.images.filter((image) => !image.loaded).map((image) => image.src);

    const slotDefects = [];
    const detailId = name.startsWith('detail-') ? name.slice('detail-'.length) : null;
    if (detailId) {
      const hasHero = audit.images.some((image) => image.loaded && image.rendered[0] >= viewport.width * 0.8);
      if (!hasHero) slotDefects.push('missing loaded hero image');
      const requiredTabs = [
        ['Exterior', `[data-exterior-illustration="${detailId}"], img[alt*="exterior" i]`],
        ['Cabin Walkthrough', 'img[data-showroom-illustration="true"], [data-cabin-layout]'],
        ['Floor Plans', `[data-cabin-layout="${detailId}"], img[alt*="floor plan" i]`],
        ['Passenger Experience', 'svg, canvas, img'],
      ];
      for (const [tab, selector] of requiredTabs) {
        await page.getByRole('button', { name: tab, exact: true }).first().click();
        await page.waitForTimeout(500);
        const state = await page.evaluate(([sel, source]) => {
          const text = document.querySelector('main')?.innerText ?? '';
          return {
            present: Boolean(document.querySelector(sel)),
            placeholder: new RegExp(source, 'i').test(text),
          };
        }, [selector, PLACEHOLDER.source]);
        if (!state.present) slotDefects.push(`${tab}: required visual slot missing`);
        if (state.placeholder) slotDefects.push(`${tab}: placeholder text visible`);
      }
      await page.getByRole('button', { name: 'Overview', exact: true }).first().click();
      await page.waitForTimeout(300);
      const sections = await page.evaluate(() => ['mission-suitability', 'ownership-considerations', 'acquisition-options']
        .filter((sectionId) => !document.getElementById(sectionId)));
      for (const sectionId of sections) slotDefects.push(`overview: missing ${sectionId} section`);
    }
    const exteriorPhotos = audit.images.filter((image) => /exterior/i.test(image.alt) && image.loaded).length;
    if (name === 'virtual-showroom-compare' && audit.illustrationBlocks + exteriorPhotos < 2) slotDefects.push('compare: aircraft exterior imagery missing');

    results.push({
      name, viewport: viewportName, path, slotDefects, illustrationBlocks: audit.illustrationBlocks,
      imageCount: audit.images.length,
      illustrationCount: audit.images.filter((image) => image.illustration).length,
      photoCount: audit.images.filter((image) => !image.illustration && image.rendered[0] >= 200).length,
      placeholders: audit.placeholders,
      duplicates, lowResolution, broken,
      backgroundImages: audit.backgroundImages,
      images: audit.images,
    });
    await context.close();
  }
}

await browser.close();
await writeFile(`${outputDir}/summary.json`, JSON.stringify(results, null, 2));

const rows = results.map((result) => ({
  route: `${result.name}@${result.viewport}`,
  imgs: result.imageCount,
  illus: result.illustrationCount + result.illustrationBlocks,
  slotDefects: result.slotDefects.length,
  photos: result.photoCount,
  placeholders: result.placeholders.length,
  dupes: result.duplicates.length,
  lowRes: result.lowResolution.length,
  broken: result.broken.length,
}));
console.table(rows);
const defects = results.filter((result) => result.placeholders.length || result.broken.length
  || result.slotDefects.length
  || (result.imageCount + result.illustrationBlocks === 0 && !IMAGERY_NOT_REQUIRED.has(result.name)));
for (const defect of defects) {
  console.log(`DEFECT ${defect.name}@${defect.viewport}: ${[...defect.placeholders, ...defect.broken, ...defect.slotDefects].join('; ') || 'no imagery'}`);
}
console.log(JSON.stringify({ routes: results.length, defectiveRoutes: defects.length }));
if (defects.length > 0) process.exitCode = 1;
