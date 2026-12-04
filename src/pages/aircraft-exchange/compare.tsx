import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useLoaderData } from 'react-router';
import { ArrowLeft, CheckCircle, X } from 'lucide-react';
import { type Aircraft, formatPrice, formatInches, formatHours } from '@/lib/aircraft-types';
import { aircraft_compare } from 'virtual:content';

export async function loader({ request }: { request: Request }) {
  const url = new URL(request.url);
  const ids = url.searchParams.get('ids') || '';
  if (!ids) return { aircraft: [] };
  const res = await fetch(`/api/aircraft/compare?ids=${ids}`);
  if (!res.ok) return { aircraft: [] };
  return { aircraft: await res.json() as Aircraft[] };
}

interface CompareRow {
  label: string;
  getValue: (a: Aircraft) => string;
  highlight?: boolean;
}

const COMPARE_ROWS: CompareRow[] = [
  { label: 'Manufacturer', getValue: a => a.manufacturer },
  { label: 'Model', getValue: a => a.model },
  { label: 'Year', getValue: a => String(a.year) },
  { label: 'Cabin Class', getValue: a => a.cabinClass || '—' },
  { label: 'Asking Price', getValue: a => formatPrice(a), highlight: true },
  { label: 'Max Range', getValue: a => a.maxRangeNm ? `${a.maxRangeNm.toLocaleString()} nm` : '—' },
  { label: 'Max Cruise Speed', getValue: a => a.maxCruiseSpeedKtas ? `${a.maxCruiseSpeedKtas} KTAS` : '—' },
  { label: 'Max Altitude', getValue: a => a.maxAltitudeFt ? `${a.maxAltitudeFt.toLocaleString()} ft` : '—' },
  { label: 'Passengers', getValue: a => a.passengerCapacity ? String(a.passengerCapacity) : '—' },
  { label: 'Sleeping', getValue: a => a.sleepingCapacity ? String(a.sleepingCapacity) : '—' },
  { label: 'Cabin Height', getValue: a => formatInches(a.cabinHeightIn, 'height') },
  { label: 'Cabin Width', getValue: a => formatInches(a.cabinWidthIn, 'width') },
  { label: 'Cabin Length', getValue: a => formatInches(a.cabinLengthIn, 'length') },
  { label: 'Airframe Hours', getValue: a => formatHours(a.totalAirframeHours) },
  { label: 'Total Landings', getValue: a => a.totalLandings ? a.totalLandings.toLocaleString() : '—' },
  { label: 'Engine Make / Model', getValue: a => [a.engineMake, a.engineModel].filter(Boolean).join(' ') || '—' },
  { label: 'Engine Program', getValue: a => a.engineMaintenanceProgram || '—' },
  { label: 'APU', getValue: a => [a.apuMake, a.apuModel].filter(Boolean).join(' ') || '—' },
  { label: 'Location', getValue: a => [a.locationCity, a.locationCountry].filter(Boolean).join(', ') || '—' },
  { label: 'Damage History', getValue: a => a.damageHistory ? 'Reported' : 'None' },
  { label: 'Altivelor Verified', getValue: a => a.altivelorVerified ? '✓ Verified' : 'Not verified' },
  { label: 'Annual Fixed Costs', getValue: a => a.estimatedAnnualFixedCost ? `$${parseFloat(a.estimatedAnnualFixedCost).toLocaleString()}` : '—' },
  { label: 'Dry Hourly Cost', getValue: a => a.estimatedDryHourlyCost ? `$${parseFloat(a.estimatedDryHourlyCost).toLocaleString()}/hr` : '—' },
  { label: 'Wet Hourly Cost', getValue: a => a.estimatedWetHourlyCost ? `$${parseFloat(a.estimatedWetHourlyCost).toLocaleString()}/hr` : '—' },
  { label: 'Charter Revenue Offset', getValue: a => a.estimatedAnnualCharterRevenue ? `($${parseFloat(a.estimatedAnnualCharterRevenue).toLocaleString()})` : '—' },
  { label: 'Est. Net Annual Cost', getValue: a => a.estimatedNetAnnualCost ? `$${parseFloat(a.estimatedNetAnnualCost).toLocaleString()}` : '—', highlight: true },
];

const DEMO_IMAGES = [
  '/airo-assets/images/pages/home/aircraft-1',
  '/airo-assets/images/pages/home/aircraft-2',
  '/airo-assets/images/pages/home/aircraft-3',
];

