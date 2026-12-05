import { useMemo, useState } from 'react';
import { aircraftPath } from '@/lib/aircraft-assets';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { Search } from 'lucide-react';
import { allModels, RENDER_LABEL, searchModels, statusCounts, STATUS_LABEL, type CabinClass } from '@/lib/model-catalog';

const CLASSES: CabinClass[] = ['Light', 'Midsize', 'Super Midsize', 'Large Cabin', 'Ultra Long Range', 'Turboprop', 'Airliner VIP'];

export default function AircraftModelsPage() {
  const models = useMemo(() => allModels(), []);
  const [query, setQuery] = useState('');
  const [cabin, setCabin] = useState('');
  const results = useMemo(() => searchModels(models, query).filter((m) => !cabin || m.cabinClass === cabin), [models, query, cabin]);
  const counts = statusCounts(models);

  return (
    <main className="bg-[hsl(var(--ivory))] pt-32 pb-20" style={{ fontFamily: 'var(--font-sans)' }}>
      <Helmet>
        <title>Aircraft model catalog — Altivelor</title>
        <meta name="description" content="Search the Altivelor aircraft model catalog: original concept renderings of business jets and turboprops." />
      </Helmet>
      <div className="mx-auto max-w-[1300px] px-6 lg:px-12">
        <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[hsl(var(--gold))]">Model catalog</p>
        <h1 className="mb-4 text-4xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Every model, one place.</h1>
        <div className="mb-6 h-px w-24 bg-[hsl(var(--gold))]" />
        <p className="max-w-3xl text-sm leading-relaxed text-[hsl(var(--navy)/0.75)]" data-library-summary>
          {models.length} models with original Altivelor concept renderings, growing toward 150. Renderings are illustrations, not photographs of any aircraft, and
          have not been approved for publication ({counts.approved} approved concept renderings, {counts['publish-ready']} publish-ready).
          A catalog entry is not a listing: models in the catalog without a showroom page do not yet have audited specifications, and no entry means an aircraft is for sale.
        </p>

        <div className="mt-8 flex flex-wrap items-end gap-4">
          <div className="min-w-[260px] flex-1">
            <label htmlFor="model-search" className="mb-1 block text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--navy)/0.6)]">Search models</label>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(var(--navy)/0.4)]" aria-hidden="true" />
              <input id="model-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. G550, Challenger, turboprop"
                className="w-full border border-[hsl(var(--gold)/0.4)] bg-white py-2.5 pl-9 pr-3 text-sm text-[hsl(var(--navy))]" />
            </div>
          </div>
          <div>
            <label htmlFor="model-class" className="mb-1 block text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--navy)/0.6)]">Cabin class</label>
            <select id="model-class" value={cabin} onChange={(e) => setCabin(e.target.value)} className="border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2.5 text-sm">
              <option value="">All classes</option>
              {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <p role="status" className="mt-4 text-xs text-[hsl(var(--navy)/0.6)]" data-result-count>{results.length} of {models.length} models</p>

        {results.length === 0 ? (
          <p className="mt-10 text-sm text-[hsl(var(--navy)/0.7)]">No models match. Try a manufacturer name or a shorter query.</p>
        ) : (
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((m) => (
              <li key={m.id} data-model={m.id} className="overflow-hidden border border-[hsl(var(--gold)/0.4)] bg-white">
                <div className="relative aspect-[3/2] bg-[hsl(var(--navy-deep))]">
                  <img src={m.imageUrl} alt={`${m.fullName} concept rendering`} className="h-full w-full object-cover" loading="lazy" width={600} height={400} />
                  <span className="absolute bottom-1.5 left-1.5 bg-black/65 px-1.5 py-0.5 text-[9px] leading-tight text-white">{RENDER_LABEL}</span>
                </div>
                <div className="p-4">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]">{m.cabinClass}</p>
                  <h2 className="mt-1 text-xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>{m.fullName}</h2>
                  <p className="mt-2 text-xs text-[hsl(var(--navy)/0.6)]">{STATUS_LABEL[m.status]}</p>
                  {m.knownDeviations.length > 0 && <p className="mt-1 text-xs text-amber-800">Known rendering deviation: {m.knownDeviations[0]}</p>}
                  {m.showroomId ? (
                    <Link to={aircraftPath(m.showroomId)} className="mt-3 inline-block text-xs uppercase tracking-widest text-[hsl(var(--navy))] underline-offset-4 hover:underline">Explore cabin and specifications →</Link>
                  ) : (
                    <p className="mt-3 text-xs text-[hsl(var(--navy)/0.55)]">Specifications pending independent sourcing.</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
