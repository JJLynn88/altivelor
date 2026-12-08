import { useEffect, useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';

const centers: Record<string, [number, number]> = {
  'North America': [-101, 43], 'South America': [-60, -15],
  Europe: [16, 49], 'Middle East': [51, 27], Africa: [18, 3],
  'Asia Pacific': [111, 29], Oceania: [140, -24],
};
const projection = geoNaturalEarth1().scale(114).translate([335, 178]);
const path = geoPath(projection);

export default function CollectionMap({ regions, selected, onSelect }: {
  regions: { name: string | null; count: number }[];
  selected?: string;
  onSelect: (region?: string) => void;
}) {
  const [countries, setCountries] = useState<Topology<{ countries: GeometryCollection }>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void fetch('/data/world-110m.json', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Map unavailable');
      setCountries(await response.json() as Topology<{ countries: GeometryCollection }>);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  const outline = useMemo(() => countries ? path(feature(countries, countries.objects.countries)) : null, [countries]);
  return (
    <section className="mb-6 bg-[hsl(var(--navy))] p-4 text-[hsl(var(--ivory))] md:p-6" aria-labelledby="collection-map-title">
      <h2 id="collection-map-title" className="text-2xl">Browse by region</h2>
      <p className="mt-2 text-sm">Counts reflect the full search. Markers show approximate regions for published listings.</p>
      {failed ? <p className="mt-3 text-sm">Map artwork is unavailable. Choose a region below.</p> : (
        <svg viewBox="0 0 670 356" className="mx-auto block w-full max-w-3xl" aria-hidden="true">
          {outline && <path d={outline} fill="#334050" stroke="#74808d" strokeWidth=".5" />}
          {outline && regions.map(({ name, count }) => {
            const coordinates = name ? centers[name] : undefined;
            const point = coordinates ? projection(coordinates) : null;
            if (!point || !name) return null;
            const [x, y] = point;
            return (
              <g key={name} transform={`translate(${x},${y})`} className="cursor-pointer"
                onClick={() => onSelect(selected === name ? undefined : name)}>
                <circle r="19" fill={selected === name ? '#f5f1e8' : '#b49a72'} />
                <text fill="#0b1523" y="5" textAnchor="middle" fontSize="15" fontWeight="700">{count}</text>
              </g>
            );
          })}
        </svg>
      )}
      <ul className="mt-2 flex flex-wrap items-center gap-2">
        {regions.map(({ name, count }) => (
          <li key={name ?? ''}>{name ? (
            <button type="button" aria-pressed={selected === name}
              className="min-h-11 border border-current px-3 text-sm aria-pressed:bg-[hsl(var(--ivory))] aria-pressed:text-[hsl(var(--navy))]"
              onClick={() => onSelect(selected === name ? undefined : name)}>{name} ({count})</button>
          ) : <span className="px-2 text-sm">Region unavailable ({count})</span>}</li>
        ))}
      </ul>
    </section>
  );
}
