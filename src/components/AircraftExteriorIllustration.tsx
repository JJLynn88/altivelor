import { useId } from 'react';
import type { ShowroomAircraft } from '@/lib/showroom-data';
import {
  describeExteriorProfile,
  getExteriorProfile,
  type ExteriorProfile,
} from '@/lib/aircraft-illustration-profiles';

interface Props {
  aircraft: ShowroomAircraft;
  /**
   * full: side profile, top view and configuration notes.
   * compact: side profile with caption.
   * bare: fills its parent (cards, heroes) with a small provenance badge.
   */
  variant?: 'full' | 'compact' | 'bare';
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const f = (value: number) => Math.round(value * 10) / 10;

interface Geometry {
  len: number;
  d: number;
  tc: number;
  nl: number;
  windows: number;
}

function geometry(aircraft: ShowroomAircraft): Geometry {
  const raw = clamp(300 + aircraft.cabinLengthIn * 0.85, 440, 880);
  const len = 620 + ((raw - 440) / 440) * 260;
  return {
    len,
    d: (22 + aircraft.cabinHeightIn * 0.6) * (len / raw),
    tc: len * 0.22,
    nl: len * 0.18,
    windows: clamp(Math.round(aircraft.cabinLengthIn / 34), 4, 20),
  };
}

function rounded(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, h / 2, w / 2);
  return `M${f(x + rr)},${f(y)} H${f(x + w - rr)} Q${f(x + w)},${f(y)} ${f(x + w)},${f(y + rr)} V${f(y + h - rr)} Q${f(x + w)},${f(y + h)} ${f(x + w - rr)},${f(y + h)} H${f(x + rr)} Q${f(x)},${f(y + h)} ${f(x)},${f(y + h - rr)} V${f(y + rr)} Q${f(x)},${f(y)} ${f(x + rr)},${f(y)} Z`;
}

