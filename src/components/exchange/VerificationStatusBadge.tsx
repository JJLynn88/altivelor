import { Clock, AlertCircle, CheckCircle, XCircle, FileText } from 'lucide-react';

type Status =
  | 'not_submitted'
  | 'pending'
  | 'submitted'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'draft'
  | 'active'
  | 'received';

const STATUS_CONFIG: Record<Status, { label: string; icon: React.ReactNode; classes: string }> = {
  not_submitted: {
    label: 'Not submitted',
    icon: <FileText className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--navy)/0.06)] text-[hsl(var(--navy)/0.5)] border-[hsl(var(--navy)/0.2)]',
  },
  pending: {
    label: 'Pending review',
    icon: <Clock className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.4)]',
  },
  submitted: {
    label: 'Submitted',
    icon: <Clock className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--info)/0.1)] text-[hsl(var(--info))] border-[hsl(var(--info)/0.4)]',
  },
  under_review: {
    label: 'Under review',
    icon: <AlertCircle className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.4)]',
  },
  verified: {
    label: 'Verified',
    icon: <CheckCircle className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.4)]',
  },
  rejected: {
    label: 'Rejected',
    icon: <XCircle className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))] border-[hsl(var(--destructive)/0.4)]',
  },
  draft: {
    label: 'Draft',
    icon: <FileText className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--navy)/0.06)] text-[hsl(var(--navy)/0.5)] border-[hsl(var(--navy)/0.2)]',
  },
  active: {
    label: 'Active',
    icon: <CheckCircle className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.4)]',
  },
  received: {
    label: 'Received',
    icon: <Clock className="w-3 h-3" />,
    classes: 'bg-[hsl(var(--info)/0.1)] text-[hsl(var(--info))] border-[hsl(var(--info)/0.4)]',
  },
};

interface Props {
  status: string;
  size?: 'sm' | 'md';
}

export default function VerificationStatusBadge({ status, size = 'sm' }: Props) {
  const cfg = STATUS_CONFIG[status as Status] ?? STATUS_CONFIG.pending;
  return (
    <span
      className={[
        'inline-flex items-center gap-1 border',
        size === 'sm' ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[10px]',
        cfg.classes,
      ].join(' ')}
      style={{ fontFamily: 'var(--font-sans)', borderRadius: '2px', letterSpacing: '0.05em' }}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}
