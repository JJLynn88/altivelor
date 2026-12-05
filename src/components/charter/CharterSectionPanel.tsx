import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  title: string;
  eyebrow?: string;
  total?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export default function CharterSectionPanel({ title, eyebrow, total, defaultOpen = false, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-[hsl(var(--gold)/0.3)] mb-3 bg-white" style={{ borderRadius: '2px' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-[hsl(var(--ivory))] transition-colors"
      >
        <div>
          {eyebrow && (
            <p className="text-[8px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
              {eyebrow}
            </p>
          )}
          <p className="text-xs font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>
            {title}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {total && (
            <span className="text-xs font-medium text-[hsl(var(--navy)/0.6)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
              {total}
            </span>
          )}
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 text-[hsl(var(--navy)/0.4)]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[hsl(var(--navy)/0.4)]" />
          )}
        </div>
      </button>
      {open && <div className="px-4 pb-4 pt-1">{children}</div>}
    </div>
  );
}
