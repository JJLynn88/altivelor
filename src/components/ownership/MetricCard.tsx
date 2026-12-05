interface Props {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
  dark?: boolean;
  note?: string;
}

export default function MetricCard({ label, value, sub, highlight, dark, note }: Props) {
  return (
    <div
      className={[
        'px-4 py-4 flex flex-col',
        dark
          ? 'bg-[hsl(var(--navy))]'
          : highlight
          ? 'bg-[hsl(var(--gold)/0.12)] border border-[hsl(var(--gold)/0.4)]'
          : 'bg-white border border-[hsl(var(--gold)/0.25)]',
      ].join(' ')}
      style={{ borderRadius: '2px' }}
    >
      <p
        className={[
          'text-[8px] tracking-[0.2em] uppercase mb-1',
          dark ? 'text-[hsl(var(--ivory)/0.5)]' : 'text-[hsl(var(--navy)/0.45)]',
        ].join(' ')}
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        {label}
      </p>
      <p
        className={[
          'text-xl font-normal leading-tight tabular-nums',
          dark ? 'text-[hsl(var(--gold))]' : highlight ? 'text-[hsl(var(--navy))]' : 'text-[hsl(var(--navy))]',
        ].join(' ')}
        style={{ fontFamily: 'var(--font-heading)' }}
      >
        {value}
      </p>
      {sub && (
        <p
          className={['text-[9px] mt-1', dark ? 'text-[hsl(var(--ivory)/0.4)]' : 'text-[hsl(var(--navy)/0.4)]'].join(' ')}
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {sub}
        </p>
      )}
      {note && (
        <p className="text-[8px] italic text-[hsl(var(--navy)/0.3)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>
          {note}
        </p>
      )}
    </div>
  );
}