function SideView({ profile, g, id }: { profile: ExteriorProfile; g: Geometry; id: string }) {
  const { len, d, tc, nl } = g;
  const ground = 292;
  const gearH = d * 0.72;
  const cy = ground - gearH - d / 2;
  const x0 = 500 - len / 2 - (profile.power === 'single-turboprop' ? 8 : 0);
  const x1 = x0 + len;
  const top = cy - d / 2;
  const bot = cy + d / 2;
  const jet = profile.power !== 'single-turboprop' && profile.power !== 'twin-turboprop';
  const tipTop = jet ? cy - d * 0.3 : cy - d * 0.08;
  const tipBot = jet ? cy - d * 0.04 : cy + d * 0.12;
  const wx = x1 - nl - len * 0.3;
  const chord = len * (jet ? 0.15 : 0.13);
  const wy = bot - d * 0.06;
  const finH = d * (profile.tail === 'V-tail' ? 0.75 : jet ? 1.0 : 0.9);
  const finTop = top - finH;

  const fuselage = [
    `M${f(x0)},${f(tipTop)}`,
    `C${f(x0 + tc * 0.4)},${f(cy - d * 0.4)} ${f(x0 + tc * 0.75)},${f(top)} ${f(x0 + tc)},${f(top)}`,
    `L${f(x1 - nl)},${f(top)}`,
    `C${f(x1 - nl * 0.5)},${f(top)} ${f(x1 - nl * 0.1)},${f(cy - d * 0.3)} ${f(x1)},${f(cy + d * 0.08)}`,
    `C${f(x1 - nl * 0.1)},${f(cy + d * 0.38)} ${f(x1 - nl * 0.4)},${f(bot)} ${f(x1 - nl)},${f(bot)}`,
    `L${f(x0 + tc * 1.1)},${f(bot)}`,
    `C${f(x0 + tc * 0.6)},${f(bot)} ${f(x0 + tc * 0.25)},${f(cy + d * 0.2)} ${f(x0)},${f(tipBot)} Z`,
  ].join(' ');

  const fin = `M${f(x0 + tc * 1.45)},${f(top + 3)} L${f(x0 + tc * 0.78)},${f(finTop)} L${f(x0 + tc * 0.36)},${f(finTop)} L${f(x0 + tc * 0.05)},${f(tipTop + 2)} Z`;

  const windowStart = x0 + tc * 1.2;
  const windowEnd = x1 - nl * 1.0;
  const step = (windowEnd - windowStart) / g.windows;
  const windows = Array.from({ length: g.windows }, (_, i) => windowStart + step * (i + 0.5));
  const windowW = Math.min(9, step * 0.5);

  const wheel = clamp(d * 0.2, 9, 15);
  const mainGearX = wx - chord * 0.05;
  const noseGearX = x1 - nl * 0.95;

  const pod = (px: number, py: number, pw: number, ph: number) => (
    <g>
      <path d={rounded(px, py, pw, ph, ph * 0.45)} fill={`url(#${id}-metal)`} stroke="hsl(var(--navy-deep))" strokeWidth="1.2" />
      <ellipse cx={px + pw - 1.5} cy={py + ph / 2} rx="2.5" ry={ph * 0.36} fill="hsl(var(--navy-deep))" opacity="0.75" />
      <ellipse cx={px + 2} cy={py + ph / 2} rx="2.2" ry={ph * 0.4} fill="hsl(var(--navy-deep))" opacity="0.45" />
    </g>
  );

  return (
    <svg viewBox="0 0 1000 320" className="h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3efe6" />
          <stop offset="0.55" stopColor="#d8d4ca" />
          <stop offset="1" stopColor="#9aa3ad" />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6e2d8" />
          <stop offset="1" stopColor="#8d96a1" />
        </linearGradient>
        <radialGradient id={`${id}-shadow`}>
          <stop offset="0" stopColor="#000" stopOpacity="0.45" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="500" cy={ground + 3} rx={len * 0.55} ry="9" fill={`url(#${id}-shadow)`} />
      <line x1="40" x2="960" y1={ground} y2={ground} stroke="hsl(var(--gold))" strokeOpacity="0.3" strokeWidth="1" />

      {/* landing gear */}
      <g stroke="#2b3441" strokeWidth="2.4" strokeLinecap="round">
        <line x1={mainGearX} y1={bot - 2} x2={mainGearX} y2={ground - wheel} />
        <line x1={noseGearX} y1={bot - 2} x2={noseGearX} y2={ground - wheel} />
      </g>
      <g fill="#1c232d" stroke="#0e141b" strokeWidth="1">
        <circle cx={mainGearX} cy={ground - wheel} r={wheel} />
        <circle cx={noseGearX} cy={ground - wheel * 0.85} r={wheel * 0.85} />
      </g>

      {/* far-side surfaces */}
      {profile.tail === 'V-tail' && (
        <path d={`M${f(x0 + tc * 1.6)},${f(top + 2)} L${f(x0 + tc * 0.5)},${f(finTop + 6)} L${f(x0 + tc * 0.12)},${f(finTop + 6)} L${f(x0 + tc * 0.05)},${f(tipTop)} Z`} fill="#b9bdc3" stroke="hsl(var(--navy-deep))" strokeWidth="1" opacity="0.75" />
      )}

      {/* fuselage */}
      <path d={fuselage} fill={`url(#${id}-body)`} stroke="hsl(var(--navy-deep))" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M${f(x0 + tc * 1.05)},${f(cy + d * 0.14)} L${f(x1 - nl * 0.55)},${f(cy + d * 0.14)}`} stroke="hsl(var(--gold))" strokeWidth="2.2" opacity="0.9" />
      <path d={`M${f(x1 - nl * 0.78)},${f(top + d * 0.1)} L${f(x1 - nl * 0.3)},${f(cy - d * 0.12)} L${f(x1 - nl * 0.62)},${f(cy - d * 0.12)} L${f(x1 - nl * 0.92)},${f(top + d * 0.1)} Z`} fill="#1d2733" stroke="hsl(var(--navy-deep))" strokeWidth="0.8" />
      {windows.map((wxp) => (
        <rect key={wxp} x={f(wxp - windowW / 2)} y={f(cy - d * 0.2)} width={f(windowW)} height={f(d * 0.15)} rx="2" fill="#1d2733" />
      ))}

      {/* low wing (near side, seen edge-on) */}
      <path d={`M${f(wx + chord * 0.45)},${f(wy - 1)} L${f(wx - chord * 0.75 - profile.sweepDeg * 0.5)},${f(wy + 5)} L${f(wx - chord * 0.55 - profile.sweepDeg * 0.5)},${f(wy + 8)} L${f(wx + chord * 0.2)},${f(wy + 6)} Z`} fill={`url(#${id}-metal)`} stroke="hsl(var(--navy-deep))" strokeWidth="1" />

      {/* power plants */}
      {profile.power === 'twin-turboprop' && (
        <g>
          {pod(wx - chord * 0.9, bot - d * 0.12, len * 0.17, d * 0.3)}
          <ellipse cx={wx - chord * 0.9 - 3} cy={bot + d * 0.03} rx="2.2" ry={d * 0.62} fill="#e8e4da" opacity="0.4" />
          <line x1={wx - chord * 0.9 - 3} x2={wx - chord * 0.9 - 3} y1={bot + d * 0.03 - d * 0.62} y2={bot + d * 0.03 + d * 0.62} stroke="#2b3441" strokeWidth="2.2" />
        </g>
      )}
      {profile.power === 'twin-jet-overwing' && (
        <g>
          <path d={`M${f(wx - chord * 0.2)},${f(wy)} L${f(wx + chord * 0.5)},${f(wy)} L${f(wx + chord * 0.3)},${f(wy - d * 0.14)} L${f(wx - chord * 0.1)},${f(wy - d * 0.14)} Z`} fill="#b9bdc3" stroke="hsl(var(--navy-deep))" strokeWidth="1" />
          {pod(wx - chord * 0.55, cy - d * 0.02, len * 0.14, d * 0.28)}
        </g>
      )}

      {/* empennage */}
      {profile.power === 'trijet-rear' && (
        <path d={rounded(x0 + tc * 0.55, top - d * 0.2, tc * 1.1, d * 0.34, d * 0.15)} fill={`url(#${id}-metal)`} stroke="hsl(var(--navy-deep))" strokeWidth="1.2" />
      )}
      {profile.power === 'single-jet-dorsal' && (
        <path d={`M${f(x0 + tc * 0.4)},${f(top + 2)} C${f(x0 + tc * 0.7)},${f(top - d * 0.34)} ${f(x0 + tc * 1.7)},${f(top - d * 0.34)} ${f(x0 + tc * 2.1)},${f(top + 2)} Z`} fill={`url(#${id}-metal)`} stroke="hsl(var(--navy-deep))" strokeWidth="1.2" />
      )}
      <path d={fin} fill={`url(#${id}-body)`} stroke="hsl(var(--navy-deep))" strokeWidth="1.4" strokeLinejoin="round" />
      {profile.tail === 'T-tail' && (
        <path d={`M${f(x0 - 6)},${f(finTop - 1)} L${f(x0 + tc * 0.95)},${f(finTop - 4)} L${f(x0 + tc * 0.95)},${f(finTop + 2)} L${f(x0 + tc * 0.1)},${f(finTop + 5)} Z`} fill="#c9c5bb" stroke="hsl(var(--navy-deep))" strokeWidth="1.2" />
      )}
      {profile.tail === 'conventional' && (
        <path d={`M${f(x0 - 4)},${f(tipTop + d * 0.04)} L${f(x0 + tc * 1.0)},${f(top + d * 0.18)} L${f(x0 + tc * 1.0)},${f(top + d * 0.26)} L${f(x0 + tc * 0.1)},${f(tipTop + d * 0.14)} Z`} fill="#c9c5bb" stroke="hsl(var(--navy-deep))" strokeWidth="1.2" />
      )}
      {(profile.power === 'twin-jet-rear' || profile.power === 'trijet-rear') && (
        pod(x0 + tc * 0.45, cy - d * 0.44, len * 0.16, d * 0.4)
      )}
      {profile.power === 'single-turboprop' && (
        <g>
          <ellipse cx={x1 + 4} cy={cy + d * 0.08} rx="2.4" ry={d * 0.6} fill="#e8e4da" opacity="0.45" />
          <line x1={x1 + 4} x2={x1 + 4} y1={cy + d * 0.08 - d * 0.6} y2={cy + d * 0.08 + d * 0.6} stroke="#2b3441" strokeWidth="2.4" />
          <ellipse cx={x1 + 1} cy={cy + d * 0.08} rx="5" ry={d * 0.1} fill="#2b3441" />
        </g>
      )}
      {profile.winglets && (
        <path d={`M${f(wx - chord * 0.85 - profile.sweepDeg * 0.5)},${f(wy + 6)} l-3,-${f(d * 0.34)} l7,${f(d * 0.3)} Z`} fill="#c9c5bb" stroke="hsl(var(--navy-deep))" strokeWidth="1" opacity="0.9" />
      )}
    </svg>
  );
}

function Planform({ profile, g, id }: { profile: ExteriorProfile; g: Geometry; id: string }) {
  const span = g.len * profile.spanRatio;
  const s = 480 / Math.max(g.len, span);
  const lenP = g.len * s;
  const half = (span * s) / 2;
  const dP = Math.max(8, g.d * s * 1.05);
  const cx = 260;
  const cy = 180;
  const xT = cx - lenP / 2;
  const xN = cx + lenP / 2;
  const jet = profile.power !== 'single-turboprop' && profile.power !== 'twin-turboprop';
  const rootTE = xN - lenP * 0.2 - lenP * (jet ? 0.18 : 0.27);
  const cr = lenP * (jet ? 0.19 : 0.12);
  const ct = cr * 0.32;
  const rootLE = rootTE + cr;
  const tipOffset = Math.tan((profile.sweepDeg * Math.PI) / 180) * (half - dP / 2);
  const wing = (sign: 1 | -1) =>
    `M${f(rootLE)},${f(cy + sign * dP / 2)} L${f(rootLE - tipOffset)},${f(cy + sign * half)} L${f(rootLE - tipOffset - ct)},${f(cy + sign * half)} L${f(rootTE)},${f(cy + sign * dP / 2)} Z`;
  const stabHalf = half * (jet ? 0.42 : 0.36);
  const stabRoot = xT + lenP * 0.13;
  const stabChord = lenP * 0.08;
  const stab = (sign: 1 | -1) =>
    `M${f(stabRoot + stabChord)},${f(cy + sign * dP * 0.2)} L${f(stabRoot + stabChord * 0.2 - stabHalf * 0.35)},${f(cy + sign * stabHalf)} L${f(stabRoot - stabHalf * 0.35 - stabChord * 0.2)},${f(cy + sign * stabHalf)} L${f(stabRoot)},${f(cy + sign * dP * 0.2)} Z`;
  const fuse = `M${f(xT)},${f(cy - dP * 0.12)} C${f(xT + lenP * 0.12)},${f(cy - dP * 0.2)} ${f(xT + lenP * 0.22)},${f(cy - dP / 2)} ${f(xT + lenP * 0.3)},${f(cy - dP / 2)} L${f(xN - lenP * 0.16)},${f(cy - dP / 2)} C${f(xN - lenP * 0.06)},${f(cy - dP / 2)} ${f(xN - lenP * 0.015)},${f(cy - dP * 0.2)} ${f(xN)},${f(cy)} C${f(xN - lenP * 0.015)},${f(cy + dP * 0.2)} ${f(xN - lenP * 0.06)},${f(cy + dP / 2)} ${f(xN - lenP * 0.16)},${f(cy + dP / 2)} L${f(xT + lenP * 0.3)},${f(cy + dP / 2)} C${f(xT + lenP * 0.22)},${f(cy + dP / 2)} ${f(xT + lenP * 0.12)},${f(cy + dP * 0.2)} ${f(xT)},${f(cy + dP * 0.12)} Z`;
  const nacelleY = half * 0.4;
  const nacelleLen = lenP * 0.14;
  const nacelleW = Math.max(8, dP * 0.5);
  const jetPodW = Math.max(8, dP * 0.42);
  const jetPodLen = lenP * 0.14;

  return (
    <svg viewBox="0 0 520 360" className="h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-pf`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#cfcbc1" />
          <stop offset="0.5" stopColor="#f3efe6" />
          <stop offset="1" stopColor="#cfcbc1" />
        </linearGradient>
      </defs>
      <line x1="10" x2="510" y1={cy} y2={cy} stroke="hsl(var(--gold))" strokeOpacity="0.25" strokeDasharray="4 6" />
      {[1, -1].map((sg) => (
        <g key={sg}>
          <path d={wing(sg as 1 | -1)} fill="#d9d5cb" stroke="hsl(var(--navy-deep))" strokeWidth="1.2" strokeLinejoin="round" />
          <path d={stab(sg as 1 | -1)} fill="#c9c5bb" stroke="hsl(var(--navy-deep))" strokeWidth="1.1" strokeLinejoin="round" />
          {profile.winglets && (
            <line x1={f(rootLE - tipOffset - ct * 0.1)} x2={f(rootLE - tipOffset - ct * 0.9)} y1={f(cy + sg * (half + 1))} y2={f(cy + sg * (half + 1))} stroke="hsl(var(--gold))" strokeWidth="3" strokeLinecap="round" />
          )}
        </g>
      ))}
      {(profile.power === 'twin-turboprop') && [1, -1].map((sg) => (
        <g key={`n${sg}`}>
          <rect x={f(rootLE - tipOffset * 0.4 - nacelleLen * 0.3)} y={f(cy + sg * nacelleY - nacelleW / 2)} width={f(nacelleLen)} height={f(nacelleW)} rx={f(nacelleW / 2)} fill={`url(#${id}-pf)`} stroke="hsl(var(--navy-deep))" strokeWidth="1.1" />
          <line x1={f(rootLE - tipOffset * 0.4 - nacelleLen * 0.3 + nacelleLen + 3)} x2={f(rootLE - tipOffset * 0.4 - nacelleLen * 0.3 + nacelleLen + 3)} y1={f(cy + sg * nacelleY - lenP * 0.07)} y2={f(cy + sg * nacelleY + lenP * 0.07)} stroke="#e8e4da" strokeWidth="2" opacity="0.7" />
        </g>
      ))}
      {profile.power === 'twin-jet-overwing' && [1, -1].map((sg) => (
        <rect key={`o${sg}`} x={f(rootTE + cr * 0.15)} y={f(cy + sg * (dP / 2 + jetPodW * 0.65) - jetPodW / 2)} width={f(jetPodLen)} height={f(jetPodW)} rx={f(jetPodW / 2)} fill="#c9c5bb" stroke="hsl(var(--navy-deep))" strokeWidth="1.1" />
      ))}
      <path d={fuse} fill="#efebe1" stroke="hsl(var(--navy-deep))" strokeWidth="1.5" strokeLinejoin="round" />
      <line x1={f(xT + lenP * 0.3)} x2={f(xN - lenP * 0.16)} y1={cy} y2={cy} stroke="hsl(var(--gold))" strokeWidth="1.6" opacity="0.8" />
      {(profile.power === 'twin-jet-rear' || profile.power === 'trijet-rear') && [1, -1].map((sg) => (
        <rect key={`j${sg}`} x={f(xT + lenP * 0.08)} y={f(cy + sg * (dP / 2 + jetPodW * 0.5) - jetPodW / 2)} width={f(jetPodLen)} height={f(jetPodW)} rx={f(jetPodW / 2)} fill="#c9c5bb" stroke="hsl(var(--navy-deep))" strokeWidth="1.1" />
      ))}
      {(profile.power === 'trijet-rear' || profile.power === 'single-jet-dorsal') && (
        <ellipse cx={f(xT + lenP * 0.17)} cy={cy} rx={f(lenP * 0.07)} ry={f(dP * 0.2)} fill="#b9bdc3" stroke="hsl(var(--navy-deep))" strokeWidth="1" />
      )}
      {profile.power === 'single-turboprop' && (
        <g>
          <line x1={f(xN + 3)} x2={f(xN + 3)} y1={f(cy - lenP * 0.1)} y2={f(cy + lenP * 0.1)} stroke="#e8e4da" strokeWidth="2.2" opacity="0.8" />
          <circle cx={f(xN)} cy={cy} r="3" fill="#2b3441" />
        </g>
      )}
    </svg>
  );
}

export default function AircraftExteriorIllustration({ aircraft, variant = 'full' }: Props) {
  const compact = variant !== 'full';
  const id = useId().replace(/:/g, '');
  const profile = getExteriorProfile(aircraft.id);
  if (!profile) return null;
  const g = geometry(aircraft);
  const traits = describeExteriorProfile(profile);

  if (variant === 'bare') {
    return (
      <div
        role="img"
        aria-label={`Original Altivelor schematic illustration of the ${aircraft.fullName}. Not aircraft photography.`}
        data-showroom-illustration="true"
        data-exterior-illustration={aircraft.id}
        className="relative flex h-full w-full items-center justify-center bg-[linear-gradient(180deg,hsl(var(--navy-deep)),hsl(var(--navy)))] px-3 pt-4"
      >
        <div className="w-full">
          <SideView profile={profile} g={g} id={`${id}b`} />
        </div>
        <span className="absolute left-2 top-2 border border-[hsl(var(--gold)/0.45)] bg-[hsl(var(--navy-deep)/0.9)] px-2 py-1 text-[8px] uppercase tracking-[0.12em] text-[hsl(var(--ivory)/0.85)]" style={{ fontFamily: 'var(--font-sans)' }}>
          Altivelor illustration · not photography
        </span>
      </div>
    );
  }

  return (
    <figure
      className="m-0"
      data-showroom-illustration="true"
      data-exterior-illustration={aircraft.id}
    >
      <div
        role="img"
        aria-label={`Original Altivelor schematic illustration of the ${aircraft.fullName}: side profile${compact ? '' : ' and top view'}. Not aircraft photography.`}
        className="overflow-hidden border border-[hsl(var(--gold)/0.25)] bg-[linear-gradient(180deg,hsl(var(--navy-deep)),hsl(var(--navy)))] p-4 sm:p-6"
        style={{ borderRadius: '2px' }}
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
            {aircraft.fullName} · side profile
          </p>
          <p className="hidden text-[9px] uppercase tracking-[0.14em] text-[hsl(var(--ivory)/0.55)] sm:block" style={{ fontFamily: 'var(--font-sans)' }}>
            Altivelor schematic illustration
          </p>
        </div>
        <SideView profile={profile} g={g} id={`${id}s`} />
        {!compact && (
          <div className="mt-4 grid grid-cols-1 items-center gap-6 border-t border-[hsl(var(--gold)/0.18)] pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <p className="mb-1 text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                Top view
              </p>
              <Planform profile={profile} g={g} id={`${id}p`} />
            </div>
            <div>
              <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                Configuration
              </p>
              <ul className="space-y-2">
                {traits.map((trait) => (
                  <li key={trait} className="flex items-center gap-2 text-sm text-[hsl(var(--ivory)/0.85)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    <span className="h-px w-4 bg-[hsl(var(--gold))]" />
                    {trait}
                  </li>
                ))}
                <li className="flex items-center gap-2 text-sm text-[hsl(var(--ivory)/0.85)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  <span className="h-px w-4 bg-[hsl(var(--gold))]" />
                  {aircraft.typicalSeats} typical seats · {aircraft.maxRangeNm.toLocaleString()} nm published range
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
      <figcaption className="mt-2 text-[10px] italic text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
        Original Altivelor illustration drawn from configuration traits and cabin proportions. Simplified, not to scale, and not aircraft photography.
      </figcaption>
    </figure>
  );
}
