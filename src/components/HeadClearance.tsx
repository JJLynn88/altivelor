import { useState } from 'react';
import { clearance, formatInches, MAX_HEIGHT_IN, MIN_HEIGHT_IN, SEAT_HEIGHT_IN, SITTING_HEIGHT_RATIO } from '@/lib/head-clearance';

type Pose = 'standing' | 'seated';

/**
 * Cabin cross-section with a to-scale person. Proportions follow average anthropometric ratios (head ~ 13% of stature,
 * shoulder breadth ~ 25%, sitting height ~ 52%). The cabin is drawn at its audited width and height; clearance is
 * reported for the aisle centreline. Indicative only: not a manufacturer fit statement.
 */
export default function HeadClearance({ cabinHeightIn, cabinWidthIn, aircraftName }: { cabinHeightIn: number; cabinWidthIn: number; aircraftName: string }) {
  const [height, setHeight] = useState(70);
  const [pose, setPose] = useState<Pose>('standing');
  const c = clearance(cabinHeightIn, height);
  const effective: Pose = pose === 'standing' && !c.canStand ? 'seated' : pose;

  const pad = 14;
  const vbW = cabinWidthIn + pad * 2;
  const vbH = cabinHeightIn + pad * 2 + 12;
  const fs = Math.max(3.4, vbW / 30);
  const floor = cabinHeightIn + pad;
  const cx = vbW / 2;
  const s = height;
  const headH = s * 0.13;
  const shoulder = s * 0.25;
  const fig = '#e9d9b4';

  const clearanceIn = effective === 'standing' ? c.standingIn : c.seatedIn;
  const headTop = effective === 'standing' ? s : SEAT_HEIGHT_IN + s * SITTING_HEIGHT_RATIO;
  const status = effective === 'standing'
    ? (c.canStand ? `${formatInches(c.standingIn)} of headroom when standing at the aisle centreline` : `Cannot stand upright: this person is ${formatInches(-c.standingIn)} taller than the cabin`)
    : (c.seatedIn >= 0 ? `${formatInches(c.seatedIn)} of head clearance when seated (estimated)` : 'Estimated seated head clearance is negative');

  const standing = (
    <g>
      <ellipse cx={cx} cy={floor - s + headH / 2} rx={headH * 0.42} ry={headH / 2} fill={fig} />
      <rect x={cx - headH * 0.16} y={floor - s + headH * 0.92} width={headH * 0.32} height={s * 0.045} rx={2} fill={fig} />
      <path d={`M ${cx - shoulder / 2} ${floor - s * 0.82} Q ${cx} ${floor - s * 0.86} ${cx + shoulder / 2} ${floor - s * 0.82} L ${cx + shoulder * 0.36} ${floor - s * 0.5} L ${cx - shoulder * 0.36} ${floor - s * 0.5} Z`} fill="#b99a63" />
      <rect x={cx - shoulder / 2 - s * 0.045} y={floor - s * 0.82} width={s * 0.05} height={s * 0.34} rx={s * 0.02} fill={fig} />
      <rect x={cx + shoulder / 2 - s * 0.005} y={floor - s * 0.82} width={s * 0.05} height={s * 0.34} rx={s * 0.02} fill={fig} />
      <rect x={cx - shoulder * 0.36} y={floor - s * 0.5} width={shoulder * 0.34} height={s * 0.5} rx={3} fill="#33475b" />
      <rect x={cx + shoulder * 0.02} y={floor - s * 0.5} width={shoulder * 0.34} height={s * 0.5} rx={3} fill="#33475b" />
    </g>
  );
  const seatTop = floor - SEAT_HEIGHT_IN;
  const sit = s * SITTING_HEIGHT_RATIO;
  const seated = (
    <g>
      <rect x={cx - 11} y={seatTop} width={22} height={SEAT_HEIGHT_IN} rx={3} fill="#4a5d70" />
      <ellipse cx={cx} cy={seatTop - sit + headH / 2} rx={headH * 0.42} ry={headH / 2} fill={fig} />
      <rect x={cx - headH * 0.16} y={seatTop - sit + headH * 0.92} width={headH * 0.32} height={sit * 0.08} rx={2} fill={fig} />
      <path d={`M ${cx - shoulder / 2} ${seatTop - sit * 0.82} Q ${cx} ${seatTop - sit * 0.86} ${cx + shoulder / 2} ${seatTop - sit * 0.82} L ${cx + shoulder * 0.36} ${seatTop} L ${cx - shoulder * 0.36} ${seatTop} Z`} fill="#b99a63" />
      <rect x={cx - shoulder * 0.36} y={seatTop - 4} width={s * 0.24} height={s * 0.075} rx={3} fill="#33475b" />
      <rect x={cx + s * 0.18} y={seatTop - 4} width={s * 0.065} height={SEAT_HEIGHT_IN + 4} rx={3} fill="#33475b" />
    </g>
  );

  return (
    <div data-technical-context data-head-clearance>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <label htmlFor="stature" className="block text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--ivory)/0.55)]">Height: {formatInches(height)}</label>
          <input id="stature" type="range" min={MIN_HEIGHT_IN} max={MAX_HEIGHT_IN} step={1} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="mt-1 w-56 accent-[hsl(var(--gold))]" aria-valuetext={formatInches(height)} />
        </div>
        <div role="group" aria-label="Pose" className="flex gap-2">
          {(['standing', 'seated'] as Pose[]).map((p) => (
            <button key={p} type="button" aria-pressed={effective === p} disabled={p === 'standing' && !c.canStand} onClick={() => setPose(p)}
              className={`border px-3 py-1.5 text-xs uppercase tracking-widest disabled:opacity-40 ${effective === p ? 'border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.15)]' : 'border-[hsl(var(--ivory)/0.25)]'}`}>{p}</button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm" role="status" aria-live="polite" data-clearance-status>{status}</p>
      <svg viewBox={`0 0 ${vbW} ${vbH}`} role="img" aria-label={`Cross-section of the ${aircraftName} cabin, ${formatInches(cabinWidthIn)} wide and ${formatInches(cabinHeightIn)} high, with a ${formatInches(height)} person ${effective}. ${status}.`} className="mt-3 max-h-[360px] w-full">
        <path d={`M ${pad} ${floor} L ${pad} ${pad + cabinHeightIn * 0.35} Q ${pad} ${pad} ${vbW / 2} ${pad} Q ${vbW - pad} ${pad} ${vbW - pad} ${pad + cabinHeightIn * 0.35} L ${vbW - pad} ${floor} Z`} fill="#10202f" stroke="#d6b981" strokeWidth={1.4} />
        <line x1={pad} x2={vbW - pad} y1={floor} y2={floor} stroke="#d6b981" strokeWidth={1} />
        {effective === 'standing' ? standing : seated}
        <line x1={cx + shoulder * 0.9} x2={cx + shoulder * 0.9} y1={pad} y2={floor - headTop} stroke="#d6b981" strokeDasharray="3 3" />
        <text x={cx + shoulder * 0.95} y={pad + (floor - headTop - pad) / 2 + fs / 3} fontSize={fs} fill="#f0d7a3" style={{ fontFamily: 'var(--font-sans)' }}>{formatInches(Math.max(0, clearanceIn))}</text>
        <text x={vbW / 2} y={floor + fs * 1.5} textAnchor="middle" fontSize={fs * 0.9} fill="#b9c3cf" style={{ fontFamily: 'var(--font-sans)' }}>{formatInches(cabinHeightIn)} × {formatInches(cabinWidthIn)}</text>
      </svg>
      <p className="mt-2 text-[10px] text-[hsl(var(--ivory)/0.45)]">Indicative silhouette from average body proportions. Cabin height is the audited maximum at the aisle centreline; headroom is lower toward the walls. Not a manufacturer fit statement.</p>
    </div>
  );
}
