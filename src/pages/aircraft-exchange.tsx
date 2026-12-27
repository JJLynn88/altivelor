import { useState, useEffect, useMemo, Suspense } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, X } from 'lucide-react';
import type { Aircraft, AircraftListResponse, AircraftFilters } from '@/lib/aircraft-types';
import { collectionFilterKeys, collectionFilterLabels, collectionParams, readCollectionFilters } from '@/lib/collection-search';
import { queryDemoListings } from '@/lib/demo-listings';
import { isAcademicDemo } from '@/lib/demo-mode';
import { lazyWithRetry as lazy } from '@/lib/lazy-with-retry';
import { aircraft_exchange } from 'virtual:content';
import AircraftCard from '@/components/AircraftCard';
import AircraftFiltersPanel from '@/components/AircraftFilters';

const action = 'inline-flex min-h-11 items-center justify-center border border-current px-3 text-sm font-semibold aria-pressed:bg-[hsl(var(--navy))] aria-pressed:text-white disabled:opacity-50';
const CollectionMap = lazy(() => import('@/components/CollectionMap'));
const demo = isAcademicDemo();
const storageKey = `altivelor.collection.${demo ? 'demo' : 'public'}`;

function useCollectionStorage<T extends string | number>(key: string, initial: T[], validate: (value: unknown) => value is T) {
  const [values, setValues] = useState(initial);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      if (Array.isArray(saved)) setValues(saved.filter(validate).slice(0, 24));
    } catch {
      // Storage may be unavailable.
    }
  }, [key, validate]);
  return [values, (next: T[]) => {
    setValues(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Keep the current session usable.
    }
  }] as const;
}

const isId = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const isQuery = (value: unknown): value is string => typeof value === 'string' && value.length <= 6500;

