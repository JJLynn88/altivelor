import { useId } from 'react';

interface Props {
  label: string;
  value: number;
  onChange: (v: number) => void;
  prefix?: string;
  suffix?: string;
  step?: number;
  min?: number;
  max?: number;
  note?: string;
  compact?: boolean;
}

export default function CharterInputField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  step = 1,
  min = 0,
  max,
  note,
  compact,
}: Props) {
  const fieldId = useId();
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    if (!isNaN(v)) onChange(v);
  };

  return (
    <div className={compact ? '' : 'mb-3'}>
      <label htmlFor={fieldId} className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}
      </label>
      <div className="flex items-center border border-[hsl(var(--gold)/0.4)] bg-white focus-within:border-[hsl(var(--navy))] transition-colors" style={{ borderRadius: '1px' }}>
        {prefix && (
          <span className="px-2 text-xs text-[hsl(var(--navy)/0.4)] border-r border-[hsl(var(--gold)/0.3)] select-none" style={{ fontFamily: 'var(--font-sans)' }}>
            {prefix}
          </span>
        )}
        <input
          id={fieldId}
          type="number"
          value={value}
          onChange={handleChange}
          step={step}
          min={min}
          max={max}
          className="flex-1 px-2 py-1.5 text-xs text-[hsl(var(--navy))] bg-transparent focus:outline-none tabular-nums min-w-0"
          style={{ fontFamily: 'var(--font-sans)' }}
        />
        {suffix && (
          <span className="px-2 text-[9px] text-[hsl(var(--navy)/0.4)] border-l border-[hsl(var(--gold)/0.3)] select-none whitespace-nowrap" style={{ fontFamily: 'var(--font-sans)' }}>
            {suffix}
          </span>
        )}
      </div>
      {note && (
        <p className="mt-0.5 text-[8px] italic text-[hsl(var(--navy)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>
          {note}
        </p>
      )}
    </div>
  );
}
