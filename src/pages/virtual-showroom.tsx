import { useState, useMemo, useCallback } from 'react';
import { aircraftPath, comparePath } from '@/lib/aircraft-assets';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { SlidersHorizontal, BarChart2, X, ChevronDown, ChevronUp, Info } from 'lucide-react';
import {
  SHOWROOM_AIRCRAFT,
  CABIN_CLASS_ORDER,
  type CabinClass,
  type ShowroomAircraft,
  inchesToFtIn,
} from '@/lib/showroom-data';
import ShowroomAircraftCard from '@/components/ShowroomAircraftCard';
import CabinComparisonTool from '@/components/CabinComparisonTool';
import { virtual_showroom } from 'virtual:content';

const DEFAULT_HEIGHT_IN = 70; // 5 ft 10 in
const MAX_COMPARE = 4;

function heightInFromFtIn(ft: number, inches: number): number {
  return ft * 12 + inches;
}

function parseHeightIn(totalIn: number): { ft: number; inches: number } {
  return { ft: Math.floor(totalIn / 12), inches: totalIn % 12 };
}

export default function VirtualShowroomPage() {
  const navigate = useNavigate();

  // Height tool
  const [personHeightIn, setPersonHeightIn] = useState(DEFAULT_HEIGHT_IN);
  const { ft: heightFt, inches: heightIn } = parseHeightIn(personHeightIn);
  const [showHeightTool, setShowHeightTool] = useState(true);

  // Filters
  const [selectedClasses, setSelectedClasses] = useState<CabinClass[]>([]);
  const [selectedManufacturers, setSelectedManufacturers] = useState<string[]>([]);
  const [filterFitsOnly, setFilterFitsOnly] = useState(false);
  const [filterSleepingOnly, setFilterSleepingOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Comparison
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const manufacturers = useMemo(
    () => [...new Set(SHOWROOM_AIRCRAFT.map((a) => a.manufacturer))].sort(),
    [],
  );

  const filtered = useMemo(() => {
    return SHOWROOM_AIRCRAFT.filter((a) => {
      if (selectedClasses.length > 0 && !selectedClasses.includes(a.cabinClass)) return false;
      if (selectedManufacturers.length > 0 && !selectedManufacturers.includes(a.manufacturer)) return false;
      if (filterFitsOnly && personHeightIn > a.cabinHeightIn) return false;
      if (filterSleepingOnly && !a.sleepingBerths) return false;
      return true;
    });
  }, [selectedClasses, selectedManufacturers, filterFitsOnly, filterSleepingOnly, personHeightIn]);

  // Group by cabin class
  const grouped = useMemo(() => {
    const map = new Map<CabinClass, ShowroomAircraft[]>();
    for (const cls of CABIN_CLASS_ORDER) {
      const items = filtered.filter((a) => a.cabinClass === cls);
      if (items.length > 0) map.set(cls, items);
    }
    return map;
  }, [filtered]);

  const toggleClass = useCallback((cls: CabinClass) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls],
    );
  }, []);

  const toggleManufacturer = useCallback((m: string) => {
    setSelectedManufacturers((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m],
    );
  }, []);

  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, id];
    });
  }, []);

  const clearFilters = () => {
    setSelectedClasses([]);
    setSelectedManufacturers([]);
    setFilterFitsOnly(false);
    setFilterSleepingOnly(false);
  };

  const hasFilters =
    selectedClasses.length > 0 ||
    selectedManufacturers.length > 0 ||
    filterFitsOnly ||
    filterSleepingOnly;

  return (
    <>
      <Helmet>
        <title>Virtual Showroom — Altivelor Private Aviation</title>
        <meta
          name="description"
          content="Explore 24 private aircraft cabins side by side. Compare dimensions, features, and see how you fit inside each aircraft with our interactive height tool. Gulfstream, Bombardier, Dassault, Embraer, Cessna, Pilatus, Daher, Piper, and HondaJet."
        />
        <meta property="og:title" content="Virtual Showroom — Altivelor" />
        <meta property="og:description" content="Walk through the world's finest private aircraft cabins from anywhere in the world." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-[hsl(var(--navy))] pt-24 pb-12 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <img
              src="/media/hero/runway-sunset.jpg"
              alt=""
              className="w-full h-full object-cover opacity-20"
              loading="eager"
              fetchPriority="high"
              width={1920}
              height={1280}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[hsl(var(--navy)/0.6)] to-[hsl(var(--navy))]" />
          </div>
          <div className="relative max-w-[1440px] mx-auto px-6 lg:px-12">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
              {virtual_showroom.eyebrow}
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-normal text-[hsl(var(--ivory))] mb-4 max-w-3xl leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
              {virtual_showroom.heading}
            </h1>
            <div className="h-px w-24 bg-[hsl(var(--gold))] mb-5" />
            <p className="text-sm font-light text-[hsl(var(--ivory)/0.6)] max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              {virtual_showroom.description}
            </p>
            <Link to="/aircraft-models" className="mt-4 inline-block text-xs uppercase tracking-[0.15em] text-[hsl(var(--gold))] underline-offset-4 hover:underline" style={{ fontFamily: 'var(--font-sans)' }}>
              Search the full model catalog →
            </Link>

            {/* Stats — derived from authoritative aircraft database */}
            <div className="flex flex-wrap gap-6 mt-8">
              {[
                { label: 'Aircraft', value: String(SHOWROOM_AIRCRAFT.length) },
                { label: 'Cabin categories', value: String(new Set(SHOWROOM_AIRCRAFT.map((a) => a.cabinClass)).size) },
                { label: 'Manufacturers', value: String(new Set(SHOWROOM_AIRCRAFT.map((a) => a.manufacturer)).size) },
                { label: 'Dimensions source', value: virtual_showroom.statsDimensionsVerified },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-normal text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-heading)' }}>{s.value}</p>
                  <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="absolute bottom-2 right-4 text-[10px] text-white/75">Altivelor concept image</p>
        </section>

        {/* Height tool + filters bar */}
        <section className="bg-[hsl(var(--ivory-dim))] border-b border-[hsl(var(--gold)/0.4)] sticky top-0 z-20">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-3">
            <div className="flex flex-wrap items-center gap-4">

              {/* Height tool toggle */}
              <button
                onClick={() => setShowHeightTool((v) => !v)}
                className="flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--navy))] hover:text-[hsl(var(--gold))] transition-colors"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                <span className="w-5 h-5 bg-[hsl(var(--gold))] flex items-center justify-center text-[hsl(var(--navy))]" style={{ borderRadius: '1px', fontSize: '10px', fontWeight: 600 }}>H</span>
                Height: {inchesToFtIn(personHeightIn)}
                {showHeightTool ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              <div className="h-4 w-px bg-[hsl(var(--gold)/0.4)]" />

              {/* Filter toggle */}
              <button
                onClick={() => setShowFilters((v) => !v)}
                className="flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--navy))] hover:text-[hsl(var(--gold))] transition-colors"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
                {hasFilters && (
                  <span className="w-4 h-4 bg-[hsl(var(--gold))] text-[hsl(var(--navy))] flex items-center justify-center text-[8px] font-bold" style={{ borderRadius: '50%' }}>
                    {selectedClasses.length + selectedManufacturers.length + (filterFitsOnly ? 1 : 0) + (filterSleepingOnly ? 1 : 0)}
                  </span>
                )}
                {showFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] hover:text-[hsl(var(--navy))] transition-colors flex items-center gap-1"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  <X className="w-3 h-3" />
                  Clear
                </button>
              )}

              <div className="ml-auto text-[9px] text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                {filtered.length} of {SHOWROOM_AIRCRAFT.length} aircraft
              </div>

              {/* Compare CTA */}
              {compareIds.length > 0 && (
                <button
                  onClick={() => navigate(comparePath(compareIds))}
                  className="flex items-center gap-2 px-4 py-2 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[10px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  Compare {compareIds.length}
                </button>
              )}
            </div>

            {/* Height tool panel */}
            <AnimatePresence>
              {showHeightTool && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="pt-3 pb-1">
                    <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                      {virtual_showroom.heightToolLabel}
                    </p>
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Feet</label>
                        <select
                          value={heightFt}
                          onChange={(e) => setPersonHeightIn(heightInFromFtIn(Number(e.target.value), heightIn))}
                          className="border border-[hsl(var(--gold)/0.5)] bg-white px-2 py-1 text-xs text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                        >
                          {[4, 5, 6, 7].map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Inches</label>
                        <select
                          value={heightIn}
                          onChange={(e) => setPersonHeightIn(heightInFromFtIn(heightFt, Number(e.target.value)))}
                          className="border border-[hsl(var(--gold)/0.5)] bg-white px-2 py-1 text-xs text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                        >
                          {Array.from({ length: 12 }, (_, i) => i).map((i) => (
                            <option key={i} value={i}>{i}</option>
                          ))}
                        </select>
                      </div>
                      <p className="text-xs text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        = {personHeightIn} inches total
                      </p>
                      <button
                        onClick={() => setPersonHeightIn(DEFAULT_HEIGHT_IN)}
                        className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.4)] hover:text-[hsl(var(--navy))] transition-colors"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        Reset to 5'10"
                      </button>
                    </div>
                    <p className="mt-2 text-[8px] text-[hsl(var(--navy)/0.4)] flex items-center gap-1" style={{ fontFamily: 'var(--font-sans)' }}>
                      <Info className="w-3 h-3" />
                      {virtual_showroom.heightToolDisclaimer}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Filters panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="pt-3 pb-1 flex flex-wrap gap-6">
                    {/* Cabin class */}
                    <div>
                      <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>Cabin class</p>
                      <div className="flex flex-wrap gap-1.5">
                        {CABIN_CLASS_ORDER.map((cls) => (
                          <button
                            key={cls}
                            onClick={() => toggleClass(cls)}
                            className={['px-3 py-1.5 text-[9px] tracking-[0.1em] uppercase border transition-all duration-150', selectedClasses.includes(cls) ? 'bg-[hsl(var(--navy))] border-[hsl(var(--navy))] text-[hsl(var(--ivory))]' : 'border-[hsl(var(--gold)/0.5)] text-[hsl(var(--navy)/0.7)] hover:border-[hsl(var(--navy))]'].join(' ')}
                            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                          >
                            {cls}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Manufacturer */}
                    <div>
                      <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>Manufacturer</p>
                      <div className="flex flex-wrap gap-1.5">
                        {manufacturers.map((m) => (
                          <button
                            key={m}
                            onClick={() => toggleManufacturer(m)}
                            className={['px-3 py-1.5 text-[9px] tracking-[0.1em] uppercase border transition-all duration-150', selectedManufacturers.includes(m) ? 'bg-[hsl(var(--navy))] border-[hsl(var(--navy))] text-[hsl(var(--ivory))]' : 'border-[hsl(var(--gold)/0.5)] text-[hsl(var(--navy)/0.7)] hover:border-[hsl(var(--navy))]'].join(' ')}
                            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick filters */}
                    <div>
                      <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>Quick filters</p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => setFilterFitsOnly((v) => !v)}
                          className={['px-3 py-1.5 text-[9px] tracking-[0.1em] uppercase border transition-all duration-150', filterFitsOnly ? 'bg-[hsl(var(--success))] border-[hsl(var(--success))] text-white' : 'border-[hsl(var(--gold)/0.5)] text-[hsl(var(--navy)/0.7)] hover:border-[hsl(var(--navy))]'].join(' ')}
                          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                        >
                          Fits my height
                        </button>
                        <button
                          onClick={() => setFilterSleepingOnly((v) => !v)}
                          className={['px-3 py-1.5 text-[9px] tracking-[0.1em] uppercase border transition-all duration-150', filterSleepingOnly ? 'bg-[hsl(var(--navy))] border-[hsl(var(--navy))] text-[hsl(var(--ivory))]' : 'border-[hsl(var(--gold)/0.5)] text-[hsl(var(--navy)/0.7)] hover:border-[hsl(var(--navy))]'].join(' ')}
                          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                        >
                          Sleeping available
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Aircraft grid — grouped by cabin class */}
        <section className="bg-[hsl(var(--ivory))] py-12">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            {grouped.size === 0 ? (
              <div className="text-center py-20">
                <p className="text-lg font-normal text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-heading)' }}>
                  {virtual_showroom.noResultsText}
                </p>
                <button
                  onClick={clearFilters}
                  className="mt-4 text-xs tracking-[0.15em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-0.5"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="space-y-14">
                {[...grouped.entries()].map(([cls, aircraft]) => (
                  <div key={cls}>
                    {/* Category header */}
                    <div className="flex items-center gap-4 mb-6">
                      <div>
                        <p className="text-[9px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                          Cabin category
                        </p>
                        <h2 className="text-2xl font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>
                          {cls}
                        </h2>
                      </div>
                      <div className="flex-1 h-px bg-[hsl(var(--gold)/0.3)]" />
                      <span className="text-xs text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {aircraft.length} aircraft
                      </span>
                    </div>

                    {/* Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {aircraft.map((a) => (
                        <motion.div
                          key={a.id}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ShowroomAircraftCard
                            aircraft={a}
                            personHeightIn={personHeightIn}
                            isSelected={compareIds.includes(a.id)}
                            onToggleSelect={toggleCompare}
                            onViewDetail={(id) => navigate(aircraftPath(id))}
                          />
                        </motion.div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Cabin comparison tool */}
        <section className="bg-[hsl(var(--navy))] py-10 border-t border-[hsl(var(--gold)/0.1)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="mb-6">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                Cabin comparison
              </p>
              <h2 className="text-xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
                How do you fit?
              </h2>
              <p className="text-xs text-[hsl(var(--ivory)/0.4)] mt-1 max-w-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                Adjust your height to see nominal standing clearance across three reference aircraft.
              </p>
            </div>
            <CabinComparisonTool aircraftIds={['king-air-360', 'citation-latitude', 'g700']} />
          </div>
        </section>

        {/* Disclaimer */}
        <section className="bg-[hsl(var(--navy))] py-8">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <p className="text-[10px] text-[hsl(var(--ivory)/0.4)] leading-relaxed max-w-4xl" style={{ fontFamily: 'var(--font-sans)' }}>
              <strong className="text-[hsl(var(--ivory)/0.6)]">{virtual_showroom.disclaimerLabel}</strong> {virtual_showroom.disclaimer}
            </p>
          </div>
        </section>
      </main>

      {/* Floating compare bar */}
      <AnimatePresence>
        {compareIds.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-[hsl(var(--navy))] border-t-2 border-[hsl(var(--gold))] px-6 py-4"
          >
            <div className="max-w-[1440px] mx-auto flex items-center gap-4 flex-wrap">
              <p className="text-xs text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>
                <span className="text-[hsl(var(--gold))] font-medium">{compareIds.length}</span> aircraft selected for comparison
              </p>
              <div className="flex flex-wrap gap-2">
                {compareIds.map((id) => {
                  const a = SHOWROOM_AIRCRAFT.find((x) => x.id === id);
                  if (!a) return null;
                  return (
                    <div key={id} className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5" style={{ borderRadius: '1px' }}>
                      <span className="text-[10px] text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {a.manufacturer} {a.model}
                      </span>
                      <button
                        onClick={() => toggleCompare(id)}
                        className="text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--ivory))] transition-colors"
                        aria-label={`Remove ${a.fullName} from comparison`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="ml-auto flex gap-3">
                <button
                  onClick={() => setCompareIds([])}
                  className="text-[10px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--ivory))] transition-colors"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  Clear
                </button>
                <button
                  onClick={() => navigate(comparePath(compareIds))}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[hsl(var(--gold))] text-[hsl(var(--navy))] text-[10px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--ivory))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  Compare Side by Side
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
