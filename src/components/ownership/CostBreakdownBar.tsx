import { fmtUsd } from '@/lib/ownership-model';

interface Segment {
  label: string;
  value: number;
  color: string;
}

interface Props {
  segments: Segment[];
  total: number;
}

export default function CostBreakdownBar({ segments, total }: Props) {
  return (
    <div>
      {/* Stacked bar */}
      <div className="flex h-5 w-full overflow-hidden mb-3" style={{ borderRadius: '1px' }}>
        {segments.map((s) => {
          const pct = total > 0 ? (s.value / total) * 100 : 0;
          if (pct < 0.5) return null;
          return (
            <div
              key={s.label}
              style={{ width: `${pct}%`, backgroundColor: s.color }}
              title={`${s.label}: ${fmtUsd(s.value)} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {segments.map((s) => {
          const pct = total > 0 ? (s.value / total) * 100 : 0;
          if (pct < 0.5) return null;
          return (
            <div key={s.label} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 flex-shrink-0" style={{ backgroundColor: s.color, borderRadius: '1px' }} />
              <span className="text-[9px] text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>
                {s.label}
              </span>
              <span className="text-[9px] font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
                {pct.toFixed(0)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
