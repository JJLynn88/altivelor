import { Helmet } from '@dr.pogodin/react-helmet';
import { aircraftPath } from '@/lib/aircraft-assets';
import { Link, useSearchParams } from 'react-router';
import { ArrowLeft, Check, Minus, X } from 'lucide-react';
import {
  SHOWROOM_AIRCRAFT,
  type CabinFeatures,
  FEATURE_LABELS,
  formatDimension,
  inchesToFtIn,
} from '@/lib/showroom-data';
import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import AircraftCabinCutaway from '@/components/AircraftCabinCutaway';
import { useState } from 'react';
import { showroom_compare } from 'virtual:content';

const DEFAULT_HEIGHT_IN = 70;

const FEATURE_ICON = {
  standard: <Check className="w-4 h-4 text-[hsl(var(--success))]" />,
  available: <Minus className="w-4 h-4 text-[hsl(var(--gold))]" />,
  'not-available': <X className="w-4 h-4 opacity-20" />,
};

interface CompareRow {
  label: string;
  getValue: (a: (typeof SHOWROOM_AIRCRAFT)[0]) => string;
  highlight?: boolean;
}

const COMPARE_ROWS: CompareRow[] = [
  { label: 'Cabin Class', getValue: (a) => a.cabinClass },
  { label: 'Introduced', getValue: (a) => String(a.introduced) },
  { label: 'Cabin Height', getValue: (a) => formatDimension(a.cabinHeightIn), highlight: true },
  { label: 'Cabin Width', getValue: (a) => formatDimension(a.cabinWidthIn), highlight: true },
  { label: 'Cabin Length', getValue: (a) => formatDimension(a.cabinLengthIn) },
  { label: 'Aisle Height', getValue: (a) => a.aisleHeightIn != null ? formatDimension(a.aisleHeightIn) : 'N/A' },
  { label: 'Aisle Width', getValue: (a) => (a.aisleWidthIn === null ? 'Not published' : formatDimension(a.aisleWidthIn)) },
  { label: 'Typical Seats', getValue: (a) => String(a.typicalSeats) },
  { label: 'Max Seats', getValue: (a) => String(a.maxSeats) },
  { label: 'Sleeping Berths', getValue: (a) => a.sleepingBerths ? String(a.sleepingBerths) : 'None' },
  { label: 'Baggage', getValue: (a) => (a.baggageVolumeCuFt === null ? 'Not published' : `${a.baggageVolumeCuFt} cu ft`) },
  { label: 'In-Flight Baggage', getValue: (a) => a.baggageAccessInFlight ? 'Yes' : 'No' },
  { label: 'Max Range', getValue: (a) => `${a.maxRangeNm.toLocaleString()} nm`, highlight: true },
  { label: 'Max Cruise Speed', getValue: (a) => `${a.maxCruiseSpeedKtas} KTAS` },
  { label: 'Max Altitude', getValue: (a) => `${a.maxAltitudeFt.toLocaleString()} ft` },
];

