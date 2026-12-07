import { DEMO_LISTINGS, queryDemoListings } from './demo-listings';
import { isAcademicDemo } from './demo-mode';
import { SHOWROOM_AIRCRAFT } from './showroom-data';

/**
 * Local stand-in for the /api surface in academic demonstration mode.
 *
 * Public demo writes are acknowledged locally. Authentication and the explicitly enabled private
 * staging viewing inbox use their server endpoints. Installed only in demonstration mode.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'X-Altivelor-Demo': 'synthetic' } });

const DEMO_NOTE = 'Synthetic academic-demonstration figures — not market data, not an appraisal.';

function referenceRows() {
  return SHOWROOM_AIRCRAFT.filter((aircraft) => aircraft.indicativeCosts.preOwnedRangeUsdM).map((aircraft, index) => {
    const [low, high] = aircraft.indicativeCosts.preOwnedRangeUsdM!;
    return {
      id: index + 1,
      manufacturer: aircraft.manufacturer,
      model: aircraft.model,
      data_year: 2026,
      data_quarter: 4,
      asking_price_low: low * 1_000_000,
      asking_price_high: high * 1_000_000,
      asking_price_median: ((low + high) / 2) * 1_000_000,
      asking_price_sample_size: null,
      avg_days_on_market: 120 + ((index * 37) % 160),
      median_days_on_market: 100 + ((index * 29) % 140),
      total_fleet_size: null,
      units_for_sale: null,
      pct_fleet_for_sale: null,
      annual_deliveries: null,
      backlog_units: null,
      data_quality: 'indicative',
      disclosure_note: DEMO_NOTE,
    };
  });
}

function valueEstimate(body: Record<string, unknown>) {
  const manufacturer = String(body.manufacturer ?? '');
  const model = String(body.model ?? '');
  const year = Number(body.yearOfManufacture) || 2020;
  const match = SHOWROOM_AIRCRAFT.find((aircraft) =>
    aircraft.manufacturer.toLowerCase() === manufacturer.toLowerCase() && aircraft.model.toLowerCase().includes(model.toLowerCase().replace(/^citation /i, '')));
  const range = match?.indicativeCosts.preOwnedRangeUsdM;
  const methodology = {
    note: 'Demonstration estimate computed in the browser from indicative catalog ranges. It is not an appraisal.',
    dataSource: 'Synthetic academic-demonstration data',
    referenceDisclosure: DEMO_NOTE,
    certifiedAppraisalNote: 'A certified appraisal is required for any real transaction.',
  };
  if (!range) return { hasEstimate: false, manufacturer, model, yearOfManufacture: year, estimate: null, methodology };

  const factors: string[] = [];
  let mid = ((range[0] + range[1]) / 2) * 1_000_000;
  const ageAdjustment = 1 - 0.015 * (year - (match.indicativeCosts.preOwnedYear ?? 2021)) * -1;
  mid *= Math.min(1.25, Math.max(0.6, ageAdjustment));
  factors.push(`Year of manufacture ${year} relative to the ${match.indicativeCosts.preOwnedYear ?? 'reference'} reference year`);
  if (body.damageHistory) { mid *= 0.85; factors.push('Reported damage history: −15%'); }
  if (body.engineProgramEnrolled) { mid *= 1.03; factors.push('Engine program enrolled: +3%'); }
  if (body.airframeProgramEnrolled) { mid *= 1.02; factors.push('Airframe program enrolled: +2%'); }
  return {
    hasEstimate: true,
    manufacturer,
    model,
    yearOfManufacture: year,
    estimate: {
      low: Math.round(mid * 0.92), mid: Math.round(mid), high: Math.round(mid * 1.08), currency: 'USD',
      basis: `${match.fullName} indicative pre-owned range, adjusted for the inputs provided`,
      adjustmentFactors: factors,
    },
    methodology,
  };
}

const MANDATES = [
  { aircraftCategory: 'Ultra Long Range', preferredManufacturers: 'Gulfstream, Bombardier', preferredModels: 'G700, Global 7500', minYear: 2022, maxAirframeHours: 1500, minRangeNm: 6500, minPassengers: 12, budgetRange: '$55M–$80M', purchaseTimeline: 'Within 6 months', preferredDeliveryLocation: 'Europe' },
  { aircraftCategory: 'Super Midsize Jet', preferredManufacturers: 'Cessna, Bombardier', preferredModels: 'Citation Latitude, Challenger 3500', minYear: 2019, maxAirframeHours: 2500, minRangeNm: 2800, minPassengers: 8, budgetRange: '$12M–$20M', purchaseTimeline: 'Within 12 months', preferredDeliveryLocation: 'North America' },
  { aircraftCategory: 'Turboprop', preferredManufacturers: 'Beechcraft, Pilatus', preferredModels: 'King Air 360, PC-12 NGX', minYear: 2018, maxAirframeHours: 2000, minRangeNm: 1500, minPassengers: 7, budgetRange: '$5M–$9M', purchaseTimeline: 'Flexible', preferredDeliveryLocation: 'Asia Pacific' },
  { aircraftCategory: 'Large Cabin Jet', preferredManufacturers: 'Gulfstream, Dassault', preferredModels: 'G500, Falcon 8X', minYear: 2020, maxAirframeHours: 1800, minRangeNm: 5000, minPassengers: 10, budgetRange: '$30M–$50M', purchaseTimeline: 'Within 9 months', preferredDeliveryLocation: 'Middle East' },
].map((mandate, index) => ({
  id: 9001 + index, mandateRef: `DEMO-M-${String(index + 1).padStart(3, '0')}`, maxYear: null, additionalRequirements: 'Synthetic demonstration mandate.',
  buyerIdentityProtected: true, status: 'active', createdAt: '2026-11-15T09:00:00.000Z', ...mandate,
}));

const ESCROW = {
  transaction: {
    txn_ref: 'DEMO-TXN-0001', status: 'in_progress', aircraft_description: 'Synthetic demonstration aircraft (no real airframe)',
    aircraft_year: 2021, aircraft_msn: 'DEMO-000', purchase_price_display: '$24,500,000 (illustrative)', initial_deposit_display: '$1,225,000 (illustrative)',
    remaining_balance_display: '$23,275,000 (illustrative)', commission_display: 'Illustrative only', escrow_fee_display: 'Illustrative only',
    closing_date: '2027-02-15', buyer_verification_status: 'Demonstration — not verified', seller_verification_status: 'Demonstration — not verified',
    purchase_agreement_status: 'Draft (sample)', title_lien_status: 'Sample search pending', inspection_status: 'Scheduled (sample)',
    closing_conditions_met: 2, closing_conditions_notes: 'Sample conditions for demonstration. No funds are held and no transaction exists.',
    settlement_instructions_status: 'Not issued', demo_mode: 1,
  },
  events: [
    { event_type: 'created', actor_role: 'system', description: 'Demonstration transaction created.', created_at: '2026-11-20T10:00:00.000Z' },
    { event_type: 'agreement_drafted', actor_role: 'legal_rep', description: 'Sample purchase agreement drafted.', created_at: '2026-11-24T14:30:00.000Z' },
    { event_type: 'inspection_scheduled', actor_role: 'buyer', description: 'Sample pre-purchase inspection scheduled.', created_at: '2026-11-30T09:15:00.000Z' },
  ],
};

let counter = 0;

export function demoApiResponse(request: Request): Response | null {
  const url = new URL(request.url, 'http://localhost');
  if (!url.pathname.startsWith('/api/') || url.pathname.startsWith('/api/auth/')) return null;
  const path = url.pathname;
  if (import.meta.env.VITE_PRIVATE_VIEWING_STAGE === 'true' && (
    path === '/api/private-viewings' ||
    /^\/api\/private-review\/listings(?:\/|$)/.test(path) ||
    /^\/api\/transaction-rooms(?:\/|$)/.test(path) ||
    (request.method === 'POST' && ['/api/exchange/sellers', '/api/exchange/listings', '/api/exchange/listings/submit', '/api/exchange/listings/photos'].includes(path))
  )) return null;

  if (request.method === 'GET') {
    if (path === '/api/aircraft') return json(queryDemoListings(Object.fromEntries(url.searchParams)));
    const listing = path.match(/^\/api\/aircraft\/(\d+)$/);
    if (listing) {
      const found = DEMO_LISTINGS.find((item) => item.id === Number(listing[1]));
      return found ? json(found) : json({ error: 'Not found' }, 404);
    }
    if (path === '/api/exchange/mandates') return json({ mandates: MANDATES, availability: 'available' });
    if (path === '/api/escrow/demo-transaction') return json(ESCROW);
    if (path === '/api/market-intelligence/reference-data') return json({ data: referenceRows(), disclaimer: DEMO_NOTE });
    if (path === '/api/market-intelligence/passport') return json({ error: 'No demonstration passport for that serial number.' }, 404);
    return null;
  }

  return request.clone().json().catch(() => ({})).then((body: Record<string, unknown>) => {
    if (path === '/api/market-intelligence/value-estimate') return json(valueEstimate(body));
    counter += 1;
    return json({
      ok: true, demo: true, id: 9000 + counter, sessionToken: 'demo-session-not-a-credential',
      mandateRef: `DEMO-M-${String(900 + counter)}`, message: 'Demonstration only. Nothing was stored or sent.',
    });
  }) as unknown as Response;
}

export function installDemoApi(): void {
  if (!isAcademicDemo() || typeof window === 'undefined') return;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const demo = await demoApiResponse(request);
    return demo ?? realFetch(input, init);
  };
}
