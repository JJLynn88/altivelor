import { useId } from 'react';
import { formatDimension, type FloorPlanConfig, type ShowroomAircraft } from '@/lib/showroom-data';

interface Props {
  aircraft: ShowroomAircraft;
  config?: FloorPlanConfig;
}

const SERVICE_ZONE = /galley|lavatory|lav\b|crew|baggage|closet/i;

interface Segment {
  label: string;
  service: boolean;
  weight: number;
}

function buildSegments(aircraft: ShowroomAircraft, config?: FloorPlanConfig): Segment[] {
  if (config?.zones && config.zones.length > 0) {
    return config.zones.map((label) => {
      const service = SERVICE_ZONE.test(label);
      return { label, service, weight: service ? 0.6 : /stateroom|suite/i.test(label) ? 1.6 : 1.2 };
    });
  }
  const segments: Segment[] = [{ label: 'Passenger seating', service: false, weight: 6 }];
  if (aircraft.features.standaloneGalley !== 'not-available') segments.unshift({ label: 'Galley', service: true, weight: 0.8 });
  if (aircraft.features.privateLavatory !== 'not-available') segments.push({ label: 'Lavatory', service: true, weight: 0.7 });
  return segments;
}

export default function CabinLayoutSchematic({ aircraft, config }: Props) {
  const id = useId().replace(/:/g, '');
  const lengthIn = aircraft.cabinLengthIn;
  const widthIn = aircraft.cabinWidthIn;
  const scale = Math.min(880 / lengthIn, 230 / widthIn, 2.6);
  const cabinW = lengthIn * scale;
  const cabinH = widthIn * scale;
  const margin = 60;
  const x0 = margin;
  const viewW = Math.round(cabinW + margin * 2);
  const y0 = 70;
  const cy = y0 + cabinH / 2;
  const seats = config?.passengerCount ?? aircraft.typicalSeats;
  const berths = config?.sleepingBerths ?? aircraft.sleepingBerths;

  const segments = buildSegments(aircraft, config);
  const totalWeight = segments.reduce((sum, segment) => sum + segment.weight, 0);
  let cursor = x0;
  const laidOut = segments.map((segment) => {
    const width = (segment.weight / totalWeight) * cabinW;
    const placed = { ...segment, x: cursor, width };
    cursor += width;
    return placed;
  });

  const seatingSegments = laidOut.filter((segment) => !segment.service);
  const seatingWeight = seatingSegments.reduce((sum, segment) => sum + segment.width, 0);
  const seatW = Math.min(26 * scale, 34);
  const seatH = Math.min(22 * scale, cabinH * 0.28);
  const aisle = Math.max((aircraft.aisleWidthIn ?? 0) * scale, 8);

  const seatGlyphs: { x: number; y: number; key: string }[] = [];
  let remaining = seats;
  seatingSegments.forEach((segment, segmentIndex) => {
    const isLast = segmentIndex === seatingSegments.length - 1;
    const share = isLast ? remaining : Math.round((segment.width / seatingWeight) * seats);
    const count = Math.max(0, Math.min(share, remaining));
    remaining -= count;
    const rows = Math.ceil(count / 2);
    for (let row = 0; row < rows; row += 1) {
      const rowX = segment.x + ((row + 0.5) / rows) * segment.width - seatW / 2;
      seatGlyphs.push({ x: rowX, y: cy - aisle / 2 - seatH - 2, key: `${segmentIndex}-${row}-a` });
      if (row * 2 + 1 < count) seatGlyphs.push({ x: rowX, y: cy + aisle / 2 + 2, key: `${segmentIndex}-${row}-b` });
    }
  });

  return (
    <figure className="m-0" data-showroom-illustration="true" data-cabin-layout={aircraft.id}>
      <div
        role="img"
        aria-label={`Original Altivelor schematic cabin layout for the ${aircraft.fullName}${config ? `, ${config.label}` : ''}: ${seats} seats drawn to published cabin dimensions. Not a manufacturer floor plan.`}
        className="overflow-hidden border border-[hsl(var(--gold)/0.25)] bg-[linear-gradient(180deg,hsl(var(--navy-deep)),hsl(var(--navy)))] p-4 sm:p-6"
        style={{ borderRadius: '2px' }}
      >
        <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${viewW} ${Math.round(y0 + cabinH + 64)}`} className="h-auto w-full" style={{ minWidth: viewW > 700 ? 700 : undefined }} aria-hidden="true">
          <defs>
            <clipPath id={`${id}-clip`}>
              <rect x={x0} y={y0} width={cabinW} height={cabinH} rx={Math.min(cabinH / 2, 40)} />
            </clipPath>
            <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ebe6da" />
              <stop offset="1" stopColor="#cfc9ba" />
            </linearGradient>
          </defs>
          <rect x={x0} y={y0} width={cabinW} height={cabinH} rx={Math.min(cabinH / 2, 40)} fill={`url(#${id}-floor)`} stroke="hsl(var(--gold))" strokeWidth="1.5" />
          {laidOut.map((segment, index) => (
            <g key={`${segment.label}-${index}`}>
              {segment.service && (
                <rect x={segment.x + 2} y={y0 + 6} width={segment.width - 4} height={cabinH - 12} rx="4" fill="#b8b2a2" opacity="0.65" clipPath={`url(#${id}-clip)`} />
              )}
              {index > 0 && <line x1={segment.x} x2={segment.x} y1={y0 + 6} y2={y0 + cabinH - 6} stroke="#8d8676" strokeDasharray="3 4" />}
              <text x={segment.x + segment.width / 2} y={y0 - 12} textAnchor="middle" fontSize="12" fill="hsl(var(--ivory))" opacity="0.8" style={{ fontFamily: 'var(--font-sans)', letterSpacing: '0.08em' }}>
                {segment.label.toUpperCase()}
              </text>
            </g>
          ))}
          <line x1={x0 + 6} x2={x0 + cabinW - 6} y1={cy} y2={cy} stroke="#8d8676" strokeDasharray="2 6" opacity="0.7" />
          {seatGlyphs.map((seat) => (
            <rect key={seat.key} x={seat.x} y={seat.y} width={seatW} height={seatH} rx="5" fill="#2b3441" stroke="hsl(var(--navy-deep))" />
          ))}
          <g stroke="hsl(var(--gold))" strokeWidth="1" fill="hsl(var(--gold))">
            <line x1={x0} x2={x0 + cabinW} y1={y0 + cabinH + 28} y2={y0 + cabinH + 28} />
            <line x1={x0} x2={x0} y1={y0 + cabinH + 22} y2={y0 + cabinH + 34} />
            <line x1={x0 + cabinW} x2={x0 + cabinW} y1={y0 + cabinH + 22} y2={y0 + cabinH + 34} />
            <text x={x0 + cabinW / 2} y={y0 + cabinH + 50} textAnchor="middle" fontSize="14" stroke="none" style={{ fontFamily: 'var(--font-sans)' }}>
              Cabin length {formatDimension(lengthIn)} · width {formatDimension(widthIn)}
            </text>
          </g>
        </svg>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-[hsl(var(--ivory)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>
          <span>{seats} seats shown</span>
          {berths ? <span>{berths} sleeping berths</span> : null}
          {aircraft.aisleWidthIn !== null && <span>{aircraft.aisleWidthIn} in aisle width</span>}
          <span>Maximum {aircraft.maxSeats} seats</span>
        </div>
      </div>
      <figcaption className="mt-2 text-[10px] italic text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
        Original Altivelor schematic drawn to the published cabin length and width. Seat positions are illustrative; the actual layout depends on the owner&apos;s specification and the manufacturer&apos;s approved floor plan.
      </figcaption>
    </figure>
  );
}
