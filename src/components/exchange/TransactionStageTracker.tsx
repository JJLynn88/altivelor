import { Check, Clock, Lock } from 'lucide-react';

const STAGES = [
  { key: 'introduction_pending', label: 'Introduction pending' },
  { key: 'introduction_approved', label: 'Introduction approved' },
  { key: 'direct_access_granted', label: 'Direct access granted' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'offer_submitted', label: 'Offer submitted' },
  { key: 'offer_accepted', label: 'Offer accepted' },
  { key: 'inspection_scheduled', label: 'Inspection scheduled' },
  { key: 'inspection_complete', label: 'Inspection complete' },
  { key: 'title_verification', label: 'Title verification' },
  { key: 'escrow_initiated', label: 'Escrow initiated' },
  { key: 'closed', label: 'Closed' },
];

interface Props {
  currentStage: string;
  compact?: boolean;
}

export default function TransactionStageTracker({ currentStage, compact }: Props) {
  const currentIdx = STAGES.findIndex((s) => s.key === currentStage);

  if (compact) {
    return (
      <div className="flex items-center gap-1 flex-wrap">
        {STAGES.map((stage, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          return (
            <div
              key={stage.key}
              className={[
                'flex items-center gap-1 px-2 py-0.5 text-[8px]',
                done ? 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border border-[hsl(var(--success)/0.3)]' :
                active ? 'bg-[hsl(var(--navy))] text-[hsl(var(--ivory))]' :
                'bg-[hsl(var(--navy)/0.04)] text-[hsl(var(--navy)/0.35)] border border-[hsl(var(--navy)/0.1)]',
              ].join(' ')}
              style={{ borderRadius: '1px', fontFamily: 'var(--font-sans)' }}
            >
              {done && <Check className="w-2.5 h-2.5" />}
              {active && <Clock className="w-2.5 h-2.5" />}
              {!done && !active && <Lock className="w-2.5 h-2.5" />}
              {stage.label}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative">
      {STAGES.map((stage, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        const locked = i > currentIdx;
        return (
          <div key={stage.key} className="flex items-start gap-4 mb-0">
            {/* Connector line + icon */}
            <div className="flex flex-col items-center flex-shrink-0">
              <div
                className={[
                  'w-7 h-7 flex items-center justify-center flex-shrink-0 z-10',
                  done ? 'bg-[hsl(var(--success))]' :
                  active ? 'bg-[hsl(var(--navy))]' :
                  'bg-[hsl(var(--navy)/0.08)] border border-[hsl(var(--navy)/0.15)]',
                ].join(' ')}
                style={{ borderRadius: '50%' }}
              >
                {done && <Check className="w-3.5 h-3.5 text-white" />}
                {active && <Clock className="w-3.5 h-3.5 text-[hsl(var(--ivory))]" />}
                {locked && <span className="text-[9px] font-medium text-[hsl(var(--navy)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>{i + 1}</span>}
              </div>
              {i < STAGES.length - 1 && (
                <div className={['w-px flex-1 min-h-[24px]', done ? 'bg-[hsl(var(--success)/0.4)]' : 'bg-[hsl(var(--navy)/0.1)]'].join(' ')} />
              )}
            </div>
            {/* Label */}
            <div className="pb-5">
              <p
                className={[
                  'text-sm',
                  done ? 'text-[hsl(var(--success))] line-through' :
                  active ? 'text-[hsl(var(--navy))] font-medium' :
                  'text-[hsl(var(--navy)/0.4)]',
                ].join(' ')}
                style={{ fontFamily: active ? 'var(--font-heading)' : 'var(--font-sans)' }}
              >
                {stage.label}
              </p>
              {active && (
                <p className="text-[10px] text-[hsl(var(--gold))] mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                  Current stage
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
