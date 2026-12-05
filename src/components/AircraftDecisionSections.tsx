import { Link } from 'react-router';
import { ArrowRight, Check, Minus } from 'lucide-react';
import type { ShowroomAircraft } from '@/lib/showroom-data';
import { formatUsd } from '@/lib/showroom-data';
import {
  SCREENING_MARGIN_PCT,
  buildAcquisitionOptions,
  buildMissionSuitability,
  buildOwnershipConsiderations,
  type RouteFit,
} from '@/lib/aircraft-mission-profile';

const FIT_LABEL: Record<RouteFit, string> = {
  comfortable: 'Within range',
  marginal: 'Marginal',
  beyond: 'Beyond range',
};

const FIT_STYLE: Record<RouteFit, string> = {
  comfortable: 'text-emerald-700',
  marginal: 'text-amber-700',
  beyond: 'text-[hsl(var(--navy)/0.4)]',
};

const heading = { fontFamily: 'var(--font-heading)' } as const;
const sans = { fontFamily: 'var(--font-sans)' } as const;

export default function AircraftDecisionSections({ aircraft }: { aircraft: ShowroomAircraft }) {
  const mission = buildMissionSuitability(aircraft);
  const ownership = buildOwnershipConsiderations(aircraft);
  const options = buildAcquisitionOptions(aircraft);

  return (
    <div className="mt-14 space-y-14" data-testid="aircraft-decision-sections">
      <section aria-labelledby="mission-suitability">
        <h2 id="mission-suitability" className="mb-2 text-xl font-normal text-[hsl(var(--navy))]" style={heading}>Mission Suitability</h2>
        <p className="mb-6 max-w-3xl text-xs text-[hsl(var(--navy)/0.55)]" style={sans}>
          Screened against the published maximum range of {aircraft.maxRangeNm.toLocaleString()} nm with a {SCREENING_MARGIN_PCT}% planning margin.
          This is not a flight plan: payload, weather and fuel reserves reduce real-world range.
        </p>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]" style={sans}>Best suited to</h3>
            <ul className="mb-6">
              {mission.bestFor.map((item) => (
                <li key={item} className="flex items-start gap-3 border-b border-[hsl(var(--gold)/0.2)] py-3">
                  <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[hsl(var(--gold))]" />
                  <span className="text-sm text-[hsl(var(--navy)/0.8)]" style={sans}>{item}</span>
                </li>
              ))}
            </ul>
            {mission.limits.length > 0 && (
              <>
                <h3 className="mb-3 text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]" style={sans}>Consider carefully</h3>
                <ul>
                  {mission.limits.map((item) => (
                    <li key={item} className="flex items-start gap-3 border-b border-[hsl(var(--gold)/0.2)] py-3">
                      <Minus className="mt-0.5 h-4 w-4 flex-shrink-0 text-[hsl(var(--navy)/0.4)]" />
                      <span className="text-sm text-[hsl(var(--navy)/0.7)]" style={sans}>{item}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" style={sans}>
              <caption className="mb-3 text-left text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]">Benchmark sectors</caption>
              <thead>
                <tr className="border-b border-[hsl(var(--navy)/0.2)] text-[10px] uppercase tracking-[0.1em] text-[hsl(var(--navy)/0.5)]">
                  <th scope="col" className="py-2 pr-3 font-normal">Sector</th>
                  <th scope="col" className="py-2 pr-3 text-right font-normal">Distance</th>
                  <th scope="col" className="py-2 pr-3 text-right font-normal">Est. block</th>
                  <th scope="col" className="py-2 font-normal">Fit</th>
                </tr>
              </thead>
              <tbody>
                {mission.routes.map((route) => (
                  <tr key={`${route.from}-${route.to}`} className="border-b border-[hsl(var(--gold)/0.2)]">
                    <td className="py-2 pr-3 text-[hsl(var(--navy)/0.85)]">{route.from} – {route.to}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-[hsl(var(--navy)/0.7)]">{route.distanceNm.toLocaleString()} nm</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-[hsl(var(--navy)/0.7)]">{route.fit === 'beyond' ? '—' : `${route.blockHours} h`}</td>
                    <td className={`py-2 text-xs ${FIT_STYLE[route.fit]}`}>{FIT_LABEL[route.fit]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[10px] italic text-[hsl(var(--navy)/0.45)]" style={sans}>
              Great-circle distance. Block time is distance at published cruise speed plus a 30 minute allowance.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="ownership-considerations">
        <h2 id="ownership-considerations" className="mb-2 text-xl font-normal text-[hsl(var(--navy))]" style={heading}>Ownership and Operating Cost Considerations</h2>
        {ownership.utilization.length > 0 ? (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
            <div className="grid grid-cols-3 content-start gap-3">
              {ownership.utilization.map((step) => (
                <div key={step.hoursPerYear} className="border border-[hsl(var(--gold)/0.25)] bg-white p-4 text-center" style={{ borderRadius: '2px' }}>
                  <p className="text-lg text-[hsl(var(--navy))]" style={heading}>{formatUsd(step.totalPerHourUsd)}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-[0.1em] text-[hsl(var(--navy)/0.5)]" style={sans}>per hour at {step.hoursPerYear} hrs/yr</p>
                </div>
              ))}
              <p className="col-span-3 text-xs text-[hsl(var(--navy)/0.6)]" style={sans}>
                Annual fixed cost {ownership.annualFixedCostUsd !== null ? formatUsd(ownership.annualFixedCostUsd) : 'n/a'} plus variable cost of{' '}
                {ownership.variableCostPerHourUsd !== null ? formatUsd(ownership.variableCostPerHourUsd) : 'n/a'} per flight hour.
              </p>
            </div>
            <ul>
              {ownership.notes.map((note) => (
                <li key={note} className="flex items-start gap-3 border-b border-[hsl(var(--gold)/0.2)] py-3">
                  <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[hsl(var(--gold))]" />
                  <span className="text-sm text-[hsl(var(--navy)/0.75)]" style={sans}>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="max-w-3xl text-sm text-[hsl(var(--navy)/0.65)]" style={sans}>
            Indicative operating costs for this model are not yet on file. Request a program-specific estimate before deciding.
          </p>
        )}
      </section>

      <section aria-labelledby="acquisition-options">
        <h2 id="acquisition-options" className="mb-6 text-xl font-normal text-[hsl(var(--navy))]" style={heading}>Acquisition and Comparison Options</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {options.map((option) => (
            <div key={option.id} className="flex flex-col justify-between border border-[hsl(var(--gold)/0.25)] bg-white p-5" style={{ borderRadius: '2px' }}>
              <div>
                <h3 className="mb-2 text-base text-[hsl(var(--navy))]" style={heading}>{option.title}</h3>
                <p className="mb-4 text-xs leading-relaxed text-[hsl(var(--navy)/0.65)]" style={sans}>{option.detail}</p>
              </div>
              <Link
                to={option.href}
                className="inline-flex items-center gap-2 self-start border-b border-[hsl(var(--gold)/0.5)] pb-0.5 text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--navy))] transition-colors hover:text-[hsl(var(--gold))]"
                style={sans}
              >
                {option.cta} <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[10px] italic text-[hsl(var(--navy)/0.45)]" style={sans}>
          Altivelor is a demonstration platform and does not hold funds or broker transactions. Figures are indicative market references, not offers.
        </p>
      </section>
    </div>
  );
}
