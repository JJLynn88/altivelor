import { useState } from 'react';
import { clearance, formatInches, MAX_HEIGHT_IN, MIN_HEIGHT_IN, PROPORTIONS, SEAT_HEIGHT_IN, type Sex } from '@/lib/head-clearance';
import { cabinEnvelope, crossSectionPath } from '@/lib/cabin-envelope';

type Pose = 'standing' | 'seated';

/**
 * Cabin cross-section with a to-scale person. Proportions follow average anthropometric ratios (head ~ 13% of stature,
 * shoulder breadth ~ 25%, sitting height ~ 52%). The cabin is drawn at its audited width and height; clearance is
 * reported for the aisle centreline. Indicative only: not a manufacturer fit statement.
 */
export default function HeadClearance({ cabinHeightIn, cabinWidthIn, aircraftName }: { cabinHeightIn: number; cabinWidthIn: number; aircraftName: string }) {
  const [height, setHeight] = useState(70);
  const [pose, setPose] = useState<Pose>('standing');
  const [sex, setSex] = useState<Sex>('male');
  const p = PROPORTIONS[sex];
  const c = clearance(cabinHeightIn, height, sex);
  const effective: Pose = pose;

  const pad = 14;
  const vbW = cabinWidthIn + pad * 2;
  const vbH = cabinHeightIn + pad * 2 + 12;
  const fs = Math.max(3.4, vbW / 30);
  const floor = cabinHeightIn + pad;
  const cx = vbW / 2;
  // Calibrated curved hull (truncated-ellipse approximation; SVG units are inches, so scale = 1)
  const envelope = cabinEnvelope(cabinHeightIn, cabinWidthIn);
  const hullPath = crossSectionPath(envelope, 1, cx, floor);
  const floorHalf = envelope.floorWidthIn / 2;
  const s = height;
  const headH = s * p.head;

  const clearanceIn = effective === 'standing' ? c.standingIn : c.seatedIn;
  const headTop = effective === 'standing' ? s : SEAT_HEIGHT_IN + s * p.sitting;
  const status = effective === 'standing'
    ? (c.canStand ? `${formatInches(c.standingIn)} of headroom when standing at the aisle centreline` : `Cannot stand upright: this person is ${formatInches(-c.standingIn)} taller than the cabin, so the figure is shown cut off at the ceiling`)
    : (c.seatedIn >= 0 ? `${formatInches(c.seatedIn)} of head clearance when seated (estimated)` : 'Estimated seated head clearance is negative');

  const skin = sex === 'female' ? '#e6cfae' : '#e9d9b4';
  const cloth = '#b99a63';
  const trouser = '#33475b';
  const shoe = '#1b2733';
  const hair = sex === 'female' ? '#4a3a2a' : '#3a3026';
  const sw = s * p.shoulder;
  const hw = s * p.hip;
  const limb = s * 0.05;
  const headTopY = floor - s;
  const neckY = headTopY + headH;
  const shoulderY = neckY + s * 0.035;
  const head = (topY: number) => (
    <g>
      <ellipse cx={cx} cy={topY + headH / 2} rx={headH * 0.4} ry={headH / 2} fill={skin} />
      <path d={`M ${cx - headH * 0.4} ${topY + headH * 0.42} Q ${cx - headH * 0.38} ${topY - headH * 0.04} ${cx} ${topY - headH * 0.02} Q ${cx + headH * 0.38} ${topY - headH * 0.04} ${cx + headH * 0.4} ${topY + headH * 0.42} Q ${cx} ${topY + headH * 0.14} ${cx - headH * 0.4} ${topY + headH * 0.42} Z`} fill={hair} />
      {sex === 'female' && <path d={`M ${cx - headH * 0.42} ${topY + headH * 0.4} L ${cx - headH * 0.46} ${topY + headH * 1.25} L ${cx - headH * 0.24} ${topY + headH * 1.1} Z M ${cx + headH * 0.42} ${topY + headH * 0.4} L ${cx + headH * 0.46} ${topY + headH * 1.25} L ${cx + headH * 0.24} ${topY + headH * 1.1} Z`} fill={hair} />}
      <rect x={cx - headH * 0.15} y={topY + headH * 0.88} width={headH * 0.3} height={headH * 0.3} rx={2} fill={skin} />
    </g>
  );
  const torso = (shY: number, hipY: number) => (
    <path d={`M ${cx - sw / 2} ${shY + limb * 0.4} Q ${cx - sw / 2} ${shY - limb * 0.2} ${cx - sw * 0.32} ${shY - limb * 0.2} L ${cx + sw * 0.32} ${shY - limb * 0.2} Q ${cx + sw / 2} ${shY - limb * 0.2} ${cx + sw / 2} ${shY + limb * 0.4} L ${cx + hw / 2} ${hipY} L ${cx - hw / 2} ${hipY} Z`} fill={cloth} />
  );
  const arm = (side: -1 | 1, shY: number, len: number) => (
    <rect x={cx + side * (sw / 2 + limb * 0.15) - limb / 2} y={shY} width={limb} height={len} rx={limb / 2} fill={cloth} />
  );

  const standing = (() => {
    const hipY = floor - s * 0.5;
    const legW = hw * 0.46;
    return (
      <g>
        {[-1, 1].map((side) => (
          <g key={side}>
            <rect x={cx + (side === -1 ? -hw / 2 : hw / 2 - legW)} y={hipY - 1} width={legW} height={floor - hipY - s * 0.03} rx={legW * 0.3} fill={trouser} />
            <rect x={cx + (side === -1 ? -hw / 2 - s * 0.01 : hw / 2 - legW - s * 0.005)} y={floor - s * 0.035} width={legW * 1.15} height={s * 0.035} rx={2} fill={shoe} />
          </g>
        ))}
        {torso(shoulderY, hipY)}
        {arm(-1, shoulderY, s * p.arm * 0.78)}
        {arm(1, shoulderY, s * p.arm * 0.78)}
        {head(headTopY)}
      </g>
    );
  })();

  const seatTop = floor - SEAT_HEIGHT_IN;
  const sit = s * p.sitting;
  const seatedHeadTop = seatTop - sit;
  const seated = (() => {
    const kneeY = floor - (SEAT_HEIGHT_IN + s * p.kneeHeight);
    const sShY = seatedHeadTop + headH + s * 0.035;
    const legW = hw * 0.46;
    return (
      <g>
        <rect x={cx - 12} y={seatTop} width={24} height={SEAT_HEIGHT_IN} rx={3} fill="#4a5d70" />
        <rect x={cx - 11} y={seatTop - sit * 0.78} width={22} height={sit * 0.78} rx={5} fill="#4a5d70" opacity={0.55} />
        {torso(sShY, seatTop)}
        {arm(-1, sShY, sit * 0.55)}
        {arm(1, sShY, sit * 0.55)}
        {[-1, 1].map((side) => (
          <g key={side}>
            <rect x={cx + (side === -1 ? -hw / 2 : hw / 2 - legW) + legW * 0.08} y={kneeY + legW * 0.5} width={legW * 0.84} height={floor - kneeY - legW * 0.5 - s * 0.03} rx={legW * 0.25} fill={trouser} />
            <ellipse cx={cx + (side === -1 ? -hw / 2 + legW / 2 : hw / 2 - legW / 2)} cy={kneeY + legW * 0.5} rx={legW * 0.5} ry={legW * 0.5} fill="#3d5470" />
            <rect x={cx + (side === -1 ? -hw / 2 - s * 0.01 : hw / 2 - legW)} y={floor - s * 0.035} width={legW * 1.15} height={s * 0.035} rx={2} fill={shoe} />
          </g>
        ))}
        {head(seatedHeadTop)}
      </g>
    );
  })();

  return (
    <div data-technical-context data-head-clearance>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <label htmlFor="stature" className="block text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--ivory)/0.55)]">Height: {formatInches(height)}</label>
          <input id="stature" type="range" min={MIN_HEIGHT_IN} max={MAX_HEIGHT_IN} step={1} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="mt-1 w-56 accent-[hsl(var(--gold))]" aria-valuetext={formatInches(height)} />
        </div>
        <div role="group" aria-label="Representative figure" className="flex gap-2">
          {(['male', 'female'] as Sex[]).map((v) => (
            <button key={v} type="button" aria-pressed={sex === v} onClick={() => setSex(v)}
              className={`border px-3 py-1.5 text-xs uppercase tracking-widest ${sex === v ? 'border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.15)]' : 'border-[hsl(var(--ivory)/0.25)]'}`}>{v}</button>
          ))}
        </div>
        <div role="group" aria-label="Pose" className="flex gap-2">
          {(['standing', 'seated'] as Pose[]).map((p) => (
            <button key={p} type="button" aria-pressed={effective === p} onClick={() => setPose(p)}
              className={`border px-3 py-1.5 text-xs uppercase tracking-widest ${effective === p ? 'border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.15)]' : 'border-[hsl(var(--ivory)/0.25)]'}`}>{p}</button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm" role="status" aria-live="polite" data-clearance-status>{status}</p>
      <svg viewBox={`0 0 ${vbW} ${vbH}`} role="img" aria-label={`Cross-section of the ${aircraftName} cabin, ${formatInches(cabinWidthIn)} wide and ${formatInches(cabinHeightIn)} high, with a ${formatInches(height)} person ${effective}. ${status}.`} className="mt-3 max-h-[360px] w-full">
        <defs><clipPath id="cabin-clip"><path d={hullPath} /></clipPath></defs>
        <path d={hullPath} fill="#10202f" stroke="#d6b981" strokeWidth={1.4} />
        <line x1={cx - floorHalf} x2={cx + floorHalf} y1={floor} y2={floor} stroke="#d6b981" strokeWidth={1} />
        <g clipPath="url(#cabin-clip)">{effective === 'standing' ? standing : seated}</g>
        <line x1={cx} x2={cx} y1={pad} y2={floor - headTop} stroke="#d6b981" strokeDasharray="3 3" />
        <text x={cx + fs * 0.6} y={pad + (floor - headTop - pad) / 2 + fs / 3} fontSize={fs} fill="#f0d7a3" style={{ fontFamily: 'var(--font-sans)' }}>{formatInches(Math.max(0, clearanceIn))}</text>
        <text x={vbW / 2} y={floor + fs * 1.5} textAnchor="middle" fontSize={fs * 0.9} fill="#b9c3cf" style={{ fontFamily: 'var(--font-sans)' }}>{formatInches(cabinHeightIn)} × {formatInches(cabinWidthIn)}</text>
      </svg>
      <p className="mt-2 text-[10px] text-[hsl(var(--ivory)/0.45)]">Indicative adult silhouette drawn at the same scale as the cabin from average male or female body proportions (stature is never rescaled to fit). Seated, the knees need about {formatInches(c.buttockKneeIn)} of depth from the seat back and sit {formatInches(Math.max(0, c.kneeToCeilingIn))} below the ceiling; seat pitch is not published for every cabin. Cabin height is the audited maximum at the aisle centreline; headroom is lower toward the walls. The curved hull outline is an illustrative truncated-ellipse envelope, not manufacturer cross-section geometry. Not a manufacturer fit statement.</p>
    </div>
  );
}
