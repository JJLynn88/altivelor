import { type YearlyProjection } from '@/lib/ownership-model';
import { fmtUsd } from '@/lib/ownership-model';

interface Props {
  data: YearlyProjection[];
  showNetCost?: boolean;
}

export default function OwnershipChart({ data, showNetCost = false }: Props) {
  const maxCost = Math.max(...data.map((d) => d.cumulativeCost));
  const maxValue = Math.max(...data.map((d) => d.aircraftValue));
  const maxY = Math.max(maxCost, maxValue) * 1.05;

  const W = 600;
  const H = 260;
  const PAD = { top: 20, right: 20, bottom: 40, left: 70 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;

  const xScale = (i: number) => PAD.left + (i / (data.length - 1)) * chartW;
  const yScale = (v: number) => PAD.top + chartH - (v / maxY) * chartH;

  const costPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xScale(i)},${yScale(d.cumulativeCost)}`)
    .join(' ');
  const netPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xScale(i)},${yScale(d.cumulativeNetCost)}`)
    .join(' ');
  const valuePath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xScale(i)},${yScale(d.aircraftValue)}`)
    .join(' ');

  // Y axis ticks
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    v: maxY * f,
    y: yScale(maxY * f),
  }));

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ minWidth: '320px', maxWidth: '100%' }}
        aria-label="10-year ownership cost projection chart"
        role="img"
      >
        {/* Grid lines */}
        {yTicks.map((t) => (
          <g key={t.v}>
            <line
              x1={PAD.left}
              y1={t.y}
              x2={W - PAD.right}
              y2={t.y}
              stroke="hsl(38.507 36.612% 64.118% / 0.25)"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 6}
              y={t.y + 4}
              textAnchor="end"
              fontSize={9}
              fill="hsl(203.226 49.206% 12.353% / 0.45)"
              fontFamily="var(--font-sans)"
            >
              {fmtUsd(t.v, true)}
            </text>
          </g>
        ))}

        {/* X axis labels */}
        {data.map((d, i) => (
          <text
            key={d.year}
            x={xScale(i)}
            y={H - PAD.bottom + 16}
            textAnchor="middle"
            fontSize={9}
            fill="hsl(203.226 49.206% 12.353% / 0.45)"
            fontFamily="var(--font-sans)"
          >
            Yr {d.year}
          </text>
        ))}

        {/* Aircraft value area */}
        <path
          d={`${valuePath} L${xScale(data.length - 1)},${yScale(0)} L${xScale(0)},${yScale(0)} Z`}
          fill="hsl(38.507 36.612% 64.118% / 0.12)"
        />
        <path d={valuePath} fill="none" stroke="hsl(38.507 36.612% 64.118%)" strokeWidth={2} />

        {/* Cumulative cost line */}
        <path d={costPath} fill="none" stroke="hsl(203.226 49.206% 12.353%)" strokeWidth={2.5} />

        {/* Net cost line (after charter offset) */}
        {showNetCost && (
          <path d={netPath} fill="none" stroke="hsl(160.118 84.08% 39.412%)" strokeWidth={2} strokeDasharray="5,3" />
        )}

        {/* Dots on cost line */}
        {data.map((d, i) => (
          <circle
            key={d.year}
            cx={xScale(i)}
            cy={yScale(d.cumulativeCost)}
            r={3}
            fill="hsl(203.226 49.206% 12.353%)"
          />
        ))}

        {/* Legend */}
        <g transform={`translate(${PAD.left}, ${PAD.top - 8})`}>
          <rect x={0} y={0} width={10} height={3} fill="hsl(203.226 49.206% 12.353%)" />
          <text x={14} y={4} fontSize={8} fill="hsl(203.226 49.206% 12.353% / 0.7)" fontFamily="var(--font-sans)">
            Cumulative cost
          </text>
          <rect x={110} y={0} width={10} height={3} fill="hsl(38.507 36.612% 64.118%)" />
          <text x={124} y={4} fontSize={8} fill="hsl(203.226 49.206% 12.353% / 0.7)" fontFamily="var(--font-sans)">
            Aircraft value
          </text>
          {showNetCost && (
            <>
              <line x1={220} y1={2} x2={230} y2={2} stroke="hsl(160.118 84.08% 39.412%)" strokeWidth={2} strokeDasharray="4,2" />
              <text x={234} y={4} fontSize={8} fill="hsl(203.226 49.206% 12.353% / 0.7)" fontFamily="var(--font-sans)">
                Net cost (after charter)
              </text>
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
