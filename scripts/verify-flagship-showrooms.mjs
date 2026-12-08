import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, expect } from '@playwright/test';

const baseURL = process.env.SHOWROOM_TEST_URL ?? 'http://127.0.0.1:3081';
const screenshots = process.env.SHOWROOM_SCREENSHOTS;
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH }
  : { channel: 'chrome' });

const cases = [
  {
    id: 'g700',
    featured: 'Forward club lounge',
    areas: ['Forward club lounge', 'Dining & conference', 'Aft lounge'],
  },
  {
    id: 'g800',
    featured: 'Dining & conference',
    areas: ['Forward galley', 'Forward club lounge', 'Dining & conference', 'Aft divan lounge'],
  },
  {
    id: 'global-7500',
    featured: 'Forward club suite',
    areas: ['Flight deck', 'Forward galley', 'Forward club suite', 'Side conference suite',
      'Divan and entertainment suite', 'Private stateroom', 'Aft lavatory'],
  },
  {
    id: 'king-air-360',
    featured: 'Club cabin',
    areas: ['Forward refreshment center and flight deck', 'Club cabin', 'Aft belted lavatory'],
  },
];

try {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  for (const width of [390, 834, 1440]) {
    const page = await browser.newPage({ baseURL, viewport: { width, height: 1000 } });
    try {
      for (const { id, featured, areas } of cases) {
        const response = await page.goto(`/virtual-showroom/${id}`);
        assert.equal(response.status(), 200);
        const tour = page.locator('[data-cabin-tour]');
        const thumbs = tour.getByRole('list', { name: 'Cabin areas' });
        await expect(thumbs.getByRole('button')).toHaveCount(areas.length);
        await page.getByRole('button', { name: 'Decline', exact: true }).click({ timeout: 1500 }).catch(() => {});
        for (const area of areas) {
          await thumbs.getByRole('button', { name: area, exact: true }).click();
          await expect(tour.locator('[data-zone-label]')).toHaveText(area);
          if (id === 'g700' && area === 'Dining & conference') {
            await expect(tour.getByText('Concept floor plan', { exact: true })).toBeVisible();
            await expect(tour.locator('[data-tour-image]')).toHaveCount(0);
          } else {
            const image = tour.locator('[data-tour-image]');
            await image.evaluate(element => element.decode());
            const source = await image.getAttribute('src');
            assert.ok(source.startsWith(`/media/cabins/${id}/`), source);
          }
        }
        if (id === 'g700') {
          await tour.getByRole('button', { name: 'Cabin Configurations', exact: true }).click();
          await tour.locator('[data-config-card="master"]').getByRole('button', { name: 'Use this layout' }).click();
          await expect(thumbs.getByRole('button', { name: 'Master suite' })).toBeVisible();
          await expect(thumbs.getByRole('button', { name: 'Aft lounge' })).toHaveCount(0);
        }
        await thumbs.getByRole('button', { name: featured, exact: true }).click();
        await tour.getByRole('button', { name: 'Floor Plan', exact: true }).click();
        await expect(tour.locator('[data-panel="plan"]')).toBeVisible();
        await expect(tour.locator('[data-zone-label]')).toHaveText(featured);
        await expect(tour.getByText('Cabin illustration', { exact: true })).toHaveCount(0);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id} overflows at ${width}px`);
        if (screenshots) await tour.screenshot({ path: join(screenshots, `${id}-${width}.jpg`), quality: 82 });
        console.log(`${id}: gallery and plan passed at ${width}px`);
      }
      await page.route('**/media/cabins/global-7500/galley.jpg', route => route.abort());
      await page.goto('/virtual-showroom/global-7500');
      const tour = page.locator('[data-cabin-tour]');
      await expect(tour.getByText('Open cabin view')).toHaveCount(1);
      // The thumbnail request failed. A fresh full-size request should still open the area.
      await page.unroute('**/media/cabins/global-7500/galley.jpg');
      await tour.getByRole('list', { name: 'Cabin areas' }).getByRole('button', { name: 'Forward galley', exact: true }).click();
      await tour.locator('img[data-tour-image="galley"]').evaluate(element => element.decode());
      console.log(`Global 7500: gallery opens after a thumbnail error at ${width}px`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