export default function AircraftComparePage() {
  const { aircraft } = useLoaderData() as { aircraft: Aircraft[] };

  return (
    <>
      <Helmet>
        <title>Compare Aircraft — Altivelor Aircraft Exchange</title>
        <meta name="description" content="Compare up to four private aircraft side by side on Altivelor — specifications, cabin dimensions, ownership economics, and more." />
        <meta property="og:title" content="Compare Aircraft — Altivelor" />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        <section className="bg-[hsl(var(--navy))] pt-24 pb-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <Link
              to="/aircraft-exchange"
              className="inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--gold))] transition-colors mb-6"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              <ArrowLeft className="w-3 h-3" />
              {aircraft_compare.breadcrumb}
            </Link>
            <h1 className="text-4xl font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
              {aircraft_compare.heading}
            </h1>
            <div className="h-px w-24 bg-[hsl(var(--gold))] mb-4" />
            <p className="text-sm font-light text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
              Comparing {aircraft.length} aircraft — {aircraft_compare.subheading}
            </p>
          </div>
        </section>

        {aircraft.length === 0 ? (
          <section className="bg-[hsl(var(--ivory))] py-20">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12 text-center">
              <p className="text-lg font-normal text-[hsl(var(--navy)/0.5)] mb-4" style={{ fontFamily: 'var(--font-heading)' }}>
                {aircraft_compare.noSelectionText}
              </p>
              <Link
                to="/aircraft-exchange"
                className="text-xs tracking-[0.15em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-0.5"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {aircraft_compare.browseLabel} →
              </Link>
            </div>
          </section>
        ) : (
          <section className="bg-[hsl(var(--ivory))] py-10 overflow-x-auto">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
              <table className="w-full border-collapse" style={{ minWidth: `${200 + aircraft.length * 220}px` }}>
                <thead>
                  <tr>
                    <th className="w-48 text-left py-3 pr-4 align-bottom">
                      <span className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {aircraft_compare.specificationLabel}
                      </span>
                    </th>
                    {aircraft.map((a, i) => (
                      <th key={a.id} className="text-left py-3 px-4 align-bottom border-l border-[hsl(var(--gold)/0.3)]">
                        <div className="relative overflow-hidden aspect-video mb-3 w-full max-w-[200px]" style={{ borderRadius: '2px' }}>
                          <img
                            src={DEMO_IMAGES[i % DEMO_IMAGES.length]}
                            alt={`${a.manufacturer} ${a.model}`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            width={200}
                            height={112}
                          />
                        </div>
                        <div className="flex items-center gap-1.5 mb-1">
                          {a.altivelorVerified && <CheckCircle className="w-3 h-3 text-[hsl(var(--gold))]" />}
                          <span className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                            {a.cabinClass}
                          </span>
                        </div>
                        <p className="text-base font-normal text-[hsl(var(--navy))] leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                          {a.manufacturer} {a.model}
                        </p>
                        <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                          {a.year}
                        </p>
                        <Link
                          to={`/aircraft-exchange/${a.id}`}
                          className="inline-flex items-center gap-1 text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-0.5 hover:border-[hsl(var(--gold))] transition-colors"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          {aircraft_compare.viewListingLabel}
                        </Link>
                      </th>
                    ))}
                    {/* Empty columns if fewer than 4 */}
                    {Array.from({ length: Math.max(0, 4 - aircraft.length) }).map((_, i) => (
                      <th key={'empty-' + i} className="text-left py-3 px-4 align-bottom border-l border-[hsl(var(--gold)/0.2)]">
                        <div className="aspect-video w-full max-w-[200px] bg-[hsl(var(--muted))] flex items-center justify-center mb-3" style={{ borderRadius: '2px' }}>
                          <Link
                            to="/aircraft-exchange"
                            className="flex flex-col items-center gap-1 text-[hsl(var(--navy)/0.3)] hover:text-[hsl(var(--navy)/0.5)] transition-colors"
                          >
                            <X className="w-5 h-5" />
                            <span className="text-[9px] tracking-[0.1em] uppercase" style={{ fontFamily: 'var(--font-sans)' }}>{aircraft_compare.addAircraftLabel}</span>
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE_ROWS.map((row, ri) => (
                    <tr key={row.label} className={ri % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'}>
                      <td className="py-3 pr-4 text-xs text-[hsl(var(--navy)/0.5)] font-medium" style={{ fontFamily: 'var(--font-sans)' }}>
                        {row.label}
                      </td>
                      {aircraft.map(a => (
                        <td
                          key={a.id}
                          className={[
                            'py-3 px-4 text-xs border-l border-[hsl(var(--gold)/0.2)]',
                            row.highlight ? 'font-semibold text-[hsl(var(--navy))]' : 'text-[hsl(var(--navy)/0.8)]',
                          ].join(' ')}
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          {row.getValue(a)}
                        </td>
                      ))}
                      {Array.from({ length: Math.max(0, 4 - aircraft.length) }).map((_, i) => (
                        <td key={'empty-' + i} className="py-3 px-4 border-l border-[hsl(var(--gold)/0.1)]" />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              <p className="mt-6 text-[10px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                {aircraft_compare.disclaimer}
              </p>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
