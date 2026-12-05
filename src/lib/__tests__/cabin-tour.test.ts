import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { assetReport, classifyMedia, isCustomerFacing, aircraftPath, comparePath } from '../aircraft-assets';
import { hasFullTour, normaliseSelection, planFor, resolveTour, stepZone, zonesForConfig } from '../cabin-tour';
import { SHOWROOM_AIRCRAFT } from '../showroom-data';

const byId = (id: string) => SHOWROOM_AIRCRAFT.find((a) => a.id === id)!;

describe('cabin tour resolver', () => {
  it('gives every aircraft a tour, using only its own imagery', () => {
    for (const a of SHOWROOM_AIRCRAFT) {
      const tour = resolveTour(a);
      expect(tour, a.id).not.toBeNull();
      expect(tour!.definition.aircraftId).toBe(a.id);
    }
  });

  it('ships every registered scene image and never claims a 360 panorama', () => {
    for (const a of SHOWROOM_AIRCRAFT.filter((x) => hasFullTour(x.id))) {
      const def = resolveTour(a)!.definition;
      expect(def.panoramaUrl).toBeUndefined();
      for (const zone of def.zones) expect(existsSync(resolve(__dirname, '../../../public', zone.image.slice(1))), zone.image).toBe(true);
    }
  });

  it('draws every layout from the audited dimensions and counts seats from the drawing', () => {
    for (const a of SHOWROOM_AIRCRAFT.filter((x) => hasFullTour(x.id))) {
      const def = resolveTour(a)!.definition;
      for (const c of def.configs) {
        const plan = planFor(a, c);
        expect(plan.length).toBe(a.cabinLengthIn);
        expect(plan.width).toBe(a.cabinWidthIn);
        expect(plan.elements.filter((e) => e.type === 'seat').length + plan.elements.filter((e) => e.type === 'divan').reduce((n, e) => n + Number(e.label ?? 0), 0)).toBe(plan.seats);
        const zones = zonesForConfig(def, c.id).map((z) => z.id);
        for (const r of plan.regions) if (r.zone) expect(zones).toContain(r.zone);
      }
    }
  });

  it('keeps each default layout consistent with the published typical seating', () => {
    for (const a of SHOWROOM_AIRCRAFT.filter((x) => hasFullTour(x.id))) {
      const first = resolveTour(a)!.definition.configs[0]!;
      expect(planFor(a, first).seats, a.id).toBe(a.typicalSeats);
    }
  });

  it('clamps invalid deep links and cycles zones', () => {
    const def = resolveTour(byId('g650er'))!.definition;
    const sel = normaliseSelection(def, 'bogus', 'nope');
    expect(sel.config.id).toBe('standard');
    expect(sel.zone.id).toBe(sel.zones[0]!.id);
    expect(stepZone(sel.zones, sel.zones[0]!.id, -1).id).toBe(sel.zones.at(-1)!.id);
  });
});

describe('asset classification and links', () => {
  it('classifies assets and gates customer-facing use', () => {
    expect(isCustomerFacing('legacy', false)).toBe(false);
    expect(isCustomerFacing('in-review', false)).toBe(false);
    expect(isCustomerFacing('approved', false)).toBe(true);
    expect(isCustomerFacing('approved', true)).toBe(false);
    expect(isCustomerFacing('publish-ready', true)).toBe(true);
    expect(classifyMedia({ url: '/x', label: 'generic-stock', provenanceNote: '' })).toBe('legacy');
  });

  it('reports a non-legacy exterior and cabin asset for all 25 aircraft', () => {
    for (const row of assetReport(SHOWROOM_AIRCRAFT)) {
      expect(row.exterior, row.id).not.toBe('missing');
      expect(row.exterior, row.id).not.toBe('legacy');
      expect(row.cabin, row.id).not.toBe('missing');
    }
  });

  it('builds aircraft links from one place', () => {
    expect(aircraftPath('g700')).toBe('/virtual-showroom/g700');
    expect(comparePath(['g700', 'falcon-10x'])).toBe('/virtual-showroom/compare?ids=g700,falcon-10x');
  });
});

describe('route migration to the shared resolver', () => {
  it('has no page or component reading the low-level media resolver or building aircraft URLs by hand', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.tsx') ? [p] : []; });
    const root = resolve(__dirname, '../..');
    for (const file of [...walk(join(root, 'pages')), ...walk(join(root, 'components'))]) {
      const text = readFileSync(file, 'utf8');
      expect(text, `${file} imports aircraft-media-resolver directly`).not.toMatch(/aircraft-media-resolver/);
      expect(text, `${file} hard-codes a showroom aircraft URL`).not.toMatch(/`\/virtual-showroom\/\$\{/);
    }
  });
});