export default function ShowroomComparePage() {
  const [searchParams] = useSearchParams();
  const [personHeightIn, setPersonHeightIn] = useState(DEFAULT_HEIGHT_IN);
  const [gender, setGender] = useState<'female' | 'male'>('female');
  const [unit, setUnit] = useState<'imperial' | 'metric'>('imperial');
  const [posture, setPosture] = useState<'auto' | 'seated'>('auto');

  const idsParam = searchParams.get('ids') || '';
  const ids = [...new Set(idsParam.split(',').filter(Boolean))].slice(0, 4);
  const aircraft = ids
    .map((id) => SHOWROOM_AIRCRAFT.find((a) => a.id === id))
    .filter((a): a is (typeof SHOWROOM_AIRCRAFT)[0] => Boolean(a));

  return (
    <>
      <Helmet>
        <title>Compare Aircraft Cabins — Altivelor Virtual Showroom</title>
        <meta name="description" content="Compare private aircraft cabin dimensions, features, and specifications side by side. Interactive height tool shows how you fit in each cabin." />
        <meta property="og:title" content="Compare Aircraft Cabins — Altivelor" />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        <section className="bg-[hsl(var(--navy))] pt-24 pb-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <Link
              to="/virtual-showroom"
              className="inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--gold))] transition-colors mb-6"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              <ArrowLeft className="w-3 h-3" />
              {showroom_compare.breadcrumb}
            </Link>
            <h1 className="text-4xl font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
              {showroom_compare.heading}
            </h1>
            <div className="h-px w-24 bg-[hsl(var(--gold))] mb-4" />
            <p className="text-sm font-light text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
              Comparing {aircraft.length} aircraft side by side.
            </p>

            {/* Height tool */}
            <div className="mt-6 flex items-center gap-3 flex-wrap">
              <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                {showroom_compare.heightLabel}
              </p>
              <select
                value={Math.floor(personHeightIn / 12)}
                onChange={(e) => setPersonHeightIn(Number(e.target.value) * 12 + (personHeightIn % 12))}
                className="border border-[hsl(var(--gold)/0.5)] bg-transparent text-[hsl(var(--ivory))] px-2 py-1 text-xs focus:outline-none"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                aria-label="Height feet"
              >
                {[4, 5, 6, 7].map((f) => <option key={f} value={f} className="text-[hsl(var(--navy))]">{f} ft</option>)}
              </select>
              <select
                value={personHeightIn % 12}
                onChange={(e) => setPersonHeightIn(Math.floor(personHeightIn / 12) * 12 + Number(e.target.value))}
                className="border border-[hsl(var(--gold)/0.5)] bg-transparent text-[hsl(var(--ivory))] px-2 py-1 text-xs focus:outline-none"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                aria-label="Height inches"
              >
                {Array.from({ length: 12 }, (_, i) => i).map((i) => <option key={i} value={i} className="text-[hsl(var(--navy))]">{i} in</option>)}
              </select>
              <span className="text-xs text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                = {inchesToFtIn(personHeightIn)}
              </span>
            </div>
            {aircraft.length > 0 && (
              <div className="flex flex-wrap gap-4 mt-4 text-xs text-[hsl(var(--ivory))]">
                <label className="flex items-center gap-2">
                  Passenger
                  <select value={gender} onChange={(event) => setGender(event.target.value === 'male' ? 'male' : 'female')} className="bg-[hsl(var(--navy))] p-2">
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  Posture
                  <select value={posture} onChange={(event) => setPosture(event.target.value === 'seated' ? 'seated' : 'auto')} className="bg-[hsl(var(--navy))] p-2">
                    <option value="auto">Stand where possible</option>
                    <option value="seated">Seated</option>
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  Units
                  <select value={unit} onChange={(event) => setUnit(event.target.value === 'metric' ? 'metric' : 'imperial')} className="bg-[hsl(var(--navy))] p-2">
                    <option value="imperial">Feet and inches</option>
                    <option value="metric">Centimeters</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        </section>

        {aircraft.length === 0 ? (
          <section className="bg-[hsl(var(--ivory))] py-20">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12 text-center">
              <p className="text-lg font-normal text-[hsl(var(--navy)/0.5)] mb-4" style={{ fontFamily: 'var(--font-heading)' }}>
                {showroom_compare.noSelectionText}
              </p>
              <Link
                to="/virtual-showroom"
                className="text-xs tracking-[0.15em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-0.5"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {showroom_compare.browseLabel}
              </Link>
            </div>
          </section>
        ) : (
          <section className="bg-[hsl(var(--ivory))] py-10 overflow-x-auto">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
              <table className="w-full border-collapse" style={{ minWidth: `${180 + Math.max(aircraft.length, 4) * 240}px`, tableLayout: 'fixed' }}>
                <thead>
                  <tr>
                    <th className="w-44 text-left py-3 pr-4 align-bottom">
                      <span className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {showroom_compare.specificationLabel}
                      </span>
                    </th>
                    {aircraft.map((a) => (
                      <th key={a.id} className="text-left py-3 px-4 align-bottom border-l border-[hsl(var(--gold)/0.3)]">
                        <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                          {a.cabinClass}
                        </p>
                        <p className="text-base font-normal text-[hsl(var(--navy))] leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                          {a.manufacturer}
                        </p>
                        <p className="text-xl font-normal text-[hsl(var(--navy))] leading-tight mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
                          {a.model}
                        </p>
                        <div className="relative mb-3 aspect-[2/1] overflow-hidden" style={{ borderRadius: '2px' }}>
                          <AircraftExteriorMedia aircraft={a} />
                        </div>
                        {/* Mini cross-section */}
                        <AircraftCabinCutaway
                          aircraft={a}
                          passengerHeightIn={personHeightIn}
                          gender={gender}
                          position={posture === 'auto' && personHeightIn <= a.cabinHeightIn && a.cabinHeightIn >= 72 ? 'standing' : 'seated'}
                          unit={unit}
                          instanceId={`cmp-${a.id}`}
                        />
                        <Link
                          to={aircraftPath(a.id)}
                          className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-0.5 hover:border-[hsl(var(--gold))] transition-colors"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          {showroom_compare.fullProfileLabel}
                        </Link>
                      </th>
                    ))}
                    {/* Empty slots */}
                    {Array.from({ length: Math.max(0, 4 - aircraft.length) }).map((_, i) => (
                      <th key={'empty-' + i} className="text-left py-3 px-4 align-bottom border-l border-[hsl(var(--gold)/0.15)]">
                        <div className="w-full aspect-video bg-[hsl(var(--muted))] flex items-center justify-center mb-2" style={{ borderRadius: '1px', maxWidth: '200px' }}>
                          <Link
                            to="/virtual-showroom"
                            className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.3)] hover:text-[hsl(var(--navy)/0.5)] transition-colors"
                            style={{ fontFamily: 'var(--font-sans)' }}
                          >
                            {showroom_compare.addAircraftLabel}
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* Dimension rows */}
                  {COMPARE_ROWS.map((row, ri) => (
                    <tr key={row.label} className={ri % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'}>
                      <td className="py-3 pr-4 text-xs text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {row.label}
                      </td>
                      {aircraft.map((a) => (
                        <td
                          key={a.id}
                          className={['py-3 px-4 text-xs border-l border-[hsl(var(--gold)/0.2)]', row.highlight ? 'font-semibold text-[hsl(var(--navy))]' : 'text-[hsl(var(--navy)/0.8)]'].join(' ')}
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

                  {/* Features section header */}
                  <tr className="bg-[hsl(var(--navy))]">
                    <td colSpan={1 + aircraft.length + Math.max(0, 4 - aircraft.length)} className="py-3 px-4">
                      <span className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {showroom_compare.featuresLabel}
                      </span>
                    </td>
                  </tr>

                  {/* Feature rows */}
                  {(Object.keys(FEATURE_LABELS) as (keyof CabinFeatures)[]).map((key, ri) => (
                    <tr key={key} className={ri % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'}>
                      <td className="py-3 pr-4 text-xs text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {FEATURE_LABELS[key]}
                      </td>
                      {aircraft.map((a) => (
                        <td key={a.id} className="py-3 px-4 border-l border-[hsl(var(--gold)/0.2)]">
                          <div className="flex items-center gap-1.5">
                            {FEATURE_ICON[a.features[key]]}
                          </div>
                        </td>
                      ))}
                      {Array.from({ length: Math.max(0, 4 - aircraft.length) }).map((_, i) => (
                        <td key={'empty-' + i} className="py-3 px-4 border-l border-[hsl(var(--gold)/0.1)]" />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 flex gap-5 text-xs text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[hsl(var(--success))]" /> {showroom_compare.legendStandard}</span>
                <span className="flex items-center gap-1.5"><Minus className="w-3.5 h-3.5 text-[hsl(var(--gold))]" /> {showroom_compare.legendAvailable}</span>
                <span className="flex items-center gap-1.5"><X className="w-3.5 h-3.5 opacity-30" /> {showroom_compare.legendNotAvailable}</span>
              </div>

              <p className="mt-6 text-[10px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                {showroom_compare.disclaimer}
              </p>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
