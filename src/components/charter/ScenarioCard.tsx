import { fmtUsd } from '@/lib/charter-model';
import type { CharterResults, CharterScenario } from '@/lib/charter-model';

interface Props {
  scenario: CharterScenario;
  results: CharterResults;
  baseOwnershipCost: number;
  isActive?: boolean;
  onClick?: () => void;
}

export default function ScenarioCard({ scenario, results, baseOwnershipCost, isActive, onClick }: Props) {
  const reductionPct = baseOwnershipCost > 0
    ? Math.min(100, (results.netCharterContribution / baseOwnershipCost) * 100)
    : 0;
  const isPositive = results.netCharterContribution > 0;

  return (
    <button
      onClick={onClick}
      className={[
        'w-full text-left p-4 border-2 transition-all duration-200',
        isActive
          ? 'border-[hsl(var(--navy))] bg-[hsl(var(--navy))]'
          : 'border-[hsl(var(--gold)/0.4)] bg-white hover:border-[hsl(var(--navy)/0.5)]',
      ].join(' ')}
      style={{ borderRadius: '2px' }}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className={['text-[9px] tracking-[0.2em] uppercase mb-0.5', isActive ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--navy)/0.4)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
            {scenario.label}
          </p>
          <p className={['text-xs leading-snug', isActive ? 'text-[hsl(var(--ivory)/0.7)]' : 'text-[hsl(var(--navy)/0.5)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
            {scenario.description}
          </p>
        </div>
        {isActive && (
          <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--gold))] flex-shrink-0 mt-1" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className={['text-[8px] tracking-[0.1em] uppercase mb-0.5', isActive ? 'text-[hsl(var(--ivory)/0.4)]' : 'text-[hsl(var(--navy)/0.4)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
            Charter hours
          </p>
          <p className={['text-lg font-normal tabular-nums', isActive ? 'text-[hsl(var(--ivory))]' : 'text-[hsl(var(--navy))]'].join(' ')} style={{ fontFamily: 'var(--font-heading)' }}>
            {scenario.annualBillableCharterHours}
          </p>
        </div>
        <div>
          <p className={['text-[8px] tracking-[0.1em] uppercase mb-0.5', isActive ? 'text-[hsl(var(--ivory)/0.4)]' : 'text-[hsl(var(--navy)/0.4)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
            Net contribution
          </p>
          <p className={['text-lg font-normal tabular-nums', isPositive ? (isActive ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--success))]') : 'text-[hsl(var(--destructive))]'].join(' ')} style={{ fontFamily: 'var(--font-heading)' }}>
            {isPositive ? '+' : ''}{fmtUsd(results.netCharterContribution, true)}
          </p>
        </div>
        <div>
          <p className={['text-[8px] tracking-[0.1em] uppercase mb-0.5', isActive ? 'text-[hsl(var(--ivory)/0.4)]' : 'text-[hsl(var(--navy)/0.4)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
            Remaining cost
          </p>
          <p className={['text-sm font-medium tabular-nums', isActive ? 'text-[hsl(var(--ivory))]' : 'text-[hsl(var(--navy))]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
            {fmtUsd(results.remainingOwnershipCost, true)}
          </p>
        </div>
        <div>
          <p className={['text-[8px] tracking-[0.1em] uppercase mb-0.5', isActive ? 'text-[hsl(var(--ivory)/0.4)]' : 'text-[hsl(var(--navy)/0.4)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
            Cost reduction
          </p>
          <p className={['text-sm font-medium tabular-nums', isPositive ? (isActive ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--success))]') : 'text-[hsl(var(--navy)/0.5)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
            {reductionPct.toFixed(0)}%
          </p>
        </div>
      </div>
    </button>
  );
}
