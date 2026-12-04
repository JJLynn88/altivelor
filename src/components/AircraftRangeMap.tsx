/**
 * AircraftRangeMap — Altivelor original interactive range visualization.
 * D021 enhanced: zoom/pan, fullscreen, flight duration, screening margin,
 * city search, up to 4 aircraft comparison, Mission Studio + Ownership Intelligence links.
 *
 * GEODESIC ACCURACY: Range rings use D3 geoCircle which produces geodesically
 * correct small circles on the sphere. The Haversine distance function uses
 * Earth radius 3440.065 nm (mean spherical). Both are correct at high latitudes
 * and across the international date line within the Mercator projection's limits.
 *
 * DISCLOSURE: Range rings represent published maximum range under manufacturer
 * ferry/max-fuel assumptions. Operational range with typical passenger payload,
 * weather, and NBAA IFR reserves will be materially lower. Not flight planning.
 */

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  type WheelEvent,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { useNavigate } from 'react-router';
import { geoMercator, geoPath, geoCircle } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import {
  MapPin, Search, X, ChevronDown, ArrowRight, Info,
  ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2,
  Clock, Sliders,
} from 'lucide-react';
import { CITIES, type City } from '@/lib/city-database';
import type { ShowroomAircraft } from '@/lib/showroom-data';

// ── Great-circle distance (Haversine) ────────────────────────────────────────
// Earth radius 3440.065 nm (mean spherical — WGS84 semi-major 3443.918 nm,
// semi-minor 3432.372 nm; mean 3440.065 nm). Correct at all latitudes.
function haversineNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Flight duration estimate ──────────────────────────────────────────────────
// Uses aircraft-specific cruise speed. Adds 30 min for taxi/climb/descent.
// Labeled as estimate — not a flight plan.
function estimateFlightHours(distNm: number, cruiseKtas: number): number {
  const enrouteH = distNm / cruiseKtas;
  return enrouteH + 0.5; // 30 min overhead
}

