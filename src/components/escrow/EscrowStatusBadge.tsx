import { Check, Clock, AlertTriangle, X, Lock, FileText } from 'lucide-react';

type Variant = 'verified' | 'pending' | 'not_submitted' | 'rejected' | 'clear' | 'encumbered' |
  'complete' | 'in_progress' | 'not_initiated' | 'not_scheduled' | 'scheduled' |
  'discrepancies_noted' | 'executed' | 'under_review' | 'superseded' | 'draft' |
  'finalized' | 'not_issued' | 'met' | 'pending_conditions';

const MAP: Record<Variant, { label: string; icon: React.ReactNode; cls: string }> = {
  verified:            { label: 'Verified',             icon: <Check className="w-3 h-3" />,         cls: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.35)]' },
  clear:               { label: 'Clear',                icon: <Check className="w-3 h-3" />,         cls: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.35)]' },
  complete:            { label: 'Complete',             icon: <Check className="w-3 h-3" />,         cls: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.35)]' },
  executed:            { label: 'Executed',             icon: <Check className="w-3 h-3" />,         cls: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.35)]' },
  finalized:           { label: 'Finalized',            icon: <Check className="w-3 h-3" />,         cls: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.35)]' },
  met:                 { label: 'Met',                  icon: <Check className="w-3 h-3" />,         cls: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.35)]' },
  pending:             { label: 'Pending',              icon: <Clock className="w-3 h-3" />,         cls: 'bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.35)]' },
  in_progress:         { label: 'In progress',          icon: <Clock className="w-3 h-3" />,         cls: 'bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.35)]' },
  scheduled:           { label: 'Scheduled',            icon: <Clock className="w-3 h-3" />,         cls: 'bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.35)]' },
  under_review:        { label: 'Under review',         icon: <Clock className="w-3 h-3" />,         cls: 'bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.35)]' },
  draft:               { label: 'Draft',                icon: <FileText className="w-3 h-3" />,      cls: 'bg-[hsl(var(--info)/0.1)] text-[hsl(var(--info))] border-[hsl(var(--info)/0.35)]' },
  pending_conditions:  { label: 'Pending',              icon: <Clock className="w-3 h-3" />,         cls: 'bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.35)]' },
  encumbered:          { label: 'Encumbered',           icon: <AlertTriangle className="w-3 h-3" />, cls: 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))] border-[hsl(var(--destructive)/0.35)]' },
  discrepancies_noted: { label: 'Discrepancies noted',  icon: <AlertTriangle className="w-3 h-3" />, cls: 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))] border-[hsl(var(--destructive)/0.35)]' },
  rejected:            { label: 'Rejected',             icon: <X className="w-3 h-3" />,             cls: 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))] border-[hsl(var(--destructive)/0.35)]' },
  superseded:          { label: 'Superseded',           icon: <X className="w-3 h-3" />,             cls: 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))] border-[hsl(var(--destructive)/0.35)]' },
  not_submitted:       { label: 'Not submitted',        icon: <Lock className="w-3 h-3" />,          cls: 'bg-[hsl(var(--navy)/0.05)] text-[hsl(var(--navy)/0.4)] border-[hsl(var(--navy)/0.15)]' },
  not_initiated:       { label: 'Not initiated',        icon: <Lock className="w-3 h-3" />,          cls: 'bg-[hsl(var(--navy)/0.05)] text-[hsl(var(--navy)/0.4)] border-[hsl(var(--navy)/0.15)]' },
  not_scheduled:       { label: 'Not scheduled',        icon: <Lock className="w-3 h-3" />,          cls: 'bg-[hsl(var(--navy)/0.05)] text-[hsl(var(--navy)/0.4)] border-[hsl(var(--navy)/0.15)]' },
  not_issued:          { label: 'Not issued',           icon: <Lock className="w-3 h-3" />,          cls: 'bg-[hsl(var(--navy)/0.05)] text-[hsl(var(--navy)/0.4)] border-[hsl(var(--navy)/0.15)]' },
};

interface Props { status: string; }

export default function EscrowStatusBadge({ status }: Props) {
  const cfg = MAP[status as Variant] ?? MAP.not_submitted;
  return (
    <span
      className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[9px] ${cfg.cls}`}
      style={{ fontFamily: 'var(--font-sans)', borderRadius: '2px', letterSpacing: '0.06em' }}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}
