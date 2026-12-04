import { useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useLoaderData } from 'react-router';
import { CheckCircle, MapPin, ArrowLeft, FileText, Eye, Calculator, MessageSquare, BarChart2, Monitor } from 'lucide-react';
import { motion } from 'motion/react';
import { type Aircraft, formatPrice, formatInches, formatHours } from '@/lib/aircraft-types';
import InquiryModal from '@/components/InquiryModal';
import { aircraft_detail } from 'virtual:content';

/** Map manufacturer + model to a Virtual Showroom aircraft ID, if one exists. */
function getShowroomId(manufacturer: string, model: string): string | null {
  const key = `${manufacturer.toLowerCase()} ${model.toLowerCase()}`;
  const MAP: Record<string, string> = {
    'embraer phenom 300e': 'phenom-300e',
    'embraer phenom 300': 'phenom-300e',
    'cessna citation latitude': 'citation-latitude',
    'bombardier challenger 3500': 'challenger-3500',
    'bombardier challenger 350': 'challenger-3500',
    'gulfstream g280': 'g280',
    'gulfstream g500': 'g500',
    'gulfstream g600': 'g600',
    'gulfstream g650er': 'g650er',
    'gulfstream g650': 'g650er',
    'gulfstream g700': 'g700',
    'gulfstream g800': 'g800',
    'bombardier global 7500': 'global-7500',
    'bombardier global 8000': 'global-8000',
    'dassault falcon 8x': 'falcon-8x',
    'dassault falcon 10x': 'falcon-10x',
    'pilatus pc-12 ngx': 'pc-12-ngx',
    'pilatus pc-12': 'pc-12-ngx',
  };
  return MAP[key] ?? null;
}

type InquiryType = 'dossier' | 'viewing' | 'ownership_calc' | 'connect_seller' | 'general';

const DEMO_IMAGES = [
  '/airo-assets/images/pages/home/aircraft-1',
  '/airo-assets/images/pages/home/aircraft-2',
  '/airo-assets/images/pages/home/aircraft-3',
];

export async function loader({ params }: { params: Record<string, string | undefined> }) {
  const res = await fetch(`/api/aircraft/${params['id']}`);
  if (!res.ok) throw new Response(null, { status: res.status });
  return { aircraft: await res.json() as Aircraft };
}

