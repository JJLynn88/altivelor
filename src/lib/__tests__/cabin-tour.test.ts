import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { assetReport, classifyMedia, isCustomerFacing, aircraftPath, comparePath } from '../aircraft-assets';
import { adjacentZone, hasFullTour, normaliseSelection, planFor, resolveTour, stepZone, zonesForConfig } from '../cabin-tour';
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

  it('keeps registered scenes inside their model directory and excludes the disputed dining view', () => {
    for (const aircraft of SHOWROOM_AIRCRAFT.filter(a => hasFullTour(a.id))) {
      for (const zone of resolveTour(aircraft)!.definition.zones) {
        if (!zone.technicalOnly) expect(zone.image).toBe(`/media/cabins/${aircraft.id}/${zone.id}.jpg`);
      }
    }
    expect(resolveTour(byId('g650er'))!.definition.zones.map(zone => zone.id)).not.toContain('dining');
  });

  it('keeps the Piper main cabin to four opposing passenger seats', () => {
    const aircraft = byId('piper-m600');
    const config = resolveTour(aircraft)!.definition.configs[0]!;
    expect(config.segments).toEqual([{ kind: 'club', len: 1, zone: 'cabin', count: 2 }]);
    expect(planFor(aircraft, config).seats).toBe(4);
  });

  it('draws eight seats in two clubs for the 360ER executive configuration', () => {
    const aircraft = byId('king-air-360er');
    const config = resolveTour(aircraft)!.definition.configs[0]!;
    expect(config.segments.map(segment => segment.kind)).toEqual(['galley', 'club', 'club', 'lav']);
    expect(planFor(aircraft, config).seats).toBe(8);
  });

  it('shows the King Air 360 aft lavatory beyond two four-seat clubs', () => {
    const aircraft = byId('king-air-360');
    const definition = resolveTour(aircraft)!.definition;
    const config = definition.configs[0]!;
    expect(config.segments.map(segment => segment.kind)).toEqual(['refreshment', 'club', 'club', 'lav']);
    expect(config.segments.at(-1)?.zone).toBe('aft-cabin');
    expect(zonesForConfig(definition, config.id).map(zone => zone.id)).toEqual(['flight-deck', 'club-cabin', 'aft-cabin']);
    const plan = planFor(aircraft, config);
    expect(plan.regions[1]).toMatchObject({ kind: 'refreshment', label: 'Forward refreshment center' });
    expect(plan.elements.find(element => element.label === 'Refreshment cabinet')?.y).toBeGreaterThan(0);
    expect(plan.elements.find(element => element.label === 'Foldout table')?.y).toBeGreaterThan(0);
    expect(plan.seats).toBe(8);
  });

  it('places the Hawker club and divan seats behind the flight deck with the aisle clear', () => {
    const aircraft = byId('hawker-900xp');
    const plan = planFor(aircraft, resolveTour(aircraft)!.definition.configs[0]!);
    expect(plan.regions[0]).toMatchObject({ kind: 'cockpit', x1: 0 });
    expect(plan.seats).toBe(8);
    const chairs = plan.elements.filter(e => e.type === 'seat');
    expect(chairs.map(e => e.facing)).toEqual(['aft', 'aft', 'forward', 'forward', 'forward']);
    expect(chairs.every(e => e.x >= 0 && (e.y > 0 || e.y + e.h < 0))).toBe(true);
  });

  it('keeps the HondaJet executive club clear of the aisle and flight deck', () => {
    const aircraft = byId('hondajet-elite-ii');
    const plan = planFor(aircraft, resolveTour(aircraft)!.definition.configs[0]!);
    const seats = plan.elements.filter(e => e.type === 'seat');
    expect(seats.map(e => e.facing)).toEqual(['aft', 'aft', 'forward', 'forward']);
    expect(seats.every(e => e.x > 0 && (e.y > 0 || e.y + e.h < 0))).toBe(true);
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
      const seats = planFor(a, first).seats;
      if (first.partialSeating) {
        expect(seats, a.id).toBeGreaterThan(0);
        expect(seats, a.id).toBeLessThan(a.typicalSeats);
      } else {
        expect(seats, a.id).toBe(a.typicalSeats);
      }
    }
  });

  it('clamps invalid deep links and cycles zones', () => {
    const def = resolveTour(byId('g650er'))!.definition;
    const sel = normaliseSelection(def, 'bogus', 'nope');
    expect(sel.config.id).toBe('standard');
    expect(sel.zone.id).toBe(sel.zones[0]!.id);
    expect(stepZone(sel.zones, sel.zones[0]!.id, -1).id).toBe(sel.zones.at(-1)!.id);
  });

  it('follows the G800 floor plan and stops at both ends', () => {
    const tour = resolveTour(byId('g800'))!.definition;
    const { config, zones } = normaliseSelection(tour);
    expect(zones.map((zone) => zone.id)).toEqual(['galley', 'club-lounge', 'dining', 'aft-lounge']);
    const { elements } = planFor(byId('g800'), config);
    const table = elements.find(element => element.label === 'Side conference table')!;
    expect(table.y + table.h).toBeLessThan(0);
    expect(elements.find(element => element.label === 'Conference credenza')?.y).toBeGreaterThan(0);
    expect(adjacentZone(zones, 0, -1, tour.guided)).toBeUndefined();
    expect(adjacentZone(zones, 1, 1, tour.guided)?.id).toBe('dining');
    expect(adjacentZone(zones, 3, 1, tour.guided)).toBeUndefined();
  });

  it('guides the G700 to the aft room in the selected configuration', () => {
    const tour = resolveTour(byId('g700'))!.definition;
    expect(tour.zones.find((zone) => zone.id === 'dining')?.technicalOnly).toBe(true);
    for (const [configuration, destination] of [['four-living', 'aft-lounge'], ['master', 'master-suite']]) {
      const { config, zones } = normaliseSelection(tour, configuration);
      expect(config.segments.find(segment => segment.zone === 'forward-lounge')?.count).toBe(2);
      expect(adjacentZone(zones, 0, -1, tour.guided)).toBeUndefined();
      expect(adjacentZone(zones, 1, 1, tour.guided)?.id).toBe(destination);
      expect(adjacentZone(zones, 2, 1, tour.guided)).toBeUndefined();
    }
  });

  it('shows the CJ4 reference layout with six individual seats and a two-place forward divan', () => {
    const aircraft = byId('citation-cj4-gen2');
    const config = resolveTour(aircraft)!.definition.configs.find(({ id }) => id === 'forward-divan')!;
    const plan = planFor(aircraft, config);
    expect(plan.seats).toBe(8);
    expect(plan.elements.find((entry) => entry.type === 'divan')?.label).toBe('2');
    expect(plan.elements.find((entry) => entry.label === 'Refreshment cabinet')?.y).toBeGreaterThan(0);
    expect(plan.elements.filter((entry) => entry.type === 'seat').slice(-2).map((entry) => entry.facing)).toEqual(['forward', 'forward']);
  });

  it('keeps the CJ4 graphite seat detail on the same cabin layout', () => {
    const aircraft = byId('citation-cj4-gen2');
    const { definition } = resolveTour(aircraft)!;
    const { config, zone, zones } = normaliseSelection(definition);
    expect(zone.id).toBe('club');
    expect(zones.map(({ id }) => id)).toEqual(['club', 'seat-detail']);
    const plan = planFor(aircraft, config);
    expect(plan.seats).toBe(7);
    expect(plan.regions.find(region => region.zone === 'club')?.alternateZones).toEqual(['seat-detail']);
    expect(normaliseSelection(definition, 'forward-divan').zone.technicalOnly).toBe(true);
  });

  it('links the XLS Gen2 floor-plan zones to its three cabin views', () => {
    const aircraft = byId('citation-xls-gen2');
    const tour = resolveTour(aircraft)!.definition;
    const { config, zones } = normaliseSelection(tour);
    expect(zones.map((zone) => zone.id)).toEqual(['entry', 'club', 'lavatory']);
    expect(planFor(aircraft, config).seats).toBe(8);
  });

  it('maps both PC-12 club views to one seating area and preserves the clear center aisle', () => {
    const aircraft = byId('pc-12-ngx');
    const tour = resolveTour(aircraft)!.definition;
    const { config, zones, zone } = normaliseSelection(tour);
    expect(zone.id).toBe('club');
    expect(zones.map(item => item.id)).toEqual(['flight-deck', 'entry', 'club', 'tables', 'aft']);
    expect(zones.find(item => item.id === 'entry')?.forwardMarker).toBeUndefined();
    const plan = planFor(aircraft, config);
    expect(plan.seats).toBe(6);
    expect(plan.windowPositions).toHaveLength(4);
    expect(plan.regions.find(region => region.zone === 'club')?.alternateZones).toEqual(['tables']);
    const tables = plan.elements.filter(item => item.type === 'table');
    expect(tables).toHaveLength(2);
    expect(tables.every(item => item.y >= 0 || item.y + item.h < 0)).toBe(true);
    expect(plan.elements.filter(item => item.type === 'seat').slice(-2).map(item => item.facing)).toEqual(['forward', 'forward']);
  });

  it('maps the Global 7500 side conference, entertainment and private berth in order', () => {
    const aircraft = byId('global-7500');
    const { definition } = resolveTour(aircraft)!;
    const { config, zone, zones } = normaliseSelection(definition);
    expect(zone.id).toBe('club-lounge');
    expect(zones.map(item => item.id)).toEqual(['flight-deck', 'galley', 'club-lounge', 'dining', 'entertainment', 'master-suite', 'lavatory']);
    const plan = planFor(aircraft, config);
    const table = plan.elements.find(item => item.label === 'Side conference table')!;
    expect(table.y + table.h).toBeLessThan(0);
    expect(plan.elements.find(item => item.label === 'Media console')?.y).toBeGreaterThan(0);
    expect(plan.seats).toBe(12);
    expect(plan.berths).toBe(1);
    expect(zonesForConfig(definition, 'four-living').some(item => item.id === 'master-suite')).toBe(false);
  });

  it('links the Vision Jet baggage view without placing it in the passenger cabin', () => {
    const aircraft = byId('vision-jet-sf50');
    const { definition } = resolveTour(aircraft)!;
    const { config, zone, zones } = normaliseSelection(definition);
    expect(zone.id).toBe('club');
    expect(zones.map(item => item.id)).toEqual(['flight-deck', 'club', 'tables', 'baggage']);
    const plan = planFor(aircraft, config);
    expect(config.partialSeating).toBe(true);
    expect(plan.seats).toBe(2);
    expect(plan.regions.some(region => region.zone === 'baggage')).toBe(false);
    expect(plan.regions.find(region => region.zone === 'club')?.alternateZones).toEqual(['tables']);
  });

  it('keeps alternate TBM 980 plans distinct from the club cabin image', () => {
    const aircraft = byId('tbm-980');
    const { definition } = resolveTour(aircraft)!;
    expect(definition.configs.map(config => planFor(aircraft, config).seats)).toEqual([4, 4, 3, 2, 2]);
    expect(normaliseSelection(definition).zone.image).toBe('/media/cabins/tbm-980/club.jpg');
    for (const config of definition.configs.slice(1)) {
      const { zone } = normaliseSelection(definition, config.id, 'club');
      expect(zone.technicalOnly).toBe(true);
    }
  });

  it('opens the TBM 960 cabin and links the aft detail to the same four-seat club', () => {
    const aircraft = byId('tbm-960');
    const { definition } = resolveTour(aircraft)!;
    const { config, zone, zones } = normaliseSelection(definition);
    expect(zone.image).toBe('/media/cabins/tbm-960/club.jpg');
    expect(zones.map(({ id }) => id)).toEqual(['flight-deck', 'club', 'aft-seats']);
    const plan = planFor(aircraft, config);
    expect(plan.seats).toBe(4);
    expect(plan.regions.find(region => region.zone === 'club')?.alternateZones).toEqual(['aft-seats']);
  });

  it('shows the Phenom 300E reference with a forward single, four-place club and aft pair', () => {
    const aircraft = byId('phenom-300e');
    const { definition } = resolveTour(aircraft)!;
    const plan = planFor(aircraft, definition.configs[0]!);
    expect(definition.zones[0]?.image).toBe('/media/cabins/phenom-300e/club.jpg');
    expect(plan.seats).toBe(7);
    expect(plan.elements.filter(item => item.type === 'table')).toHaveLength(1);
    expect(plan.regions.at(-1)?.kind).toBe('lav');
  });

  it('shows the King Air 260 reference with three pairs and one aft side-facing seat', () => {
    const aircraft = byId('king-air-260');
    const { definition } = resolveTour(aircraft)!;
    const plan = planFor(aircraft, definition.configs[0]!);
    expect(definition.zones[0]?.image).toBe('/media/cabins/king-air-260/club.jpg');
    expect(plan.seats).toBe(7);
    expect(plan.elements.filter(item => item.type === 'seat' && item.facing)).toHaveLength(6);
    expect(plan.elements.filter(item => item.label === 'Side-facing seat')).toHaveLength(1);
    expect(plan.regions.at(-1)?.kind).toBe('baggage');
  });

  it('requires publication approval before displaying registered concept scenes', () => {
    vi.stubEnv('VITE_REQUIRE_PUBLICATION_APPROVAL', 'true');
    try {
      expect(resolveTour(byId('citation-xls-gen2'))).toBeNull();
      expect(resolveTour(byId('g700'))).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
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

  it('reports a non-legacy exterior and cabin asset for all aircraft', () => {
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
