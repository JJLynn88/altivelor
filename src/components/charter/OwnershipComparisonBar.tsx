import { fmtUsd } from '@/lib/charter-model';

interface Props {
  withoutCharter: number;
  withCharter: number;
  label?: string;
}

export default function OwnershipComparisonBar({ withoutCharter, withCharter, label }: Props) {
  const max = withoutCharter;
  const withPct = max > 0 ? Math.max(0, Math.min(100, (withCharter / max) * 100)) : 0;
  const reduction = withoutCharter - withCharter;
  const reductionPct = max > 0 ? (reduction / max) * 100 : 0;

  return (
    <div>
      {label && (
        <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
          {label}
        </p>
      )}

      {/* Without charter */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>Without charter</span>
          <span className="text-xs font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(withoutCharter)}</span>
        </div>
        <div className="h-6 bg-[hsl(var(--navy))] w-full" style={{ borderRadius: '1px' }} />
      </div>

      {/* With charter */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>With charter revenue</span>
          <span className="text-xs font-medium text-[hsl(var(--success))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(withCharter)}</span>
        </div>
        <div className="h-6 bg-[hsl(var(--ivory))] border border-[hsl(var(--gold)/0.3)] relative overflow-hidden" style={{ borderRadius: '1px' }}>
          <div
            className="h-full bg-[hsl(var(--navy)/0.6)] transition-all duration-500"
            style={{ width: `${withPct}%` }}
          />
        </div>
      </div>

      {/* Reduction callout */}
      {reduction > 0 && (
        <div className="flex items-center gap-3 p-3 bg-[hsl(var(--success)/0.08)] border border-[hsl(var(--success)/0.3)]" style={{ borderRadius: '1px' }}>
          <div className="flex-1">
            <p className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--success))] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Net charter contribution</p>
            <p className="text-xl font-normal text-[hsl(var(--success))] tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>
              {fmtUsd(reduction, true)} saved
            </p>
          </div>
          <div className="text-right">
            <p className="text-[8px] text-[hsl(var(--success)/0.7)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Reduction</p>
            <p className="text-2xl font-normal text-[hsl(var(--success))] tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>
              {reductionPct.toFixed(0)}%
            </p>
          </div>
        </div>
      )}
      {reduction <= 0 && (
        <div className="flex items-center gap-3 p-3 bg-[hsl(var(--warning)/0.08)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
          <p className="text-xs text-[hsl(var(--warning))]" style={{ fontFamily: 'var(--font-sans)' }}>
            At this utilization level, incremental charter costs exceed charter revenue. Increase charter hours or rate to achieve a positive contribution.
          </p>
        </div>
      )}
    </div>
  );
}
