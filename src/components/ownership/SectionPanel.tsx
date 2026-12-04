import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  title: string;
  eyebrow?: string;
  total?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export default function SectionPanel({ title, eyebrow, total, children, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-[hsl(var(--gold)/0.3)] bg-white mb-3" style={{ borderRadius: '2px' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[hsl(var(--ivory))] transition-colors"
      >
        <div className="text-left">
          {eyebrow && (
            <p className="text-[8px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
              {eyebrow}
            </p>
          )}
          <p className="text-sm font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>
            {title}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {total && (
            <span className="text-sm font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
              {total}
            </span>
          )}
          {open ? (
            <ChevronUp className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />
          )}
        </div>
      </button>
      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-[hsl(var(--gold)/0.2)]">
          {children}
        </div>
      )}
    </div>
  );
}