export default function AircraftDetailPage() {
  const { aircraft } = useLoaderData() as { aircraft: Aircraft };
  const [activeTab, setActiveTab] = useState<'specs' | 'economics' | 'history'>('specs');
  const [inquiry, setInquiry] = useState<InquiryType | null>(null);
  const [activeImage, setActiveImage] = useState(0);

  const images = DEMO_IMAGES;

  const specsRows: { label: string; value: string }[] = [
    { label: 'Manufacturer', value: aircraft.manufacturer },
    { label: 'Model', value: aircraft.model },
    { label: 'Year of Manufacture', value: String(aircraft.year) },
    { label: 'Serial Number', value: aircraft.serialNumber || '—' },
    { label: 'Registration', value: aircraft.registrationNumber || '—' },
    { label: 'Cabin Class', value: aircraft.cabinClass || '—' },
    { label: 'Passenger Capacity', value: aircraft.passengerCapacity ? `${aircraft.passengerCapacity} passengers` : '—' },
    { label: 'Sleeping Capacity', value: aircraft.sleepingCapacity ? `${aircraft.sleepingCapacity} berths` : '—' },
    { label: 'Cabin Height', value: formatInches(aircraft.cabinHeightIn, 'height') },
    { label: 'Cabin Width', value: formatInches(aircraft.cabinWidthIn, 'width') },
    { label: 'Cabin Length', value: formatInches(aircraft.cabinLengthIn, 'length') },
    { label: 'Maximum Range', value: aircraft.maxRangeNm ? `${aircraft.maxRangeNm.toLocaleString()} nm` : '—' },
    { label: 'Max Cruise Speed', value: aircraft.maxCruiseSpeedKtas ? `${aircraft.maxCruiseSpeedKtas} KTAS` : '—' },
    { label: 'Maximum Altitude', value: aircraft.maxAltitudeFt ? `${aircraft.maxAltitudeFt.toLocaleString()} ft` : '—' },
    { label: 'Total Airframe Hours', value: formatHours(aircraft.totalAirframeHours) },
    { label: 'Total Landings', value: aircraft.totalLandings ? aircraft.totalLandings.toLocaleString() : '—' },
    { label: 'Total Cycles', value: aircraft.totalCycles ? aircraft.totalCycles.toLocaleString() : '—' },
    { label: 'Engine Make / Model', value: [aircraft.engineMake, aircraft.engineModel].filter(Boolean).join(' ') || '—' },
    { label: 'Engine 1 Hours', value: formatHours(aircraft.engine1Hours) },
    { label: 'Engine 2 Hours', value: formatHours(aircraft.engine2Hours) },
    { label: 'Engine Maintenance Program', value: aircraft.engineMaintenanceProgram || '—' },
    { label: 'APU Make / Model', value: [aircraft.apuMake, aircraft.apuModel].filter(Boolean).join(' ') || '—' },
    { label: 'APU Hours', value: formatHours(aircraft.apuHours) },
    { label: 'APU Maintenance Program', value: aircraft.apuMaintenanceProgram || '—' },
    { label: 'Location', value: [aircraft.locationCity, aircraft.locationCountry].filter(Boolean).join(', ') || '—' },
    { label: 'Availability', value: aircraft.availabilityStatus || '—' },
    { label: 'Previous Owners', value: aircraft.previousOwners !== null ? String(aircraft.previousOwners) : '—' },
    { label: 'Damage History', value: aircraft.damageHistory ? 'Yes — see notes' : 'None reported' },
  ];

  const economicsRows: { label: string; value: string; highlight?: boolean }[] = [
    { label: 'Asking Price', value: formatPrice(aircraft) },
    { label: 'Estimated Annual Fixed Costs', value: aircraft.estimatedAnnualFixedCost ? `$${parseFloat(aircraft.estimatedAnnualFixedCost).toLocaleString()}` : '—' },
    { label: 'Estimated Dry Hourly Cost', value: aircraft.estimatedDryHourlyCost ? `$${parseFloat(aircraft.estimatedDryHourlyCost).toLocaleString()} / hr` : '—' },
    { label: 'Estimated Wet Hourly Cost', value: aircraft.estimatedWetHourlyCost ? `$${parseFloat(aircraft.estimatedWetHourlyCost).toLocaleString()} / hr` : '—' },
    { label: 'Potential Annual Charter Revenue', value: aircraft.estimatedAnnualCharterRevenue ? `($${parseFloat(aircraft.estimatedAnnualCharterRevenue).toLocaleString()})` : '—' },
    { label: 'Estimated Net Annual Cost', value: aircraft.estimatedNetAnnualCost ? `$${parseFloat(aircraft.estimatedNetAnnualCost).toLocaleString()}` : '—', highlight: true },
  ];

  return (
    <>
      <Helmet>
        <title>{aircraft.manufacturer} {aircraft.model} {aircraft.year} — Altivelor Aircraft Exchange</title>
        <meta name="description" content={`${aircraft.year} ${aircraft.manufacturer} ${aircraft.model} — ${formatPrice(aircraft)}. ${aircraft.cabinClass}. ${aircraft.maxRangeNm ? aircraft.maxRangeNm.toLocaleString() + ' nm range.' : ''} Located in ${aircraft.locationCity}, ${aircraft.locationCountry}.`} />
        <meta property="og:title" content={`${aircraft.manufacturer} ${aircraft.model} ${aircraft.year} — Altivelor`} />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Nav breadcrumb */}
        <div className="bg-[hsl(var(--navy))] pt-20 pb-0">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-4">
            <Link
              to="/aircraft-exchange"
              className="inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--gold))] transition-colors"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              <ArrowLeft className="w-3 h-3" />
              {aircraft_detail.breadcrumb}
            </Link>
          </div>
        </div>

        {/* Hero */}
        <section className="bg-[hsl(var(--navy))] pb-0">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 pb-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
              {/* Gallery */}
              <div>
                <div className="relative overflow-hidden aspect-video mb-3" style={{ borderRadius: '2px' }}>
                  <img
                    src={images[activeImage]}
                    alt={`${aircraft.manufacturer} ${aircraft.model} — manufacturer reference image`}
                    className="w-full h-full object-cover"
                    loading="eager"
                    fetchPriority="high"
                    width={800}
                    height={450}
                  />
                  <div className="absolute bottom-0 left-0 right-0 px-3 py-2 bg-black/60 pointer-events-none">
                    <p className="text-[8px] text-white/60" style={{ fontFamily: 'var(--font-sans)' }}>
                      {aircraft_detail.manufacturerPhotoDisclaimer}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImage(i)}
                      className={[
                        'flex-1 aspect-video overflow-hidden border-2 transition-all duration-200',
                        activeImage === i ? 'border-[hsl(var(--gold))]' : 'border-transparent opacity-50 hover:opacity-75',
                      ].join(' ')}
                      style={{ borderRadius: '1px' }}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" loading="lazy" width={200} height={112} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div>
                <div className="flex items-start gap-3 mb-2">
                  {aircraft.altivelorVerified && (
                    <span className="flex items-center gap-1 px-2.5 py-1 text-[9px] tracking-[0.15em] uppercase bg-[hsl(var(--gold))] text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>
                      <CheckCircle className="w-3 h-3" />
                      {aircraft_detail.verifiedLabel}
                    </span>
                  )}
                  <span className="px-2.5 py-1 text-[9px] tracking-[0.15em] uppercase border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                    {aircraft.cabinClass}
                  </span>
                </div>

                <h1 className="text-4xl md:text-5xl font-normal text-[hsl(var(--ivory))] mb-1 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                  {aircraft.manufacturer} {aircraft.model}
                </h1>
                <p className="text-base text-[hsl(var(--ivory)/0.5)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                  {aircraft.year}
                </p>

                <div className="h-px w-24 bg-[hsl(var(--gold))] mb-6" />

                <p className="text-3xl font-normal text-[hsl(var(--gold))] mb-6 tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>
                  {formatPrice(aircraft)}
                </p>

                {/* Key specs */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {[
                    { label: 'Range', value: aircraft.maxRangeNm ? `${aircraft.maxRangeNm.toLocaleString()} nm` : '—' },
                    { label: 'Passengers', value: aircraft.passengerCapacity ? String(aircraft.passengerCapacity) : '—' },
                    { label: 'Airframe Hours', value: formatHours(aircraft.totalAirframeHours) },
                    { label: 'Sleeping', value: aircraft.sleepingCapacity ? String(aircraft.sleepingCapacity) : '—' },
                  ].map(s => (
                    <div key={s.label} className="bg-white/5 px-4 py-3" style={{ borderRadius: '1px' }}>
                      <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--ivory)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{s.label}</p>
                      <p className="text-sm font-medium text-[hsl(var(--ivory))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{s.value}</p>
                    </div>
                  ))}
                </div>

                {/* Location */}
                <div className="flex items-center gap-2 mb-6">
                  <MapPin className="w-3.5 h-3.5 text-[hsl(var(--gold))]" />
                  <p className="text-sm text-[hsl(var(--ivory)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    {[aircraft.locationCity, aircraft.locationCountry].filter(Boolean).join(', ')}
                  </p>
                </div>

                {/* CTA buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setInquiry('dossier')}
                    className="flex items-center justify-center gap-2 py-3 text-[10px] tracking-[0.15em] uppercase border border-[hsl(var(--gold))] text-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Request Dossier
                  </button>
                  <button
                    onClick={() => setInquiry('viewing')}
                    className="flex items-center justify-center gap-2 py-3 text-[10px] tracking-[0.15em] uppercase border border-[hsl(var(--gold))] text-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Schedule Viewing
                  </button>
                  <button
                    onClick={() => setInquiry('ownership_calc')}
                    className="flex items-center justify-center gap-2 py-3 text-[10px] tracking-[0.15em] uppercase border border-[hsl(var(--ivory)/0.3)] text-[hsl(var(--ivory)/0.7)] hover:border-[hsl(var(--ivory))] hover:text-[hsl(var(--ivory))] transition-all duration-200"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    Ownership Cost
                  </button>
                  <button
                    onClick={() => setInquiry('connect_seller')}
                    className="flex items-center justify-center gap-2 py-3 text-[10px] tracking-[0.15em] uppercase bg-[hsl(var(--gold))] text-[hsl(var(--navy))] hover:bg-[hsl(var(--ivory))] transition-all duration-200"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Connect With Seller
                  </button>
                </div>

                {/* Compare link */}
                <Link
                  to={`/aircraft-exchange/compare?ids=${aircraft.id}`}
                  className="mt-3 flex items-center justify-center gap-2 py-2.5 text-[10px] tracking-[0.15em] uppercase border border-[hsl(var(--ivory)/0.2)] text-[hsl(var(--ivory)/0.5)] hover:border-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)] transition-all duration-200 w-full"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  {aircraft_detail.addToComparison}
                </Link>

                {/* Showroom link */}
                {getShowroomId(aircraft.manufacturer, aircraft.model) && (
                  <Link
                    to={`/virtual-showroom/${getShowroomId(aircraft.manufacturer, aircraft.model)!}`}
                    className="mt-2 flex items-center justify-center gap-2 py-2.5 text-[10px] tracking-[0.15em] uppercase border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--gold)/0.7)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-all duration-200 w-full"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    View in Virtual Showroom
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Detail tabs */}
        <section className="bg-[hsl(var(--ivory))] py-12">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            {/* Tab nav */}
            <div className="flex gap-0 border-b border-[hsl(var(--gold)/0.4)] mb-8">
              {(['specs', 'economics', 'history'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={[
                    'px-6 py-3 text-[10px] tracking-[0.2em] uppercase transition-all duration-200 border-b-2 -mb-px',
                    activeTab === tab
                      ? 'border-[hsl(var(--navy))] text-[hsl(var(--navy))]'
                      : 'border-transparent text-[hsl(var(--navy)/0.4)] hover:text-[hsl(var(--navy)/0.7)]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {tab === 'specs' ? aircraft_detail.tabSpecs : tab === 'economics' ? aircraft_detail.tabEconomics : aircraft_detail.tabHistory}
                </button>
              ))}
            </div>

            {activeTab === 'specs' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
                  {specsRows.map((row, i) => (
                    <div
                      key={row.label}
                      className={[
                        'flex items-center justify-between py-3 px-4',
                        i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]',
                        'border-b border-[hsl(var(--gold)/0.2)]',
                      ].join(' ')}
                    >
                      <span className="text-xs text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                      <span className="text-xs font-medium text-[hsl(var(--navy))] text-right ml-4" style={{ fontFamily: 'var(--font-sans)' }}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'economics' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="max-w-xl">
                  <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    {aircraft_detail.economicsDisclaimer}
                  </p>
                  <div className="bg-[hsl(var(--navy))] p-6" style={{ borderRadius: '2px' }}>
                    {economicsRows.map((row, i) => (
                      <div
                        key={row.label}
                        className={[
                          'flex items-center justify-between py-3.5',
                          i < economicsRows.length - 1 ? 'border-b border-[hsl(var(--gold)/0.15)]' : 'border-t border-[hsl(var(--gold)/0.4)] mt-1',
                        ].join(' ')}
                      >
                        <span className="text-xs text-[hsl(var(--ivory)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                        <span className={['text-sm tabular-nums font-medium', row.highlight ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--ivory))]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => setInquiry('ownership_calc')}
                    className="mt-4 flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-0.5 hover:border-[hsl(var(--gold))] transition-colors"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    {aircraft_detail.requestOwnershipAnalysis} →
                  </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="max-w-2xl"
              >
                <div className="space-y-6">
                  <HistoryBlock label="Operating History" value={aircraft.operatingHistory} />
                  <HistoryBlock label="Maintenance Notes" value={aircraft.maintenanceNotes} />
                  <HistoryBlock
                    label="Damage History"
                    value={aircraft.damageHistory
                      ? (aircraft.damageHistoryNotes || 'Damage history reported. Contact Altivelor for full disclosure documentation.')
                      : 'No damage history reported for this aircraft.'}
                    highlight={aircraft.damageHistory}
                  />
                </div>
                <p className="mt-8 text-[10px] italic text-[hsl(var(--navy)/0.4)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                  {aircraft_detail.historyDisclaimer} This listing does not carry the Altivelor Verified designation.
                </p>
              </motion.div>
            )}
          </div>
        </section>
      </main>

      {inquiry && (
        <InquiryModal
          aircraft={aircraft}
          inquiryType={inquiry}
          onClose={() => setInquiry(null)}
        />
      )}
    </>
  );
}

function HistoryBlock({ label, value, highlight = false }: { label: string; value: string | null; highlight?: boolean }) {
  return (
    <div>
      <h3 className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}
      </h3>
      <p className={['text-sm leading-relaxed', highlight ? 'text-red-700' : 'text-[hsl(var(--navy)/0.7)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
        {value || '—'}
      </p>
    </div>
  );
}
