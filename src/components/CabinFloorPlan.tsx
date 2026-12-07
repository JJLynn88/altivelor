import type { Plan } from '@/lib/cabin-layout';

interface Props {
  plan: Plan;
  activeZone: string;
  /** Omit for a static preview: regions then carry no button semantics or focus stops. */
  onSelect?: (zone: string) => void;
  label: string;
  zoneLabels: Record<string, string>;
  tall?: boolean;
}

const FILL: Record<string, string> = { seat: '#c9ab72', divan: '#b99a63', table: '#6b5a3c', bed: '#d8cfc0', unit: '#3b4f63' };

/** Overhead cabin plan drawn from the layout engine at the audited cabin dimensions. Technical context. */
export default function CabinFloorPlan({ plan, activeZone, onSelect, label, zoneLabels, tall }: Props) {
  const pad = 24;
  const tail = 36;
  const x0 = -plan.cockpit - 26;
  const totalX = plan.length + tail - x0;
  const W = plan.width;
  const vbW = totalX + pad * 2;
  const vbH = W + pad * 2 + 10;
  const tx = (x: number) => x - x0 + pad;
  const ty = (y: number) => y + W / 2 + pad;
  const body = `M ${tx(x0)} ${ty(0)} Q ${tx(x0)} ${ty(-W / 2)} ${tx(x0 + 60)} ${ty(-W / 2)} L ${tx(plan.length + tail - 30)} ${ty(-W / 2)} Q ${tx(plan.length + tail)} ${ty(-W / 2)} ${tx(plan.length + tail)} ${ty(-W * 0.18)} L ${tx(plan.length + tail)} ${ty(W * 0.18)} Q ${tx(plan.length + tail)} ${ty(W / 2)} ${tx(plan.length + tail - 30)} ${ty(W / 2)} L ${tx(x0 + 60)} ${ty(W / 2)} Q ${tx(x0)} ${ty(W / 2)} ${tx(x0)} ${ty(0)} Z`;
  const fs = Math.max(6, vbW / 85);
  const windowCount = Math.max(4, Math.round(plan.length / 34));
  const windows = plan.windowPositions?.map(position => position * plan.length) ??
    Array.from({ length: windowCount }, (_, i) => 8 + (i + 0.5) * ((plan.length - 16) / windowCount));
  const selectableZones = [...new Set(plan.regions.flatMap(({ zone }) => zone ? [zone] : []))];

  return (
    <div data-technical-context data-floor-plan>
      <svg viewBox={`0 0 ${vbW} ${vbH}`} role="group" aria-label={label} className={`w-full ${tall ? 'max-h-[360px]' : 'max-h-[200px]'}`}>
        <path d={body} fill="#0d1b2a" stroke="#d6b981" strokeWidth={1.6} />
        {windows.map((position, i) => {
          const x = tx(position);
          return (<g key={i}><rect x={x - 5} y={ty(-W / 2) - 1} width={10} height={3} rx={1.5} fill="#e8dcc0" opacity={0.7} /><rect x={x - 5} y={ty(W / 2) - 2} width={10} height={3} rx={1.5} fill="#e8dcc0" opacity={0.7} /></g>);
        })}
        {plan.regions.map((r, i) => {
          const selectable = Boolean(r.zone) && Boolean(onSelect);
          const active = r.zone === activeZone || r.alternateZones?.includes(activeZone);
          const name = r.zone ? zoneLabels[r.zone] ?? r.label : r.label;
          return (
            <g key={i} data-floor-zone={r.zone ?? undefined} data-region={r.kind} className="group/floor"
              role={selectable ? 'button' : undefined} tabIndex={selectable ? 0 : undefined} aria-label={selectable ? `Go to ${name}` : undefined} aria-pressed={selectable ? active : undefined}
              onClick={selectable ? () => onSelect!(r.zone!) : undefined}
              onKeyDown={selectable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect!(r.zone!); } } : undefined}
              style={{ cursor: selectable ? 'pointer' : 'default', outline: 'none' }}>
              <rect x={tx(r.x0)} y={ty(-W / 2)} width={tx(r.x1) - tx(r.x0)} height={W}
                fill={active ? '#514638' : selectable ? '#1b2a35' : 'transparent'} stroke={active ? '#d6b981' : 'transparent'} strokeWidth={1.2}
                className={selectable ? 'group-hover/floor:stroke-[#d6b981] group-focus-visible/floor:stroke-[#f0d7a3] group-focus-visible/floor:stroke-[3px]' : undefined} />
              <line x1={tx(r.x1)} x2={tx(r.x1)} y1={ty(-W / 2)} y2={ty(W / 2)} stroke="#d6b981" strokeOpacity={0.25} strokeDasharray="3 3" />
              {r.kind === 'entry' && (
                <path pointerEvents="none" d={`M ${tx(r.x0 + 6)} ${ty(W / 2) - 1} h 17 m -15 3 h 13 m -11 3 h 9`}
                  fill="none" stroke="#d6b981" strokeWidth={1.2}><title>Port airstair</title></path>
              )}
              {(() => {
                const room = (r.x1 - r.x0) / (fs * 0.58);
                const text = [name, r.label, name.split(/[ &]/)[0]!].find(candidate => candidate.length <= room);
                return text ? <text pointerEvents="none" x={(tx(r.x0) + tx(r.x1)) / 2} y={ty(W / 2) + fs * 1.6} textAnchor="middle" fontSize={fs} fill={active ? '#f0d7a3' : '#b9c3cf'} style={{ fontFamily: 'var(--font-sans)' }}>{text}</text> : null;
              })()}
            </g>
          );
        })}
        {plan.elements.map((e, i) => (
          <g key={i} pointerEvents="none">
            <rect x={tx(e.x)} y={ty(e.y)} width={e.w} height={e.h} rx={e.type === 'seat' ? 5 : 3} fill={FILL[e.type]} stroke="#0d1b2a" strokeWidth={0.8} />
            {e.facing && <rect x={tx(e.x + (e.facing === 'forward' ? e.w * .78 : 0))} y={ty(e.y)} width={e.w * .22} height={e.h} rx={2} fill="#846e47" />}
            {(e.label || e.facing) && <title>{e.label ?? `${e.facing}-facing seat`}</title>}
          </g>
        ))}
        <path pointerEvents="none" d={`M ${tx(x0 + 30)} ${ty(0) - 6} L ${tx(x0 + 14)} ${ty(0)} L ${tx(x0 + 30)} ${ty(0) + 6}`} fill="none" stroke="#d6b981" strokeWidth={1.2} />
        <text pointerEvents="none" x={tx(x0 + 38)} y={ty(0) + 4} fontSize={fs} fill="#d6b981" style={{ fontFamily: 'var(--font-sans)' }}>FWD</text>
      </svg>
      {onSelect && selectableZones.length > 1 && (
        <ul aria-label="Floor plan areas" className="mt-3 grid grid-cols-2 gap-2 lg:hidden">
          {selectableZones.map((zone) => (
            <li key={zone}>
              <button type="button" aria-pressed={activeZone === zone || plan.regions.some(region => region.zone === zone && region.alternateZones?.includes(activeZone))} onClick={() => onSelect(zone)}
                className="min-h-11 w-full border border-white/20 px-2 py-1.5 text-left text-xs leading-tight aria-pressed:border-[#d6b981] aria-pressed:bg-[#d6b981]/10 aria-pressed:text-[#f0d7a3]">
                {zoneLabels[zone] ?? zone}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
