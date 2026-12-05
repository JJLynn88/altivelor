import { Check, Clock, Lock } from 'lucide-react';

const STAGES = [
  { key: 'pending_deposit',            label: 'Initial deposit',           sub: 'Buyer deposit received into escrow' },
  { key: 'deposit_received',           label: 'Deposit confirmed',         sub: 'Deposit verified by escrow officer' },
  { key: 'agreement_pending',          label: 'Purchase agreement',        sub: 'Agreement under review' },
  { key: 'agreement_executed',         label: 'Agreement executed',        sub: 'Signed by all parties' },
  { key: 'inspection_pending',         label: 'Pre-purchase inspection',   sub: 'Inspection scheduled or in progress' },
  { key: 'inspection_complete',        label: 'Inspection complete',       sub: 'Report filed, no material discrepancies' },
  { key: 'title_pending',              label: 'Title & lien search',       sub: 'Independent title search in progress' },
  { key: 'title_clear',                label: 'Title confirmed clear',     sub: 'No encumbrances identified' },
  { key: 'closing_conditions_pending', label: 'Closing conditions',        sub: 'All conditions under review' },
  { key: 'closing_conditions_met',     label: 'Conditions satisfied',      sub: 'All closing conditions met' },
  { key: 'disbursement_pending',       label: 'Disbursement authorization',sub: 'Awaiting dual authorization' },
  { key: 'disbursement_authorized',    label: 'Disbursement authorized',   sub: 'Both parties authorized' },
  { key: 'closed',                     label: 'Transaction closed',        sub: 'Funds disbursed, title transferred' },
];

// Map transaction status to stage index
const STATUS_TO_IDX: Record<string, number> = {
  pending_deposit: 0,
  deposit_received: 1,
  agreement_pending: 2,
  agreement_executed: 3,
  inspection_pending: 4,
  inspection_complete: 5,
  title_pending: 6,
  title_clear: 7,
  closing_conditions_pending: 8,
  closing_conditions_met: 9,
  disbursement_pending: 10,
  disbursement_authorized: 11,
  closed: 12,
};

interface Props {
  status: string;
  isDemo?: boolean;
}

export default function TransactionProgressTracker({ status, isDemo = true }: Props) {
  const currentIdx = STATUS_TO_IDX[status] ?? 0;

  return (
    <div className="relative">
      {/* Demo watermark */}
      {isDemo && (
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none z-10">
          <p
            className="text-[hsl(var(--navy)/0.04)] font-bold select-none"
            style={{ fontFamily: 'var(--font-heading)', fontSize: '72px', transform: 'rotate(-20deg)', letterSpacing: '0.1em' }}
          >
            DEMONSTRATION
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {STAGES.map((stage, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          const locked = i > currentIdx;

          return (
            <div
              key={stage.key}
              className={[
                'relative flex flex-col gap-2 p-4 border transition-all',
                done
                  ? 'bg-[hsl(var(--success)/0.05)] border-[hsl(var(--success)/0.3)]'
                  : active
                  ? 'bg-[hsl(var(--navy))] border-[hsl(var(--navy))]'
                  : 'bg-white border-[hsl(var(--gold)/0.2)]',
              ].join(' ')}
              style={{ borderRadius: '2px' }}
            >
              {/* Step number + icon */}
              <div className="flex items-center justify-between">
                <div
                  className={[
                    'w-7 h-7 flex items-center justify-center flex-shrink-0',
                    done
                      ? 'bg-[hsl(var(--success))]'
                      : active
                      ? 'bg-[hsl(var(--gold))]'
                      : 'bg-[hsl(var(--navy)/0.07)]',
                  ].join(' ')}
                  style={{ borderRadius: '50%' }}
                >
                  {done && <Check className="w-3.5 h-3.5 text-white" />}
                  {active && <Clock className="w-3.5 h-3.5 text-[hsl(var(--navy))]" />}
                  {locked && <Lock className="w-3 h-3 text-[hsl(var(--navy)/0.3)]" />}
                </div>
                <span
                  className={[
                    'text-[9px]',
                    done ? 'text-[hsl(var(--success)/0.7)]' : active ? 'text-[hsl(var(--gold)/0.7)]' : 'text-[hsl(var(--navy)/0.25)]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {i + 1} / {STAGES.length}
                </span>
              </div>

              {/* Label */}
              <div>
                <p
                  className={[
                    'text-sm font-normal leading-snug',
                    done
                      ? 'text-[hsl(var(--success))]'
                      : active
                      ? 'text-[hsl(var(--ivory))]'
                      : 'text-[hsl(var(--navy)/0.5)]',
                  ].join(' ')}
                  style={{ fontFamily: active ? 'var(--font-heading)' : 'var(--font-sans)' }}
                >
                  {stage.label}
                </p>
                <p
                  className={[
                    'text-[10px] mt-0.5 leading-snug',
                    done
                      ? 'text-[hsl(var(--success)/0.7)]'
                      : active
                      ? 'text-[hsl(var(--ivory)/0.6)]'
                      : 'text-[hsl(var(--navy)/0.3)]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {active ? 'Current stage' : stage.sub}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
