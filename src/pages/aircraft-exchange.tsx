import { useState, useEffect, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useSearchParams } from 'react-router';
import { Search, ArrowRight, BarChart2 } from 'lucide-react';
import { motion } from 'motion/react';
import { type Aircraft, type AircraftListResponse, type AircraftFilters } from '@/lib/aircraft-types';
import { queryDemoListings } from '@/lib/demo-listings';
import { isAcademicDemo } from '@/lib/demo-mode';
import { aircraft_exchange } from 'virtual:content';
import AircraftCard from '@/components/AircraftCard';
import AircraftFiltersPanel from '@/components/AircraftFilters';

export default function AircraftExchangePage() {
  const [params] = useSearchParams();
  const initialSearch = params.get('q')?.trim().slice(0, 120) ?? '';
  const [filters, setFilters] = useState<AircraftFilters>({ page: '1', limit: '12', search: initialSearch || undefined });
  const [search, setSearch] = useState(initialSearch);
  const [data, setData] = useState<AircraftListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [compareIds, setCompareIds] = useState<number[]>([]);

  const fetchAircraft = useCallback(async (f: AircraftFilters) => {
    setLoading(true);
    if (isAcademicDemo()) {
      setData(queryDemoListings(f));
      setLoading(false);
      return;
    }
    try {
      const params = new URLSearchParams();
      Object.entries(f).forEach(([k, v]) => { if (v) params.set(k, v); });
      const res = await fetch('/api/aircraft?' + params.toString());
      const json = await res.json() as AircraftListResponse;
      setData(json);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAircraft(filters);
  }, [filters, fetchAircraft]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters(f => ({ ...f, search: search || undefined, page: '1' }));
  };

  const toggleCompare = (id: number) => {
    setCompareIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const aircraft: Aircraft[] = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <>
      <Helmet>
        <title>Aircraft Exchange — Altivelor</title>
        <meta name="description" content="Browse the Altivelor Aircraft Exchange — a global marketplace for new and pre-owned private jets from Gulfstream, Bombardier, Dassault, Embraer, and more." />
        <meta property="og:title" content="Aircraft Exchange — Altivelor" />
        <meta property="og:description" content="Global private aviation marketplace. Search, filter, and compare aircraft from the world's leading manufacturers." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Page header */}
        <section className="bg-[hsl(var(--navy))] pt-32 pb-16">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' as const }}
            >
              <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                {aircraft_exchange.eyebrow}
              </p>
              <h1 className="text-4xl md:text-5xl font-normal text-[hsl(var(--ivory))] mb-4" style={{ fontFamily: 'var(--font-heading)' }}>
                {aircraft_exchange.heading}
              </h1>
              <div className="h-px w-24 bg-[hsl(var(--gold))] mb-5" />
              <p className="text-sm font-light text-[hsl(var(--ivory)/0.6)] max-w-xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                {isAcademicDemo()
                  ? 'Browse synthetic demonstration listings across the model catalog, filter and compare them, and follow a sample enquiry. Nothing here is real inventory.'
                  : aircraft_exchange.subheading}
              </p>
            </motion.div>

            {/* Search bar */}
            <form onSubmit={handleSearch} className="mt-8 flex gap-0 max-w-xl">
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label={aircraft_exchange.searchPlaceholder}
                placeholder={aircraft_exchange.searchPlaceholder}
                className="flex-1 px-4 py-3 text-sm bg-white/10 border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory))] placeholder-[hsl(var(--ivory)/0.4)] focus:outline-none focus:border-[hsl(var(--gold))]"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px 0 0 1px' }}
              />
              <button
                type="submit"
                aria-label="Search aircraft"
                className="px-5 py-3 bg-[hsl(var(--gold))] text-[hsl(var(--navy))] hover:bg-[hsl(var(--ivory))] transition-colors duration-200"
                style={{ borderRadius: '0 1px 1px 0' }}
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            {/* Demo disclaimer */}
            <p className="mt-4 text-[10px] italic text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
              {aircraft_exchange.disclaimer}
            </p>
          </div>
        </section>

        {/* Compare bar */}
        {compareIds.length > 0 && (
          <div className="sticky top-16 lg:top-20 z-30 bg-[hsl(var(--gold))] border-b border-[hsl(var(--navy)/0.2)]">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[hsl(var(--navy))]" />
                <span className="text-xs font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>
                  {compareIds.length} aircraft selected for comparison
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCompareIds([])}
                  className="text-xs text-[hsl(var(--navy)/0.6)] hover:text-[hsl(var(--navy))] transition-colors"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  Clear
                </button>
                <Link
                  to={`/aircraft-exchange/compare?ids=${compareIds.join(',')}`}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-xs tracking-[0.15em] uppercase bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] hover:bg-[hsl(var(--navy)/0.8)] transition-colors"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  Compare <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <section className="bg-[hsl(var(--ivory))] py-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            {/* Filters */}
            <div className="mb-6">
              <AircraftFiltersPanel
                filters={filters}
                onChange={setFilters}
                totalCount={pagination?.total ?? 0}
              />
            </div>

            {/* Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white border border-[hsl(var(--gold)/0.3)] animate-pulse" style={{ borderRadius: '2px' }}>
                    <div className="aspect-video bg-[hsl(var(--muted))]" />
                    <div className="p-5 space-y-3">
                      <div className="h-4 bg-[hsl(var(--muted))] rounded w-2/3" />
                      <div className="h-3 bg-[hsl(var(--muted))] rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : aircraft.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-lg font-normal text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-heading)' }}>
                  {aircraft_exchange.noResultsText}
                </p>
                <button
                  onClick={() => setFilters({ page: '1', limit: '12' })}
                  className="mt-4 text-xs tracking-[0.15em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-0.5"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {aircraft.map(a => (
                  <AircraftCard
                    key={a.id}
                    aircraft={a}
                    compareIds={compareIds}
                    onToggleCompare={toggleCompare}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => setFilters(f => ({ ...f, page: String(p) }))}
                    className={[
                      'w-8 h-8 text-xs transition-all duration-200',
                      p === pagination.page
                        ? 'bg-[hsl(var(--navy))] text-[hsl(var(--ivory))]'
                        : 'border border-[hsl(var(--gold)/0.4)] text-[hsl(var(--navy)/0.6)] hover:border-[hsl(var(--navy))] hover:text-[hsl(var(--navy))]',
                    ].join(' ')}
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
