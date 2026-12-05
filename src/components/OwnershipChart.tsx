import { motion } from 'motion/react';

const years = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5'];
const grossCosts = [3.08, 3.08, 3.08, 3.08, 3.08];
const netCosts = [1.23, 1.18, 1.15, 1.12, 1.10];

const maxVal = Math.max(...grossCosts);

export default function OwnershipChart() {
  return (
    <div>
      <p
        className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-4"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        5-Year Cost Trajectory (USD M)
      </p>
      <div className="flex items-end gap-3 h-28">
        {years.map((year, i) => (
          <div key={year} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full flex flex-col gap-0.5 items-center justify-end" style={{ height: 88 }}>
              {/* Gross bar */}
              <motion.div
                className="w-full bg-[hsl(var(--gold)/0.25)]"
                style={{ borderRadius: '1px' }}
                initial={{ height: 0 }}
                whileInView={{ height: (grossCosts[i] / maxVal) * 72 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.08, ease: 'easeOut' as const }}
              />
              {/* Net bar */}
              <motion.div
                className="w-full bg-[hsl(var(--gold))]"
                style={{ borderRadius: '1px' }}
                initial={{ height: 0 }}
                whileInView={{ height: (netCosts[i] / maxVal) * 72 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.08 + 0.1, ease: 'easeOut' as const }}
              />
            </div>
            <p
              className="text-[8px] text-[hsl(var(--ivory)/0.4)] text-center"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {year}
            </p>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-4 mt-3">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-2 bg-[hsl(var(--gold)/0.25)]" />
          <span className="text-[8px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
            Gross Cost
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-2 bg-[hsl(var(--gold))]" />
          <span className="text-[8px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
            Net (after charter offset)
          </span>
        </div>
      </div>
    </div>
  );
}
