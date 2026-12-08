/**
 * GlobalMap — D3 Geo + Natural Earth TopoJSON world map.
 *
 * Geographic data: Natural Earth 1:110m via world-atlas@2 (public domain).
 * Projection: Natural Earth, fitted to the complete world outline.
 * All hub coordinates are WGS84 decimal degrees.
 * Route arcs use d3-geo great-circle interpolation.
 *
 * Features:
 *  - Zoom & pan (wheel + drag + touch)
 *  - Click hub → info panel with Mission Studio deep-link
 *  - Responsive: fills container width, fixed aspect ratio
 *  - No paid mapping API required
 */

import {
  useState,
  useCallback,
  useEffect,
  useRef,
  type WheelEvent,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Globe, Plane, Route, X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import {
  geoNaturalEarth1,
  geoPath,
  geoGraticule,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Hub {
  id: string;
  name: string;
  country: string;
  region: string;
  lat: number;
  lon: number;
  major?: boolean;
}

interface ViewState {
  scale: number;
  tx: number;
  ty: number;
}

// ─── Hubs ─────────────────────────────────────────────────────────────────────

const HUBS: Hub[] = [
  { id: 'nashville',    name: 'Nashville',     country: 'United States',  region: 'North America',  lat: 36.163,  lon: -86.782 },
  { id: 'new-york',     name: 'New York',       country: 'United States',  region: 'North America',  lat: 40.713,  lon: -74.006, major: true },
  { id: 'miami',        name: 'Miami',          country: 'United States',  region: 'North America',  lat: 25.762,  lon: -80.192, major: true },
  { id: 'los-angeles',  name: 'Los Angeles',    country: 'United States',  region: 'North America',  lat: 34.052,  lon: -118.244, major: true },
  { id: 'dallas',       name: 'Dallas',         country: 'United States',  region: 'North America',  lat: 32.776,  lon: -96.797 },
  { id: 'chicago',      name: 'Chicago',        country: 'United States',  region: 'North America',  lat: 41.878,  lon: -87.630 },
  { id: 'toronto',      name: 'Toronto',        country: 'Canada',         region: 'North America',  lat: 43.651,  lon: -79.347 },
  { id: 'mexico-city',  name: 'Mexico City',    country: 'Mexico',         region: 'North America',  lat: 19.433,  lon: -99.133 },
  { id: 'nassau',       name: 'Nassau',         country: 'Bahamas',        region: 'Caribbean',      lat: 25.048,  lon: -77.353 },
  { id: 'san-juan',     name: 'San Juan',       country: 'Puerto Rico',    region: 'Caribbean',      lat: 18.466,  lon: -66.106 },
  { id: 'panama-city',  name: 'Panama City',    country: 'Panama',         region: 'Latin America',  lat: 8.994,   lon: -79.519 },
  { id: 'bogota',       name: 'Bogotá',         country: 'Colombia',       region: 'Latin America',  lat: 4.711,   lon: -74.073 },
  { id: 'sao-paulo',    name: 'São Paulo',      country: 'Brazil',         region: 'Latin America',  lat: -23.551, lon: -46.633, major: true },
  { id: 'buenos-aires', name: 'Buenos Aires',   country: 'Argentina',      region: 'Latin America',  lat: -34.603, lon: -58.382 },
  { id: 'london',       name: 'London',         country: 'United Kingdom', region: 'Europe',         lat: 51.507,  lon: -0.128,  major: true },
  { id: 'paris',        name: 'Paris',          country: 'France',         region: 'Europe',         lat: 48.857,  lon: 2.352,   major: true },
  { id: 'geneva',       name: 'Geneva',         country: 'Switzerland',    region: 'Europe',         lat: 46.204,  lon: 6.143,   major: true },
  { id: 'nice',         name: 'Nice',           country: 'France',         region: 'Europe',         lat: 43.710,  lon: 7.262 },
  { id: 'frankfurt',    name: 'Frankfurt',      country: 'Germany',        region: 'Europe',         lat: 50.110,  lon: 8.682 },
  { id: 'rome',         name: 'Rome',           country: 'Italy',          region: 'Europe',         lat: 41.902,  lon: 12.496 },
  { id: 'madrid',       name: 'Madrid',         country: 'Spain',          region: 'Europe',         lat: 40.416,  lon: -3.703 },
  { id: 'dubai',        name: 'Dubai',          country: 'UAE',            region: 'Middle East',    lat: 25.205,  lon: 55.271,  major: true },
  { id: 'abu-dhabi',    name: 'Abu Dhabi',      country: 'UAE',            region: 'Middle East',    lat: 24.453,  lon: 54.377 },
  { id: 'doha',         name: 'Doha',           country: 'Qatar',          region: 'Middle East',    lat: 25.286,  lon: 51.533 },
  { id: 'riyadh',       name: 'Riyadh',         country: 'Saudi Arabia',   region: 'Middle East',    lat: 24.688,  lon: 46.722 },
  { id: 'singapore',    name: 'Singapore',      country: 'Singapore',      region: 'Asia',           lat: 1.352,   lon: 103.820, major: true },
  { id: 'hong-kong',    name: 'Hong Kong',      country: 'Hong Kong',      region: 'Asia',           lat: 22.319,  lon: 114.169, major: true },
  { id: 'tokyo',        name: 'Tokyo',          country: 'Japan',          region: 'Asia',           lat: 35.676,  lon: 139.650, major: true },
  { id: 'seoul',        name: 'Seoul',          country: 'South Korea',    region: 'Asia',           lat: 37.566,  lon: 126.978 },
  { id: 'mumbai',       name: 'Mumbai',         country: 'India',          region: 'Asia',           lat: 19.076,  lon: 72.878 },
  { id: 'johannesburg', name: 'Johannesburg',   country: 'South Africa',   region: 'Africa',         lat: -26.204, lon: 28.047 },
  { id: 'cape-town',    name: 'Cape Town',      country: 'South Africa',   region: 'Africa',         lat: -33.925, lon: 18.424 },
  { id: 'sydney',       name: 'Sydney',         country: 'Australia',      region: 'Oceania',        lat: -33.869, lon: 151.209, major: true },
  { id: 'melbourne',    name: 'Melbourne',      country: 'Australia',      region: 'Oceania',        lat: -37.814, lon: 144.963 },
];

const hubIndex: Record<string, Hub> = Object.fromEntries(HUBS.map((h) => [h.id, h]));

const CONNECTIONS: [string, string][] = [
  ['new-york', 'london'], ['miami', 'london'], ['new-york', 'paris'],
  ['los-angeles', 'london'], ['new-york', 'miami'], ['new-york', 'nashville'],
  ['new-york', 'chicago'], ['new-york', 'los-angeles'], ['los-angeles', 'miami'],
  ['dallas', 'new-york'], ['toronto', 'new-york'],
  ['miami', 'nassau'], ['miami', 'san-juan'], ['miami', 'panama-city'],
  ['miami', 'bogota'], ['miami', 'sao-paulo'], ['sao-paulo', 'buenos-aires'],
  ['new-york', 'sao-paulo'],
  ['london', 'paris'], ['london', 'geneva'], ['london', 'frankfurt'],
  ['london', 'madrid'], ['paris', 'geneva'], ['paris', 'nice'],
  ['paris', 'rome'], ['geneva', 'nice'],
  ['london', 'dubai'], ['paris', 'dubai'], ['geneva', 'dubai'],
  ['frankfurt', 'dubai'],
  ['dubai', 'abu-dhabi'], ['dubai', 'doha'], ['dubai', 'riyadh'],
  ['dubai', 'singapore'], ['dubai', 'mumbai'], ['dubai', 'hong-kong'],
  ['singapore', 'hong-kong'], ['hong-kong', 'tokyo'], ['hong-kong', 'seoul'],
  ['tokyo', 'seoul'], ['singapore', 'mumbai'],
  ['tokyo', 'sydney'], ['singapore', 'sydney'], ['sydney', 'melbourne'],
  ['dubai', 'johannesburg'], ['london', 'johannesburg'],
  ['johannesburg', 'cape-town'],
  ['los-angeles', 'tokyo'], ['los-angeles', 'hong-kong'], ['los-angeles', 'sydney'],
  ['dallas', 'mexico-city'], ['miami', 'mexico-city'],
];

// The projection stream clips great-circle routes at the antimeridian.
const W = 960;
const H = 500;
const MIN_SCALE = 1;
const MAX_SCALE = 8;
const projection = geoNaturalEarth1().fitExtent([[8, 8], [W - 8, H - 8]], { type: 'Sphere' });
const pathGen = geoPath(projection);
const graticule = geoGraticule().step([30, 30]);
const routePaths = CONNECTIONS.map(([aId, bId]) => {
  const a = hubIndex[aId];
  const b = hubIndex[bId];
  return { id: `${aId}-${bId}`, path: pathGen({ type: 'LineString', coordinates: [[a.lon, a.lat], [b.lon, b.lat]] }) };
});

function mapPoint(svg: SVGSVGElement | null, x: number, y: number) {
  const matrix = svg?.getScreenCTM();
  return matrix ? new DOMPoint(x, y).matrixTransform(matrix.inverse()) : null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function GlobalMap() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [topoData, setTopoData] = useState<Topology | null>(null);
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [view, setView] = useState<ViewState>({ scale: 1, tx: 0, ty: 0 });
  const [selected, setSelected] = useState<Hub | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/data/world-110m.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Base map unavailable');
        return response.json();
      })
      .then((data: Topology) => {
        if (!data.objects?.countries) throw new Error('Base map unavailable');
        if (!controller.signal.aborted) setTopoData(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setMapUnavailable(true);
      });
    return () => controller.abort();
  }, []);

  const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

  const zoomBy = useCallback((factor: number, cx = W / 2, cy = H / 2) => {
    setView((v) => {
      const newScale = clampScale(v.scale * factor);
      const ratio = newScale / v.scale;
      return { scale: newScale, tx: cx - ratio * (cx - v.tx), ty: cy - ratio * (cy - v.ty) };
    });
  }, []);

  const resetView = useCallback(() => {
    setView({ scale: 1, tx: 0, ty: 0 });
    setSelected(null);
  }, []);

  const handleWheel = useCallback(
    (e: WheelEvent<SVGSVGElement>) => {
      e.preventDefault();
      const point = mapPoint(svgRef.current, e.clientX, e.clientY);
      if (point) zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, point.x, point.y);
    },
    [zoomBy]
  );

  const handleMouseDown = useCallback((e: ReactMouseEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const point = mapPoint(svgRef.current, e.clientX, e.clientY);
    if (!point) return;
    setIsDragging(true);
    setView((v) => {
      dragStart.current = { x: point.x, y: point.y, tx: v.tx, ty: v.ty };
      return v;
    });
  }, []);

  const handleMouseMove = useCallback(
    (e: ReactMouseEvent<SVGSVGElement>) => {
      if (!isDragging || !dragStart.current) return;
      const point = mapPoint(svgRef.current, e.clientX, e.clientY);
      const start = dragStart.current;
      if (!point) return;
      setView((v) => ({ ...v, tx: start.tx + point.x - start.x, ty: start.ty + point.y - start.y }));
    },
    [isDragging]
  );

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  const touchStart = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  const handleTouchStart = useCallback((e: ReactTouchEvent<SVGSVGElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const point = mapPoint(svgRef.current, t.clientX, t.clientY);
    if (!point) return;
    setView((v) => {
      touchStart.current = { x: point.x, y: point.y, tx: v.tx, ty: v.ty };
      return v;
    });
  }, []);

  const handleTouchMove = useCallback((e: ReactTouchEvent<SVGSVGElement>) => {
    if (e.touches.length !== 1 || !touchStart.current) return;
    const t = e.touches[0];
    const point = mapPoint(svgRef.current, t.clientX, t.clientY);
    const start = touchStart.current;
    if (!point) return;
    setView((v) => ({ ...v, tx: start.tx + point.x - start.x, ty: start.ty + point.y - start.y }));
  }, []);

  const countries = topoData
    ? feature(
        topoData as Topology<{ countries: GeometryCollection }>,
        topoData.objects['countries'] as GeometryCollection
      )
    : null;

  const transform = `translate(${view.tx},${view.ty}) scale(${view.scale})`;

  const showLabel = (hub: Hub) => hub.major || view.scale >= 2.5;

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 grow gap-1 text-sm sm:max-w-xs">
          Starting city
          <select
            className="min-h-11 w-full border border-white/30 bg-[hsl(var(--navy))] px-3 text-[hsl(var(--ivory))]"
            value={selected?.id ?? ''}
            onChange={(event) => setSelected(HUBS.find((hub) => hub.id === event.target.value) ?? null)}
          >
            <option value="">Choose a city</option>
            {HUBS.map((hub) => <option key={hub.id} value={hub.id}>{hub.name}, {hub.country}</option>)}
          </select>
        </label>
        {selected && <Link to={`/mission-studio?from=${encodeURIComponent(selected.name)}`} className="house-link">Continue to Mission Studio</Link>}
      </div>
      <div className="relative">
      <div
        className="relative aspect-[960/500] w-full overflow-hidden md:aspect-[16/7]"
        style={{
          background: 'hsl(var(--map-ocean))',
          border: '1px solid hsl(var(--gold) / 0.2)',
          borderRadius: '2px',
        }}
      >
        {/* Zoom controls */}
        <div className="absolute right-2 top-2 z-10 flex gap-1 md:right-3 md:top-3 md:flex-col">
          {(
            [
              { icon: ZoomIn,    label: 'Zoom in',    action: () => zoomBy(1.5) },
              { icon: ZoomOut,   label: 'Zoom out',   action: () => zoomBy(1 / 1.5) },
              { icon: RotateCcw, label: 'Reset view', action: resetView },
            ] as const
          ).map(({ icon: Icon, label, action }) => (
            <button
              key={label}
              onClick={action}
              aria-label={label}
              className="size-11 flex items-center justify-center"
              style={{
                background: 'hsl(var(--navy-deep) / 0.85)',
                border: '1px solid hsl(var(--gold) / 0.3)',
                borderRadius: '2px',
                color: 'hsl(var(--gold) / 0.8)',
              }}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="xMidYMid meet"
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUp}
          role="img"
          aria-label="Altivelor global aviation network map"
        >
          <defs>
            <radialGradient id="oceanGrad" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="hsl(var(--map-ocean-mid))" />
              <stop offset="100%" stopColor="hsl(var(--map-ocean))" />
            </radialGradient>
            <filter id="hubGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <clipPath id="mapClip">
              <rect x="0" y="0" width={W} height={H} />
            </clipPath>
          </defs>

          <rect width={W} height={H} fill="url(#oceanGrad)" />

          <g clipPath="url(#mapClip)">
            <g transform={transform}>
              {/* Graticule */}
              <path
                d={pathGen(graticule()) ?? ''}
                fill="none"
                stroke="hsl(var(--gold) / 0.06)"
                strokeWidth={0.5 / view.scale}
              />

              {/* Countries */}
              {countries &&
                countries.features.map((feat, i) => (
                  <path
                    key={i}
                    d={pathGen(feat) ?? ''}
                    fill="hsl(var(--map-land))"
                    stroke="hsl(var(--gold) / 0.22)"
                    strokeWidth={0.6 / view.scale}
                    strokeLinejoin="round"
                  />
                ))}

              {/* Route arcs */}
              {routePaths.map(({ id, path }) => path && (
                <path
                  key={id}
                  data-route={id}
                  d={path}
                  fill="none"
                  stroke="hsl(var(--gold) / 0.3)"
                  strokeWidth={0.8 / view.scale}
                  filter="url(#routeGlow)"
                />
              ))}

              {/* Hub markers */}
              {HUBS.map((hub) => {
                const pt = projection([hub.lon, hub.lat]);
                if (!pt) return null;
                const [x, y] = pt;
                const isActive = selected?.id === hub.id;
                const r = (hub.major ? 4.5 : 3) / view.scale;
                const pulseR = (hub.major ? 9 : 6) / view.scale;
                return (
                  <g
                    key={hub.id}
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => { e.stopPropagation(); setSelected((prev) => (prev?.id === hub.id ? null : hub)); }}
                    role="button"
                    aria-label={`${hub.name}, ${hub.country}`}
                  >
                    <circle cx={x} cy={y} r={pulseR} fill="none"
                      stroke={isActive ? 'hsl(var(--gold) / 0.5)' : 'hsl(var(--gold) / 0.15)'}
                      strokeWidth={0.8 / view.scale}
                    />
                    <circle cx={x} cy={y} r={r}
                      fill={isActive ? 'hsl(var(--gold))' : 'hsl(var(--gold) / 0.8)'}
                      filter="url(#hubGlow)"
                    />
                    {showLabel(hub) && (
                      <text
                        x={x} y={y - (r + 4 / view.scale)}
                        textAnchor="middle"
                        fontSize={10 / view.scale}
                        fill={isActive ? 'hsl(var(--gold))' : 'hsl(var(--gold) / 0.65)'}
                      fontFamily="var(--font-sans)"
                        style={{ pointerEvents: 'none', userSelect: 'none' }}
                      >
                        {hub.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </g>
        </svg>

        {!topoData && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-[10px] tracking-[0.2em] uppercase"
              style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--gold) / 0.4)' }}>
              {mapUnavailable ? 'Map outlines unavailable. Choose a city above to start a mission.' : 'Loading map…'}
            </p>
          </div>
        )}
      </div>

        {/* City info panel */}
        <AnimatePresence>
          {selected && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18 }}
              className="relative mt-3 md:absolute md:bottom-4 md:right-4 md:mt-0 md:w-72"
              style={{
                background: 'hsl(var(--navy-deep) / 0.97)',
                border: '1px solid hsl(var(--gold) / 0.35)',
                borderRadius: '2px',
                backdropFilter: 'blur(10px)',
              }}
            >
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-[9px] tracking-[0.2em] uppercase mb-0.5"
                      style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--gold))' }}>
                      {selected.region}
                    </p>
                    <h3 className="text-lg font-normal"
                      style={{ fontFamily: 'var(--font-heading)', color: 'hsl(var(--ivory))' }}>
                      {selected.name}
                    </h3>
                    <p className="text-xs"
                      style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory) / 0.5)' }}>
                      {selected.country}
                    </p>
                  </div>
                  <button onClick={() => setSelected(null)} className="mt-1"
                    style={{ color: 'hsl(var(--ivory) / 0.4)' }} aria-label="Close city details">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="h-px mb-3" style={{ background: 'hsl(var(--gold) / 0.2)' }} />
                <div className="space-y-2.5">
                  <Link to="/virtual-showroom"
                    className="flex items-center gap-2 text-[10px] tracking-[0.1em] uppercase"
                    style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory) / 0.65)' }}>
                    <Plane className="w-3 h-3 flex-shrink-0" />
                    Explore aircraft in this region
                  </Link>
                  <Link to={`/mission-studio?from=${encodeURIComponent(selected.name)}`}
                    className="flex items-center gap-2 text-[10px] tracking-[0.1em] uppercase"
                    style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory) / 0.65)' }}>
                    <Route className="w-3 h-3 flex-shrink-0" />
                    Plan a mission from {selected.name}
                  </Link>
                  <Link to="/charter-network"
                    className="flex items-center gap-2 text-[10px] tracking-[0.1em] uppercase"
                    style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory) / 0.65)' }}>
                    <Globe className="w-3 h-3 flex-shrink-0" />
                    Explore charter options
                  </Link>
                </div>
                <p className="mt-3 text-[8px] italic"
                  style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory) / 0.25)' }}>
                  Illustrative aviation connections. Live operator data pending.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* CTA row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-px mt-px"
        style={{ background: 'hsl(var(--gold) / 0.2)' }}>
        {(
          [
            { icon: Globe,  label: 'Explore the Global Network', to: '/virtual-showroom' },
            { icon: Plane,  label: 'Discover aircraft',          to: '/virtual-showroom' },
            { icon: Route,  label: 'Plan your mission',          to: '/mission-studio'   },
          ] as const
        ).map(({ icon: Icon, label, to }) => (
          <Link key={label} to={to}
            className="flex flex-col items-center gap-2 py-4 px-6 transition-colors group"
            style={{ background: 'hsl(var(--navy-deep))' }}>
            <Icon className="w-5 h-5" style={{ color: 'hsl(var(--gold) / 0.7)' }} />
            <span className="text-[10px] tracking-[0.15em] uppercase"
              style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory) / 0.6)' }}>
              {label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