export default function AircraftExchangePage() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readCollectionFilters(params), [params]);
  const [data, setData] = useState<AircraftListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [view, setView] = useState<'grid' | 'list' | 'map'>('grid');
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useCollectionStorage<number>(`${storageKey}.aircraft`, [], isId);
  const [searches, setSearches] = useCollectionStorage<string>(`${storageKey}.searches`, [], isQuery);
  const [compareIds, setCompareIds] = useCollectionStorage<number>(`${storageKey}.compare`, [], isId);
  const [notice, setNotice] = useState('');
  const savedIds = savedOnly ? saved.join(',') : '';
  const mapView = view === 'map';

  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    if (savedOnly && !savedIds) {
      setData(null);
      setLoading(false);
      return;
    }
    const query = savedOnly ? { page: '1', limit: '24', ids: savedIds } : filters;
    if (demo) {
      setData(queryDemoListings(query));
      setLoading(false);
      return;
    }
    setLoading(true);
    const apiParams = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => { if (value) apiParams.set(key, value); });
    if (mapView) apiParams.set('regions', 'true');
    void fetch('/api/aircraft?' + apiParams, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Collection request failed');
      const payload = await response.json() as AircraftListResponse;
      if (!Array.isArray(payload.data) || !payload.pagination) throw new Error('Invalid collection response');
      if (!controller.signal.aborted) setData(payload);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [filters, savedOnly, savedIds, retry, mapView]);

  const update = (next: AircraftFilters) => setParams(collectionParams(next));
  const active = collectionFilterKeys.filter(key => filters[key]);
  const savedQuery = collectionParams({ ...filters, page: '1' }).toString();
  const aircraft: Aircraft[] = data?.data ?? [];
  const pagination = data?.pagination;

  function toggleSaved(id: number) {
    const hasId = saved.includes(id);
    if (!hasId && saved.length >= 24) {
      setNotice('Remove a saved aircraft before adding another. This browser can save 24.');
      return;
    }
    setSaved(hasId ? saved.filter(value => value !== id) : [...saved, id]);
    setNotice(hasId ? 'Aircraft removed from saved aircraft.' : 'Aircraft saved in this browser.');
  }

  return (
    <>
      <Helmet>
        <title>The Collection — Altivelor</title>
        <meta name="description" content={aircraft_exchange.subheading} />
      </Helmet>
      <main className="house-home">
        <section className="house-dark pb-10 pt-32 lg:pb-16 lg:pt-40">
          <div className="house-wrap">
            <p className="house-kicker">{aircraft_exchange.eyebrow}</p>
            <h1 className="text-6xl leading-none md:text-8xl">{aircraft_exchange.heading}</h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed md:text-base">{aircraft_exchange.subheading}</p>
            {demo && <p className="mt-4 text-xs text-[#dfc9a8]">{aircraft_exchange.disclaimer}</p>}
            <div className="house-actions">
              <form className="flex w-full max-w-lg" key={filters.search} onSubmit={event => {
                event.preventDefault();
                setSavedOnly(false);
                update({ ...filters, page: '1', search: String(new FormData(event.currentTarget).get('q') ?? '') });
              }}>
                <input type="search" name="q" maxLength={120} defaultValue={filters.search} placeholder={aircraft_exchange.searchPlaceholder}
                  aria-label="Search by aircraft or location" className="min-w-0 flex-1 border border-[#b49a72] bg-transparent px-3 text-sm" />
                <button className="house-button" type="submit">Search</button>
              </form>
              <Link to="/mission-studio" className="house-link">Find your aircraft fit <ArrowRight size={14} /></Link>
            </div>
          </div>
        </section>

        <section className="house-wrap py-8 lg:py-12" aria-label="Aircraft results">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <button className={action} aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)}>Browse</button>
            <button className={action} aria-pressed={savedOnly} onClick={() => { if (mapView) setView('grid'); setSavedOnly(true); }}>Saved aircraft ({saved.length})</button>
            {compareIds.length > 0 && (
              <>
                <Link className={action} to={`/aircraft-exchange/compare?ids=${compareIds.join(',')}`}>Compare ({compareIds.length})</Link>
                <button className="min-h-11 px-2 text-sm underline" onClick={() => setCompareIds([])}>Clear comparison</button>
              </>
            )}
          </div>
          {!savedOnly && (
            <>
              <AircraftFiltersPanel filters={filters} onChange={update} />
              <div className="my-3 flex flex-wrap items-center gap-2">
                {active.map(key => (
                  <button key={key} className={action} onClick={() => update({ ...filters, [key]: undefined, page: '1' })}>
                    {collectionFilterLabels[key]} · {key === 'altivelor_verified' ? 'Verified' : filters[key]}
                    <X className="ml-1 shrink-0" size={14} aria-hidden="true" />
                  </button>
                ))}
                {active.length > 0 && <button className="min-h-11 px-2 text-sm underline" onClick={() => update({ sort: filters.sort })}>Clear filters</button>}
                {savedQuery && !searches.includes(savedQuery) && (
                  <button className={action} onClick={() => {
                    setSearches([savedQuery, ...searches].slice(0, 24));
                    setNotice('Search saved in this browser.');
                  }}>Save search</button>
                )}
              </div>
              {searches.length > 0 && (
                <details className="mb-4 border-b border-[hsl(var(--gold))] pb-2 text-sm">
                  <summary className="cursor-pointer py-2">Saved searches ({searches.length})</summary>
                  <ul>{searches.map(query => {
                    const savedFilters = readCollectionFilters(new URLSearchParams(query));
                    const label = collectionFilterKeys.filter(key => savedFilters[key])
                      .map(key => `${collectionFilterLabels[key]} · ${savedFilters[key]}`).join(', ') || 'All aircraft';
                    return <li key={query} className="flex flex-wrap gap-x-3">
                      <button className="min-h-11 text-left underline" onClick={() => update(savedFilters)}>
                        {label}{savedFilters.sort ? ` · Sort by ${savedFilters.sort}` : ''}
                      </button>
                      <button className="min-h-11 underline" aria-label={`Remove saved search ${label}`}
                        onClick={() => setSearches(searches.filter(value => value !== query))}>Remove</button>
                    </li>;
                  })}</ul>
                </details>
              )}
            </>
          )}

          <p className="sr-only" role="status">{notice}</p>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm">
              {loading ? 'Searching the collection…' : error ? 'Collection unavailable' : `${pagination?.total ?? 0} aircraft`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {!savedOnly && <label className="text-sm">Sort by{' '}
                <select className="min-h-11 border border-current bg-transparent px-2" value={filters.sort ?? 'featured'}
                  onChange={event => update({ ...filters, sort: event.target.value, page: '1' })}>
                  <option value="featured">Featured</option><option value="newest">Newest year</option>
                  <option value="range">Longest range</option><option value="price">Lowest price</option>
                </select>
              </label>}
              <button className={action} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grid</button>
              <button className={action} aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
              {!savedOnly && <button className={action} aria-pressed={mapView} onClick={() => setView('map')}>Map</button>}
            </div>
          </div>

          {!loading && (error ? (
            <div className="py-8">
              <p>The collection could not load. Your search is still available.</p>
              <button className={`${action} mt-3`} onClick={() => setRetry(value => value + 1)}>Try again</button>
            </div>
          ) : aircraft.length === 0 ? (
            <div className="py-8">
              <p>{savedOnly ? 'No saved aircraft are available in the collection.' : active.length ? aircraft_exchange.noResultsText : 'There are no public listings available today.'}</p>
              <Link className="house-link" to="/virtual-showroom">Explore aircraft models in the Showroom <ArrowRight size={14} /></Link>
            </div>
          ) : (
            <>
              {mapView && <Suspense fallback={<p role="status">Loading map…</p>}>
                <CollectionMap regions={data?.regions ?? []} selected={filters.location_region}
                  onSelect={region => update({ ...filters, location_region: region, page: '1' })} />
              </Suspense>}
              <div className={view === 'list' ? 'grid gap-5' : 'grid gap-5 md:grid-cols-2 xl:grid-cols-3'}>
                {aircraft.map(item => (
                  <AircraftCard key={item.id} aircraft={item} compact={view === 'list'}
                    saved={saved.includes(item.id)} onToggleSaved={() => toggleSaved(item.id)}
                    compareIds={compareIds} onToggleCompare={id => setCompareIds(compareIds.includes(id)
                      ? compareIds.filter(value => value !== id) : [...compareIds, id].slice(0, 4))} />
                ))}
              </div>
            </>
          ))}

          {!loading && !error && !savedOnly && pagination && pagination.pages > 1 && (
            <nav aria-label="Results pages" className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm">
              <button className={action} disabled={pagination.page <= 1}
                onClick={() => update({ ...filters, page: String(pagination.page - 1) })}>Previous</button>
              <span>Page {pagination.page} of {pagination.pages}</span>
              <button className={action} disabled={pagination.page >= pagination.pages}
                onClick={() => update({ ...filters, page: String(pagination.page + 1) })}>Next</button>
            </nav>
          )}
        </section>
      </main>
    </>
  );
}
