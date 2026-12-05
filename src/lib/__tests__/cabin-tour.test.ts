import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { assetReport, classifyMedia, isCustomerFacing, aircraftPath, comparePath } from '../aircraft-assets';
import { hasFullTour, normaliseSelection, resolveTour, stepZone, zonesForConfig } from '../cabin-tour';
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

  it('keeps configurations consistent with their zones and does not invent capacity', () => {
    const def = resolveTour(byId('g650er'))!.definition;
    for (const c of def.configs) {
      expect(zonesForConfig(def, c.id)).toHaveLength(c.zones.length);
      if (!c.sourced) expect(c.passengers).toBeUndefined();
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