function fmtDuration(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// ── Ring color tokens ─────────────────────────────────────────────────────────
const RING_COLORS: { stroke: string; fill: string }[] = [
  { stroke: 'hsl(var(--gold))',    fill: 'hsl(var(--gold) / 0.07)' },
  { stroke: 'hsl(var(--chart-1))', fill: 'hsl(var(--chart-1) / 0.07)' },
  { stroke: 'hsl(var(--chart-2))', fill: 'hsl(var(--chart-2) / 0.07)' },
  { stroke: 'hsl(var(--success))', fill: 'hsl(var(--success) / 0.07)' },
];

// ── Unit formatting ───────────────────────────────────────────────────────────
function fmtRange(nm: number, unit: 'nm' | 'km'): string {
  if (unit === 'km') return `${Math.round(nm * 1.852).toLocaleString()} km`;
  return `${nm.toLocaleString()} nm`;
}

// ── City search ───────────────────────────────────────────────────────────────
function searchCities(query: string): City[] {
  if (!query.trim()) return CITIES.slice(0, 12);
  const q = query.toLowerCase();
  return CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.country.toLowerCase().includes(q) ||
      (c.state?.toLowerCase().includes(q) ?? false)
  ).slice(0, 12);
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface AircraftRangeMapProps {
  aircraft: ShowroomAircraft;
  compareAircraft?: ShowroomAircraft[];
  initialCityId?: string;
  className?: string;
}

const MAP_WIDTH = 900;
const MAP_HEIGHT = 480;
const MIN_ZOOM = 0.8;
const MAX_ZOOM = 6;
const ZOOM_STEP = 1.3;

// ── Zoom/pan state ────────────────────────────────────────────────────────────
interface ViewState {
  scale: number;
  tx: number;
  ty: number;
}

export default function AircraftRangeMap({
  aircraft,
  compareAircraft = [],
  initialCityId = 'new-york-ny',
  className = '',
}: AircraftRangeMapProps) {
  const navigate = useNavigate();
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [worldData, setWorldData] = useState<ReturnType<typeof feature> | null>(null);
  const [homeCity, setHomeCity] = useState<City>(
    CITIES.find((c) => c.id === initialCityId) ?? CITIES[1]
  );
  const [citySearch, setCitySearch] = useState('');
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [unit, setUnit] = useState<'nm' | 'km'>('nm');
  const [hoveredCity, setHoveredCity] = useState<{ city: City; distNm: number } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [showDuration, setShowDuration] = useState(false);
  // Screening margin: 0–30% reduction applied to displayed range
  const [marginPct, setMarginPct] = useState(0);
  const [showMarginPanel, setShowMarginPanel] = useState(false);

  // Zoom/pan
  const [view, setView] = useState<ViewState>({ scale: 1, tx: 0, ty: 0 });
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  const allAircraft = useMemo(
    () => [aircraft, ...compareAircraft].slice(0, 4),
    [aircraft, compareAircraft]
  );

  // Effective range after margin
  const effectiveRange = useCallback(
    (ac: ShowroomAircraft) => Math.round(ac.maxRangeNm * (1 - marginPct / 100)),
    [marginPct]
  );

  useEffect(() => {
    fetch('/data/world-110m.json')
      .then((r) => r.json())
      .then((topo: Topology) => {
        const countries = feature(topo, topo.objects['countries'] as GeometryCollection);
        setWorldData(countries);
      })
      .catch(() => {});
  }, []);

  const projection = useMemo(
    () =>
      geoMercator()
        .scale(130)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 1.6])
        .clipExtent([[0, 0], [MAP_WIDTH, MAP_HEIGHT]]),
    []
  );
  const pathGen = useMemo(() => geoPath(projection), [projection]);

  // Range rings — geodesically correct geoCircle on the sphere
  const rangeRings = useMemo(
    () =>
      allAircraft.map((ac) => {
        const nm = effectiveRange(ac);
        // geoCircle radius in degrees: 1 nm = 1/60 degree (exact on a sphere)
        const radiusDeg = nm / 60;
        const circle = geoCircle()
          .center([homeCity.lon, homeCity.lat])
          .radius(radiusDeg)();
        return { aircraft: ac, circle, nm };
      }),
    [allAircraft, homeCity, effectiveRange]
  );

  const citiesInRange = useMemo(
    () =>
      CITIES.map((c) => ({
        city: c,
        distNm: haversineNm(homeCity.lat, homeCity.lon, c.lat, c.lon),
      })).filter(({ distNm }) => distNm <= effectiveRange(aircraft) && distNm > 50),
    [homeCity, aircraft, effectiveRange]
  );

  const homePt = useMemo(
    () => projection([homeCity.lon, homeCity.lat]),
    [projection, homeCity]
  );

  const cityDots = useMemo(
    () =>
      citiesInRange.slice(0, 80).map(({ city, distNm }) => {
        const pt = projection([city.lon, city.lat]);
        return { city, distNm, x: pt?.[0] ?? 0, y: pt?.[1] ?? 0 };
      }),
    [citiesInRange, projection]
  );

  const handleCitySelect = useCallback((city: City) => {
    setHomeCity(city);
    setShowCityPicker(false);
    setCitySearch('');
  }, []);

  const handlePlanMission = useCallback(() => {
    const params = new URLSearchParams({ homeCity: homeCity.id, aircraft: aircraft.id });
    navigate(`/mission-studio?${params.toString()}`);
  }, [navigate, homeCity, aircraft.id]);

  const handleOwnershipIntelligence = useCallback(() => {
    navigate(`/ownership-intelligence?aircraft=${aircraft.id}`);
  }, [navigate, aircraft.id]);

  const searchResults = useMemo(() => searchCities(citySearch), [citySearch]);

  // ── Zoom/pan handlers ─────────────────────────────────────────────────────
  const clampView = useCallback((v: ViewState): ViewState => {
    const maxTx = (MAP_WIDTH * (v.scale - 1)) / 2;
    const maxTy = (MAP_HEIGHT * (v.scale - 1)) / 2;
    return {
      scale: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.scale)),
      tx: Math.min(maxTx, Math.max(-maxTx, v.tx)),
      ty: Math.min(maxTy, Math.max(-maxTy, v.ty)),
    };
  }, []);

  const handleZoomIn = useCallback(() => {
    setView((v) => clampView({ ...v, scale: v.scale * ZOOM_STEP }));
  }, [clampView]);

  const handleZoomOut = useCallback(() => {
    setView((v) => clampView({ ...v, scale: v.scale / ZOOM_STEP }));
  }, [clampView]);

  const handleReset = useCallback(() => {
    setView({ scale: 1, tx: 0, ty: 0 });
  }, []);

  const handleWheel = useCallback(
    (e: WheelEvent<SVGSVGElement>) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      setView((v) => clampView({ ...v, scale: v.scale * factor }));
    },
    [clampView]
  );

  const handleMouseDown = useCallback((e: ReactMouseEvent<SVGSVGElement>) => {
    isPanning.current = true;
    panStart.current = { x: e.clientX, y: e.clientY, tx: 0, ty: 0 };
    setView((v) => {
      panStart.current.tx = v.tx;
      panStart.current.ty = v.ty;
      return v;
    });
  }, []);

  const handleMouseMove = useCallback(
    (e: ReactMouseEvent<SVGSVGElement>) => {
      if (!isPanning.current) return;
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setView((v) =>
        clampView({ ...v, tx: panStart.current.tx + dx, ty: panStart.current.ty + dy })
      );
    },
    [clampView]
  );

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
  }, []);

  // Touch pan
  const handleTouchStart = useCallback((e: ReactTouchEvent<SVGSVGElement>) => {
    if (e.touches.length === 1) {
      isPanning.current = true;
      panStart.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        tx: 0,
        ty: 0,
      };
      setView((v) => {
        panStart.current.tx = v.tx;
        panStart.current.ty = v.ty;
        return v;
      });
    }
  }, []);

  const handleTouchMove = useCallback(
    (e: ReactTouchEvent<SVGSVGElement>) => {
      if (!isPanning.current || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - panStart.current.x;
      const dy = e.touches[0].clientY - panStart.current.y;
      setView((v) =>
        clampView({ ...v, tx: panStart.current.tx + dx, ty: panStart.current.ty + dy })
      );
    },
    [clampView]
  );

  const handleTouchEnd = useCallback(() => {
    isPanning.current = false;
  }, []);

  const mapTransform = `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`;

  return (
    <div
      ref={containerRef}
      className={[
        'bg-[hsl(var(--navy-deep))] border border-[hsl(var(--gold)/0.2)]',
        fullscreen ? 'fixed inset-0 z-50 overflow-auto flex flex-col' : '',
        className,
      ].join(' ')}
      style={{ borderRadius: '2px' }}
    >
      {/* ── Header ── */}
      <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-[hsl(var(--gold)/0.1)]">
        <div>
          <p
            className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-1"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Range Screening
          </p>
          <h3
            className="text-base font-normal text-[hsl(var(--ivory))]"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            {allAircraft.length > 1
              ? `${allAircraft.map((a) => a.model).join(' · ')} — Range Comparison`
              : `${aircraft.fullName} — Range from Home City`}
          </h3>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
          {/* Duration toggle */}
          <button
            onClick={() => setShowDuration((v) => !v)}
            title="Toggle flight duration estimates"
            className={[
              'flex items-center gap-1.5 px-3 py-1.5 text-[8px] tracking-[0.12em] uppercase border transition-colors',
              showDuration
                ? 'bg-[hsl(var(--gold)/0.2)] border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))]'
                : 'border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
            ].join(' ')}
            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
          >
            <Clock className="w-2.5 h-2.5" />
            Duration
          </button>
          {/* Margin panel toggle */}
          <button
            onClick={() => setShowMarginPanel((v) => !v)}
            title="Adjust screening margin"
            className={[
              'flex items-center gap-1.5 px-3 py-1.5 text-[8px] tracking-[0.12em] uppercase border transition-colors',
              marginPct > 0
                ? 'bg-[hsl(var(--gold)/0.2)] border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))]'
                : 'border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
            ].join(' ')}
            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
          >
            <Sliders className="w-2.5 h-2.5" />
            {marginPct > 0 ? `−${marginPct}%` : 'Margin'}
          </button>
          {/* nm / km toggle */}
          <div
            className="flex border border-[hsl(var(--gold)/0.3)]"
            style={{ borderRadius: '1px' }}
          >
            {(['nm', 'km'] as const).map((u) => (
              <button
                key={u}
                onClick={() => setUnit(u)}
                className={[
                  'px-3 py-1.5 text-[8px] tracking-[0.15em] uppercase transition-colors',
                  unit === u
                    ? 'bg-[hsl(var(--gold)/0.2)] text-[hsl(var(--gold))]'
                    : 'text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
                ].join(' ')}
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {u}
              </button>
            ))}
          </div>
          {/* Fullscreen */}
          <button
            onClick={() => setFullscreen((v) => !v)}
            className="p-1.5 text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))] transition-colors"
            title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ── Margin panel ── */}
      {showMarginPanel && (
        <div className="px-6 py-3 border-b border-[hsl(var(--gold)/0.1)] bg-[hsl(var(--navy)/0.4)]">
          <div className="flex items-center gap-4 flex-wrap">
            <p
              className="text-[9px] text-[hsl(var(--ivory)/0.6)]"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              Screening margin — reduce displayed range to approximate operational conditions:
            </p>
            <div className="flex items-center gap-2">
              {[0, 10, 15, 20, 25, 30].map((pct) => (
                <button
                  key={pct}
                  onClick={() => setMarginPct(pct)}
                  className={[
                    'px-2.5 py-1 text-[8px] tracking-[0.1em] uppercase border transition-colors',
                    marginPct === pct
                      ? 'bg-[hsl(var(--gold)/0.2)] border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))]'
                      : 'border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  {pct === 0 ? 'Max' : `−${pct}%`}
                </button>
              ))}
            </div>
            {marginPct > 0 && (
              <p
                className="text-[8px] text-[hsl(var(--gold)/0.6)]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                Showing {fmtRange(effectiveRange(aircraft), unit)} of {fmtRange(aircraft.maxRangeNm, unit)} published max
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── City picker ── */}
      <div className="px-6 py-3 border-b border-[hsl(var(--gold)/0.1)] flex items-center gap-3">
        <MapPin className="w-3.5 h-3.5 text-[hsl(var(--gold)/0.6)] flex-shrink-0" />
        <div className="relative flex-1">
          <button
            onClick={() => setShowCityPicker((v) => !v)}
            className="flex items-center gap-2 text-sm text-[hsl(var(--ivory))] hover:text-[hsl(var(--gold))] transition-colors"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            <span>
              {homeCity.name}
              {homeCity.state ? `, ${homeCity.state}` : ''}
            </span>
            <span className="text-[10px] text-[hsl(var(--ivory)/0.4)]">{homeCity.country}</span>
            <ChevronDown className="w-3 h-3 text-[hsl(var(--ivory)/0.4)]" />
          </button>

          {showCityPicker && (
            <div
              className="absolute top-full left-0 mt-1 w-80 bg-[hsl(var(--navy-deep))] border border-[hsl(var(--gold)/0.3)] shadow-xl z-20"
              style={{ borderRadius: '2px' }}
            >
              <div className="flex items-center gap-2 px-3 py-2 border-b border-[hsl(var(--gold)/0.15)]">
                <Search className="w-3 h-3 text-[hsl(var(--ivory)/0.4)]" />
                <input
                  autoFocus
                  value={citySearch}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setCitySearch(e.target.value)
                  }
                  placeholder="Search cities…"
                  className="flex-1 bg-transparent text-[11px] text-[hsl(var(--ivory))] placeholder-[hsl(var(--ivory)/0.3)] outline-none"
                  style={{ fontFamily: 'var(--font-sans)' }}
                />
                {citySearch && (
                  <button onClick={() => setCitySearch('')}>
                    <X className="w-3 h-3 text-[hsl(var(--ivory)/0.4)]" />
                  </button>
                )}
              </div>
              <div className="max-h-52 overflow-y-auto">
                {searchResults.map((city) => (
                  <button
                    key={city.id}
                    onClick={() => handleCitySelect(city)}
                    className="w-full text-left px-3 py-2 flex items-center justify-between hover:bg-[hsl(var(--gold)/0.08)] transition-colors"
                  >
                    <span
                      className="text-[11px] text-[hsl(var(--ivory))]"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      {city.name}
                      {city.state ? `, ${city.state}` : ''}
                    </span>
                    <span
                      className="text-[9px] text-[hsl(var(--ivory)/0.4)]"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      {city.country}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <span
          className="text-[9px] text-[hsl(var(--ivory)/0.3)]"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {citiesInRange.length} cities within range
        </span>
      </div>

      {/* ── Map ── */}
      <div
        className="relative overflow-hidden"
        style={{ height: fullscreen ? 'calc(100vh - 320px)' : `${MAP_HEIGHT}px` }}
      >
        {/* Zoom controls */}
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1">
          <button
            onClick={handleZoomIn}
            className="w-7 h-7 flex items-center justify-center bg-[hsl(var(--navy-deep)/0.85)] border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.6)] hover:text-[hsl(var(--gold))] transition-colors"
            style={{ borderRadius: '1px' }}
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleZoomOut}
            className="w-7 h-7 flex items-center justify-center bg-[hsl(var(--navy-deep)/0.85)] border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.6)] hover:text-[hsl(var(--gold))] transition-colors"
            style={{ borderRadius: '1px' }}
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleReset}
            className="w-7 h-7 flex items-center justify-center bg-[hsl(var(--navy-deep)/0.85)] border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.6)] hover:text-[hsl(var(--gold))] transition-colors"
            style={{ borderRadius: '1px' }}
            title="Reset view"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {worldData ? (
          <svg
            ref={svgRef}
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="w-full h-full"
            style={{
              background: 'hsl(var(--navy-deep))',
              cursor: isPanning.current ? 'grabbing' : 'grab',
            }}
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <g style={{ transform: mapTransform, transformOrigin: 'center center' }}>
              {/* Countries */}
              {(worldData as { features: GeoJSON.Feature[] }).features.map((f, i) => (
                <path
                  key={i}
                  d={pathGen(f) ?? ''}
                  fill="hsl(var(--navy) / 0.7)"
                  stroke="hsl(var(--navy-border) / 0.3)"
                  strokeWidth={0.4}
                />
              ))}

              {/* Range rings — largest first (back to front) */}
              {[...rangeRings].reverse().map((ring, ri) => {
                const idx = rangeRings.length - 1 - ri;
                const color = RING_COLORS[idx % RING_COLORS.length];
                return (
                  <path
                    key={ring.aircraft.id}
                    d={pathGen(ring.circle) ?? ''}
                    fill={color.fill}
                    stroke={color.stroke}
                    strokeWidth={1.5}
                    strokeDasharray={idx === 0 ? undefined : '4 3'}
                    opacity={0.85}
                  />
                );
              })}

              {/* City dots */}
              {cityDots.map(({ city, distNm, x, y }) => (
                <g
                  key={city.id}
                  onMouseEnter={() => setHoveredCity({ city, distNm })}
                  onMouseLeave={() => setHoveredCity(null)}
                  style={{ cursor: 'pointer' }}
                >
                  <circle cx={x} cy={y} r={5} fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={2}
                    fill={
                      hoveredCity?.city.id === city.id
                        ? 'hsl(var(--ivory))'
                        : 'hsl(var(--gold) / 0.7)'
                    }
                    stroke="hsl(var(--navy-deep))"
                    strokeWidth={0.5}
                  />
                </g>
              ))}

              {/* Home city marker */}
              {homePt && (
                <g>
                  <circle
                    cx={homePt[0]}
                    cy={homePt[1]}
                    r={6}
                    fill="none"
                    stroke="hsl(var(--gold))"
                    strokeWidth={1.5}
                  />
                  <circle cx={homePt[0]} cy={homePt[1]} r={3} fill="hsl(var(--gold))" />
                </g>
              )}

              {/* Hover tooltip */}
              {hoveredCity &&
                (() => {
                  const pt = projection([hoveredCity.city.lon, hoveredCity.city.lat]);
                  if (!pt) return null;
                  const x = pt[0];
                  const y = pt[1];
                  const flipX = x > MAP_WIDTH - 180;
                  const flipY = y > MAP_HEIGHT - 70;
                  const tooltipH = showDuration ? 52 : 40;
                  const tooltipW = 155;
                  return (
                    <g>
                      <rect
                        x={flipX ? x - tooltipW - 4 : x + 8}
                        y={flipY ? y - tooltipH - 4 : y - 4}
                        width={tooltipW}
                        height={tooltipH}
                        fill="hsl(var(--navy-deep))"
                        stroke="hsl(var(--gold) / 0.4)"
                        strokeWidth={0.5}
                        rx={1}
                      />
                      <text
                        x={flipX ? x - tooltipW : x + 12}
                        y={flipY ? y - tooltipH + 14 : y + 14}
                        fill="hsl(var(--ivory))"
                        fontSize={9}
                        fontFamily="var(--font-sans)"
                      >
                        {hoveredCity.city.name}
                        {hoveredCity.city.state ? `, ${hoveredCity.city.state}` : ''}
                      </text>
                      <text
                        x={flipX ? x - tooltipW : x + 12}
                        y={flipY ? y - tooltipH + 26 : y + 26}
                        fill="hsl(var(--gold))"
                        fontSize={8}
                        fontFamily="var(--font-sans)"
                      >
                        {fmtRange(hoveredCity.distNm, unit)} from {homeCity.name}
                      </text>
                      {showDuration && (
                        <text
                          x={flipX ? x - tooltipW : x + 12}
                          y={flipY ? y - tooltipH + 38 : y + 38}
                          fill="hsl(var(--ivory) / 0.5)"
                          fontSize={7.5}
                          fontFamily="var(--font-sans)"
                        >
                          ~{fmtDuration(
                            estimateFlightHours(hoveredCity.distNm, aircraft.maxCruiseSpeedKtas)
                          )} est. ({aircraft.maxCruiseSpeedKtas} ktas)
                        </text>
                      )}
                    </g>
                  );
                })()}
            </g>
          </svg>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <p
              className="text-[10px] text-[hsl(var(--ivory)/0.3)]"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              Loading map…
            </p>
          </div>
        )}
      </div>

      {/* ── Legend ── */}
      <div className="px-6 py-4 border-t border-[hsl(var(--gold)/0.1)] flex flex-wrap items-center gap-4">
        {allAircraft.map((ac, i) => {
          const color = RING_COLORS[i % RING_COLORS.length];
          const nm = effectiveRange(ac);
          return (
            <div key={ac.id} className="flex items-center gap-2">
              <svg width={24} height={8}>
                <line
                  x1={0}
                  y1={4}
                  x2={24}
                  y2={4}
                  stroke={color.stroke}
                  strokeWidth={2}
                  strokeDasharray={i === 0 ? undefined : '4 3'}
                />
              </svg>
              <span
                className="text-[9px] text-[hsl(var(--ivory)/0.7)]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {ac.model} — {fmtRange(nm, unit)}
                {marginPct > 0 && i === 0 && (
                  <span className="text-[hsl(var(--gold)/0.5)] ml-1">
                    (−{marginPct}% margin)
                  </span>
                )}
              </span>
            </div>
          );
        })}
        <div className="flex items-center gap-1.5 ml-auto">
          <div className="w-2 h-2 rounded-full bg-[hsl(var(--gold)/0.7)]" />
          <span
            className="text-[9px] text-[hsl(var(--ivory)/0.5)]"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Cities within range
          </span>
        </div>
      </div>

      {/* ── Disclosure + CTAs ── */}
      <div className="px-6 pb-5 flex flex-col gap-3">
        <div
          className="flex items-start gap-2 p-3 bg-[hsl(var(--navy)/0.3)] border border-[hsl(var(--gold)/0.1)]"
          style={{ borderRadius: '1px' }}
        >
          <Info className="w-3 h-3 text-[hsl(var(--gold)/0.5)] flex-shrink-0 mt-0.5" />
          <p
            className="text-[8px] text-[hsl(var(--ivory)/0.4)] leading-relaxed"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Range rings represent published maximum range under manufacturer ferry or maximum-fuel
            assumptions. Operational range with typical passenger payload, weather, and NBAA IFR
            fuel reserves will be materially lower. Flight duration estimates add 30 minutes for
            taxi, climb, and descent — not a flight plan. This tool is for preliminary city-pair
            screening only. Consult a qualified aviation professional for operational range
            calculations.
          </p>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={handlePlanMission}
              className="inline-flex items-center gap-2 px-4 py-2 text-[9px] tracking-[0.15em] uppercase border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] hover:bg-[hsl(var(--gold)/0.1)] transition-colors"
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              Mission Studio
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              onClick={handleOwnershipIntelligence}
              className="inline-flex items-center gap-2 px-4 py-2 text-[9px] tracking-[0.15em] uppercase border border-[hsl(var(--navy-border)/0.4)] text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--ivory))] hover:border-[hsl(var(--navy-border)/0.7)] transition-colors"
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              Ownership Intelligence
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <p
            className="text-[8px] text-[hsl(var(--ivory)/0.3)]"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Drag to pan · Scroll to zoom
          </p>
        </div>
      </div>
    </div>
  );
}
