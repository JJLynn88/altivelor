import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoApiResponse } from '../demo-api';
import { DEMO_LISTINGS, getDemoListing, queryDemoListings } from '../demo-listings';
import { listDemoMedia, resolveDemoExterior } from '../demo-media';
import { resolveAircraftMediaUrl, resolveLicensedPhoto } from '../aircraft-media-resolver';
import { SHOWROOM_AIRCRAFT } from '../showroom-data';

const OPEN_LICENSE = /^(CC BY(-SA)? [0-9.]+( [a-z]+)?|CC0.*|Public domain)$/i;
const byId = (id: string) => SHOWROOM_AIRCRAFT.find((aircraft) => aircraft.id === id)!;

afterEach(() => vi.unstubAllEnvs());

describe('academic demonstration media', () => {
  it('records creator, licence and source for every photograph, and the file exists', () => {
    const media = listDemoMedia();
    expect(media.length).toBeGreaterThanOrEqual(24);
    for (const { aircraftId, entry } of media) {
      expect(SHOWROOM_AIRCRAFT.some((aircraft) => aircraft.id === aircraftId), aircraftId).toBe(true);
      expect(entry.license, aircraftId).toMatch(OPEN_LICENSE);
      expect(entry.creator, aircraftId).not.toBe('');
      expect(entry.sourceUrl, aircraftId).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      expect(existsSync(`public${entry.file}`), entry.file).toBe(true);
    }
  });

  it('is invisible unless demonstration mode is enabled', () => {
    const g700 = byId('g700');
    expect(resolveDemoExterior('g700')).toBeNull();
    expect(resolveAircraftMediaUrl(g700, 'Exterior')).toBe('/media/renders/g700.jpg');
    
    vi.stubEnv('VITE_ACADEMIC_DEMO', 'true');
    expect(resolveLicensedPhoto(g700)?.url).toBe('/demo-media/exterior/g700.jpg');
    expect(resolveAircraftMediaUrl(g700, 'Exterior')).toBe('/media/renders/g700.jpg');
    expect(resolveAircraftMediaUrl(g700, 'Cabin')).toBeNull();
  });

  it('shows the pre-production Falcon 10X as a labelled original rendering, not a photograph', () => {
    vi.stubEnv('VITE_ACADEMIC_DEMO', 'true');
    expect(resolveDemoExterior('falcon-10x')).toBeNull();
    expect(resolveAircraftMediaUrl(byId('falcon-10x'), 'Exterior')).toBe('/media/renders/falcon-10x.jpg');
  });
});

describe('synthetic demonstration listings', () => {
  it('cover the whole catalog and never claim verification, serials or registrations', () => {
    expect(DEMO_LISTINGS).toHaveLength(SHOWROOM_AIRCRAFT.length);
    for (const listing of DEMO_LISTINGS) {
      expect(listing.syntheticDemo).toBe(true);
      expect(listing.altivelorVerified).toBe(false);
      expect(SHOWROOM_AIRCRAFT.some((aircraft) => aircraft.id === listing.showroomId)).toBe(true);
      expect(JSON.stringify(listing)).not.toMatch(/serial|registration/i);
    }
    expect(new Set(DEMO_LISTINGS.map((listing) => listing.id)).size).toBe(DEMO_LISTINGS.length);
  });

  it('supports the exchange search, filter and pagination contract', () => {
    expect(queryDemoListings({ search: 'g700' }).data.map((listing) => listing.model)).toEqual(['G700']);
    expect(queryDemoListings({ cabin_class: 'Turboprop' }).data.every((listing) => listing.cabinClass === 'Turboprop')).toBe(true);
    expect(queryDemoListings({ altivelor_verified: 'true' }).pagination.total).toBe(0);
    const page2 = queryDemoListings({ page: '2', limit: '10' });
    expect(page2.data).toHaveLength(10);
    expect(page2.pagination).toMatchObject({ total: DEMO_LISTINGS.length, page: 2, pages: Math.ceil(DEMO_LISTINGS.length / 10) });
    expect(getDemoListing(DEMO_LISTINGS[3]!.id)).toBe(DEMO_LISTINGS[3]);
    expect(getDemoListing(1)).toBeNull();
  });
});

describe('demonstration API layer', () => {
  it('acknowledges writes locally and never forwards them', async () => {
    const response = await demoApiResponse(new Request('http://localhost/api/exchange/sellers', {
      method: 'POST', body: JSON.stringify({ email: 'person@example.invalid' }),
    }));
    expect(response).not.toBeNull();
    expect(await response!.json()).toMatchObject({ ok: true, demo: true });
    expect(response!.headers.get('X-Altivelor-Demo')).toBe('synthetic');
  });

  it('leaves authentication and non-API requests alone', async () => {
    expect(await demoApiResponse(new Request('http://localhost/api/auth/sign-in', { method: 'POST', body: '{}' }))).toBeNull();
    expect(await demoApiResponse(new Request('http://localhost/virtual-showroom'))).toBeNull();
  });

  it('computes a labelled value estimate from indicative catalog ranges', async () => {
    const response = await demoApiResponse(new Request('http://localhost/api/market-intelligence/value-estimate', {
      method: 'POST', body: JSON.stringify({ manufacturer: 'Gulfstream', model: 'G700', yearOfManufacture: 2023, damageHistory: true }),
    }));
    const body = await response!.json() as { hasEstimate: boolean; estimate: { low: number; mid: number; high: number; adjustmentFactors: string[] }; methodology: { dataSource: string } };
    expect(body.hasEstimate).toBe(true);
    expect(body.estimate.low).toBeLessThan(body.estimate.mid);
    expect(body.estimate.mid).toBeLessThan(body.estimate.high);
    expect(body.estimate.adjustmentFactors.join(' ')).toMatch(/damage/i);
    expect(body.methodology.dataSource).toMatch(/synthetic/i);
  });
});
