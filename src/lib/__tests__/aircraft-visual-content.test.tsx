import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import AircraftDecisionSections from '@/components/AircraftDecisionSections';
import AircraftExteriorIllustration from '@/components/AircraftExteriorIllustration';
import CabinLayoutSchematic from '@/components/CabinLayoutSchematic';
import { resolveIllustrativeCabinMedia } from '../aircraft-media-resolver';
import { getExteriorProfile } from '../aircraft-illustration-profiles';
import {
  buildAcquisitionOptions,
  buildMissionSuitability,
  buildOwnershipConsiderations,
  classifyRoute,
  findComparisonPeers,
} from '../aircraft-mission-profile';
import { SHOWROOM_AIRCRAFT } from '../showroom-data';

const byId = (id: string) => SHOWROOM_AIRCRAFT.find((aircraft) => aircraft.id === id)!;

describe('required visual slots for every catalog aircraft', () => {
  it.each(SHOWROOM_AIRCRAFT.map((aircraft) => [aircraft.id, aircraft] as const))(
    '%s has labeled exterior, cabin layout and cabin imagery',
    (_id, aircraft) => {
      expect(getExteriorProfile(aircraft.id), 'exterior profile').not.toBeNull();

      const exterior = renderToStaticMarkup(<AircraftExteriorIllustration aircraft={aircraft} />);
      expect(exterior).toContain(`data-exterior-illustration="${aircraft.id}"`);
      expect(exterior).toContain('Not aircraft photography');
      expect(exterior).toContain('<svg');

      const layout = renderToStaticMarkup(<CabinLayoutSchematic aircraft={aircraft} />);
      expect(layout).toContain(`data-cabin-layout="${aircraft.id}"`);
      expect(layout).toContain('Not a manufacturer floor plan');

      const cabin = resolveIllustrativeCabinMedia(aircraft);
      expect(cabin, 'cabin illustration').not.toBeNull();
      expect(cabin?.label).toBe('ai-generated');
    },
  );

  it('renders decision sections with mission, ownership and acquisition content', () => {
    for (const aircraft of SHOWROOM_AIRCRAFT) {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <AircraftDecisionSections aircraft={aircraft} />
        </MemoryRouter>,
      );
      expect(html, aircraft.id).toContain('Mission Suitability');
      expect(html, aircraft.id).toContain('Ownership and Operating Cost Considerations');
      expect(html, aircraft.id).toContain('Acquisition and Comparison Options');
    }
  });

  it('draws distinct configurations rather than one repeated silhouette', () => {
    const layouts = new Set(SHOWROOM_AIRCRAFT.map((aircraft) => {
      const profile = getExteriorProfile(aircraft.id)!;
      return `${profile.power}|${profile.tail}`;
    }));
    expect(layouts.size).toBeGreaterThanOrEqual(5);
    expect(getExteriorProfile('falcon-8x')?.power).toBe('trijet-rear');
    expect(getExteriorProfile('vision-jet-sf50')?.tail).toBe('V-tail');
    expect(getExteriorProfile('king-air-360')?.power).toBe('twin-turboprop');
  });
});

describe('mission suitability', () => {
  it('classifies routes against the 10% planning margin', () => {
    expect(classifyRoute(1000, 2000)).toBe('comfortable');
    expect(classifyRoute(1700, 2000)).toBe('marginal');
    expect(classifyRoute(1900, 2000)).toBe('beyond');
  });

  it('separates long-range and turboprop capability', () => {
    const g700 = buildMissionSuitability(byId('g700'));
    const pc12 = buildMissionSuitability(byId('pc-12-ngx'));
    expect(g700.routes).toHaveLength(8);
    expect(g700.longestComfortable?.distanceNm).toBeGreaterThan(5000);
    expect(pc12.longestComfortable?.distanceNm).toBeLessThan(1500);
    expect(pc12.routes.some((route) => route.fit === 'beyond')).toBe(true);
    expect(pc12.bestFor.join(' ')).not.toMatch(/intercontinental/i);
  });

  it('does not invent runway performance when none is on file', () => {
    expect(buildMissionSuitability(byId('g700')).limits.join(' ')).toMatch(/takeoff field length is not on file/i);
    expect(buildMissionSuitability(byId('king-air-360')).bestFor.join(' ')).toMatch(/takeoff field length of 3,300 ft/);
  });
});

describe('ownership and acquisition options', () => {
  it('derives per-hour cost from fixed and variable cost and the break-even point', () => {
    const aircraft = byId('g700');
    const costs = aircraft.indicativeCosts;
    const result = buildOwnershipConsiderations(aircraft);
    const at200 = result.utilization.find((step) => step.hoursPerYear === 200)!;
    expect(at200.totalPerHourUsd).toBe(Math.round(costs.annualFixedCostUsd! / 200 + costs.variableCostPerHourUsd!));
    const breakEven = result.breakEvenHoursPerYear!;
    expect(costs.annualFixedCostUsd! / breakEven + costs.variableCostPerHourUsd!)
      .toBeCloseTo(costs.charterGrossRatePerHourUsd!, -2);
  });

  it('omits cost tables when indicative costs are absent', () => {
    const aircraft = { ...byId('g700'), indicativeCosts: { ...byId('g700').indicativeCosts, annualFixedCostUsd: null } };
    const result = buildOwnershipConsiderations(aircraft);
    expect(result.utilization).toEqual([]);
    expect(result.breakEvenHoursPerYear).toBeNull();
  });

  it('offers a comparison against real catalog peers and skips unavailable price options', () => {
    const peers = findComparisonPeers(byId('g700'));
    expect(peers).toHaveLength(2);
    expect(peers.every((peer) => peer.id !== 'g700')).toBe(true);

    const aircraft = byId('hawker-900xp');
    const options = buildAcquisitionOptions(aircraft);
    expect(options.map((option) => option.id)).toEqual(expect.arrayContaining(['charter-first', 'compare']));
    const compare = options.find((option) => option.id === 'compare')!;
    const ids = new URL(compare.href, 'https://example.test').searchParams.get('ids')!.split(',');
    expect(ids).toHaveLength(3);
    expect(ids.every((id) => SHOWROOM_AIRCRAFT.some((item) => item.id === id))).toBe(true);
    if (aircraft.indicativeCosts.newListPriceUsdM === null) {
      expect(options.some((option) => option.id === 'new')).toBe(false);
    }
  });
});
