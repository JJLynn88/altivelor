/**
 * MissionMap — D3 Geo interactive map for Mission Studio.
 *
 * Shares the same Natural Earth TopoJSON + geoMercator foundation as GlobalMap.
 * Shows the user's home city and destination routes live as they build their profile.
 * Supports zoom, pan, reset. Clicking the map selects a destination city.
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
import { AnimatePresence, motion } from 'motion/react';
import { ZoomIn, ZoomOut, RotateCcw, MapPin } from 'lucide-react';
import { geoMercator, geoPath, geoGraticule, geoInterpolate } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { City } from '@/lib/city-database';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ViewState { scale: number; tx: number; ty: number; }

interface MissionMapProps {
  homeCity: City | null;
  destinations: City[];
  onSelectCity?: (city: City) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const W = 960;
const H = 500;
const MIN_SCALE = 1;
const MAX_SCALE = 8;

// ─── Great-circle arc ─────────────────────────────────────────────────────────

function greatCircleArc(
  a: [number, number],
  b: [number, number],
  project: (c: [number, number]) => [number, number] | null,
  steps = 60
): string {
  const interp = geoInterpolate(a, b);
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const [lon, lat] = interp(i / steps);
    const pt = project([lon, lat]);
    if (pt) pts.push(pt);
  }
  if (pts.length < 2) return '';
  return pts.map((p, i) => (i === 0 ? `M${p[0].toFixed(1)},${p[1].toFixed(1)}` : `L${p[0].toFixed(1)},${p[1].toFixed(1)}`)).join(' ');
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MissionMap({ homeCity, destinations, onSelectCity }: MissionMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [topoData, setTopoData] = useState<Topology | null>(null);
  const [view, setView] = useState<ViewState>({ scale: 1, tx: 0, ty: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const touchStart = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const [tooltip, setTooltip] = useState<{ name: string; x: number; y: number } | null>(null);

  useEffect(() => {
    fetch('/data/world-110m.json')
      .then((r) => r.json())
      .then((d: Topology) => setTopoData(d))
      .catch((error: unknown) => {
        console.error('Failed to load world map data:', error);
      });
  }, []);

  // Center on home city when it changes
  useEffect(() => {
    if (!homeCity?.id) return;
    const proj = geoMercator().scale(153).translate([W / 2, H / 2 + 40]);
    const pt = proj([homeCity.lon, homeCity.lat]);
    if (!pt) return;
    setView({ scale: 2, tx: W / 2 - pt[0] * 2, ty: H / 2 - pt[1] * 2 });
  }, [homeCity?.id, homeCity?.lat, homeCity?.lon]);

  const projection = geoMercator().scale(153).translate([W / 2, H / 2 + 40]);
  const pathGen = geoPath(projection);
  const graticule = geoGraticule().step([30, 30]);

  const project = useCallback(
    (c: [number, number]): [number, number] | null => projection(c),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

  const zoomBy = useCallback((factor: number, cx = W / 2, cy = H / 2) => {
    setView((v) => {
      const ns = clampScale(v.scale * factor);
      const r = ns / v.scale;
      return { scale: ns, tx: cx - r * (cx - v.tx), ty: cy - r * (cy - v.ty) };
    });
  }, []);

  const resetView = useCallback(() => setView({ scale: 1, tx: 0, ty: 0 }), []);

  const handleWheel = useCallback((e: WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15,
      ((e.clientX - rect.left) / rect.width) * W,
      ((e.clientY - rect.top) / rect.height) * H);
  }, [zoomBy]);

  const handleMouseDown = useCallback((e: ReactMouseEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setView((v) => { dragStart.current = { x: e.clientX, y: e.clientY, tx: v.tx, ty: v.ty }; return v; });
  }, []);

  const handleMouseMove = useCallback((e: ReactMouseEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStart.current) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (e.clientX - dragStart.current.x) * (W / rect.width);
    const dy = (e.clientY - dragStart.current.y) * (H / rect.height);
    setView((v) => ({ ...v, tx: dragStart.current!.tx + dx, ty: dragStart.current!.ty + dy }));
  }, [isDragging]);

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  const handleTouchStart = useCallback((e: ReactTouchEvent<SVGSVGElement>) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    setView((v) => { touchStart.current = { x: t.clientX, y: t.clientY, tx: v.tx, ty: v.ty }; return v; });
  }, []);

  const handleTouchMove = useCallback((e: ReactTouchEvent<SVGSVGElement>) => {
    if (e.touches.length !== 1 || !touchStart.current) return;
    const t = e.touches[0];
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (t.clientX - touchStart.current.x) * (W / rect.width);
    const dy = (t.clientY - touchStart.current.y) * (H / rect.height);
    setView((v) => ({ ...v, tx: touchStart.current!.tx + dx, ty: touchStart.current!.ty + dy }));
  }, []);

  const countries = topoData
    ? feature(topoData as Topology<{ countries: GeometryCollection }>, topoData.objects['countries'] as GeometryCollection)
    : null;

  const transform = `translate(${view.tx},${view.ty}) scale(${view.scale})`;

  const homePt = homeCity ? project([homeCity.lon, homeCity.lat]) : null;
  const destPts = destinations.map((d) => ({ city: d, pt: project([d.lon, d.lat]) }));

  return (
    <div className="relative w-full h-full" style={{ background: 'hsl(var(--map-ocean))', minHeight: '320px' }}>
      {/* Zoom controls */}
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1">
        {([
          { icon: ZoomIn,    label: 'Zoom in',    action: () => zoomBy(1.5) },
          { icon: ZoomOut,   label: 'Zoom out',   action: () => zoomBy(1 / 1.5) },
          { icon: RotateCcw, label: 'Reset view', action: resetView },
        ] as const).map(({ icon: Icon, label, action }) => (
          <button key={label} onClick={action} aria-label={label}
            className="w-7 h-7 flex items-center justify-center"
            style={{ background: 'hsl(var(--navy-deep) / 0.85)', border: '1px solid hsl(var(--gold) / 0.3)', borderRadius: '2px', color: 'hsl(var(--gold) / 0.8)' }}>
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>

      {/* Empty state hint */}
      {!homeCity && (
        <div className="absolute inset-0 flex items-end justify-center pb-6 pointer-events-none z-10">
          <div className="flex items-center gap-2 px-3 py-2 rounded"
            style={{ background: 'hsl(var(--navy-deep) / 0.8)', border: '1px solid hsl(var(--gold) / 0.2)' }}>
            <MapPin className="w-3.5 h-3.5" style={{ color: 'hsl(var(--gold))' }} />
            <span className="text-[10px] tracking-[0.1em] uppercase" style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory) / 0.6)' }}>
              Select a home city to begin
            </span>
          </div>
        </div>
      )}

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
        aria-label="Mission route map"
      >
        <defs>
          <radialGradient id="missionOcean" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="hsl(var(--map-ocean-mid))" />
            <stop offset="100%" stopColor="hsl(var(--map-ocean))" />
          </radialGradient>
          <filter id="missionHubGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="missionRouteGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <clipPath id="missionClip">
            <rect x="0" y="0" width={W} height={H} />
          </clipPath>
        </defs>

        <rect width={W} height={H} fill="url(#missionOcean)" />

        <g clipPath="url(#missionClip)">
          <g transform={transform}>
            {/* Graticule */}
            <path d={pathGen(graticule()) ?? ''} fill="none"
              stroke="hsl(var(--gold) / 0.05)" strokeWidth={0.5 / view.scale} />

            {/* Countries */}
            {countries && countries.features.map((feat, i) => (
              <path key={i} d={pathGen(feat) ?? ''}
                fill="hsl(var(--map-land))"
                stroke="hsl(var(--gold) / 0.2)"
                strokeWidth={0.6 / view.scale}
                strokeLinejoin="round" />
            ))}

            {/* Route arcs from home to each destination */}
            {homePt && destPts.map(({ city, pt }) => {
              if (!pt) return null;
              const arc = greatCircleArc([homeCity!.lon, homeCity!.lat], [city.lon, city.lat], project);
              if (!arc) return null;
              return (
                <path key={city.id} d={arc} fill="none"
                  stroke="hsl(var(--gold) / 0.55)"
                  strokeWidth={1.2 / view.scale}
                  strokeDasharray={`${4 / view.scale} ${2 / view.scale}`}
                  filter="url(#missionRouteGlow)" />
              );
            })}

            {/* Destination markers */}
            {destPts.map(({ city, pt }) => {
              if (!pt) return null;
              const [x, y] = pt;
              return (
                <g key={city.id}
                  style={{ cursor: 'pointer' }}
                  onClick={(e) => { e.stopPropagation(); onSelectCity?.(city); }}
                  onMouseEnter={() => setTooltip({ name: city.name, x: x * view.scale + view.tx, y: y * view.scale + view.ty })}
                  onMouseLeave={() => setTooltip(null)}>
                  <circle cx={x} cy={y} r={8 / view.scale} fill="none"
                    stroke="hsl(var(--gold) / 0.3)" strokeWidth={0.8 / view.scale} />
                  <circle cx={x} cy={y} r={4 / view.scale}
                    fill="hsl(var(--gold))" filter="url(#missionHubGlow)" />
                  <text x={x} y={y - (8 / view.scale)} textAnchor="middle"
                    fontSize={10 / view.scale}
                    fill="hsl(var(--gold) / 0.8)"
                    fontFamily="Inter, sans-serif"
                    style={{ pointerEvents: 'none', userSelect: 'none' }}>
                    {city.name}
                  </text>
                </g>
              );
            })}

            {/* Home city marker */}
            {homePt && (() => {
              const [x, y] = homePt;
              return (
                <g key="home"
                  onMouseEnter={() => setTooltip({ name: homeCity!.name + ' (home)', x: x * view.scale + view.tx, y: y * view.scale + view.ty })}
                  onMouseLeave={() => setTooltip(null)}>
                  <circle cx={x} cy={y} r={12 / view.scale} fill="none"
                    stroke="hsl(var(--ivory) / 0.4)" strokeWidth={1 / view.scale} />
                  <circle cx={x} cy={y} r={5.5 / view.scale}
                    fill="hsl(var(--ivory))" filter="url(#missionHubGlow)" />
                  <text x={x} y={y - (14 / view.scale)} textAnchor="middle"
                    fontSize={11 / view.scale}
                    fill="hsl(var(--ivory))"
                    fontFamily="Inter, sans-serif"
                    fontWeight="600"
                    style={{ pointerEvents: 'none', userSelect: 'none' }}>
                    {homeCity!.name}
                  </text>
                </g>
              );
            })()}
          </g>
        </g>
      </svg>

      {/* Tooltip */}
      <AnimatePresence>
        {tooltip && (
          <motion.div
            key="tooltip"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute pointer-events-none z-20 px-2 py-1 text-[10px] rounded"
            style={{
              left: tooltip.x + 12,
              top: tooltip.y - 8,
              background: 'hsl(var(--navy-deep) / 0.9)',
              border: '1px solid hsl(var(--gold) / 0.3)',
              color: 'hsl(var(--ivory))',
              fontFamily: 'var(--font-sans)',
              whiteSpace: 'nowrap',
            }}>
            {tooltip.name}
          </motion.div>
        )}
      </AnimatePresence>

      {!topoData && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <p className="text-[10px] tracking-[0.2em] uppercase"
            style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--gold) / 0.4)' }}>
            Loading map…
          </p>
        </div>
      )}
    </div>
  );
}
