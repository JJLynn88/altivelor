import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import { useState, useMemo, useCallback, useId } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion, AnimatePresence } from 'motion/react';
import { Info, Download, Mail, AlertTriangle, CheckCircle, ChevronRight, Building2 } from 'lucide-react';
import { charter_network } from 'virtual:content';
import { CHARTER_AIRCRAFT_PROFILES, defaultCharterInputs, calculateCharter, buildScenarios, calculateScenarioResults, buildYearlyProjection, fmtUsd, type CharterInputs } from '@/lib/charter-model';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import CharterInputField from '@/components/charter/CharterInputField';
import CharterSectionPanel from '@/components/charter/CharterSectionPanel';
import ScenarioCard from '@/components/charter/ScenarioCard';
import CharterCalendar from '@/components/charter/CharterCalendar';
import OwnershipComparisonBar from '@/components/charter/OwnershipComparisonBar';
import type { CalendarEvent } from '@/components/charter/CharterCalendar';

// ─── Prospective operators (not approved partners) ────────────────────────────

const PROSPECTIVE_OPERATORS = [
  {
    name: 'Ryan Aviation',
    location: 'Nashville, TN (BNA)',
    region: 'Southeast / National',
    notes: 'Under evaluation as a prospective relationship. Not an approved Altivelor partner.',
    status: 'under-evaluation' as const,
  },
  {
    name: 'Jet Linx Aviation',
    location: 'Multiple U.S. bases',
    region: 'National (U.S.)',
    notes: 'Under evaluation as a prospective relationship. Not an approved Altivelor partner.',
    status: 'under-evaluation' as const,
  },
  {
    name: 'Solairus Aviation',
    location: 'Petaluma, CA (O69)',
    region: 'National (U.S.)',
    notes: 'Under evaluation as a prospective relationship. Not an approved Altivelor partner.',
    status: 'under-evaluation' as const,
  },
  {
    name: 'Wheels Up',
    location: 'New York, NY',
    region: 'National (U.S.) / International',
    notes: 'Under evaluation as a prospective relationship. Not an approved Altivelor partner.',
    status: 'under-evaluation' as const,
  },
  {
    name: 'VistaJet',
    location: 'Malta / Global',
    region: 'International',
    notes: 'Under evaluation as a prospective relationship. Not an approved Altivelor partner.',
    status: 'under-evaluation' as const,
  },
];

type ActiveScenario = 'conservative' | 'moderate' | 'aggressive';
type ActiveTab = 'calculator' | 'calendar' | 'proposals';

// ─── Page ─────────────────────────────────────────────────────────────────────

/** Charter profiles are size categories; the hero illustrates one representative catalog aircraft per category. */
const REPRESENTATIVE_SHOWROOM_ID: Record<string, string> = {
  light: 'phenom-300e',
  midsize: 'citation-xls-gen2',
  'super-midsize': 'citation-latitude',
  large: 'g500',
  'ultra-long': 'g700',
};

export default function CharterNetworkPage() {
  const uid = useId();
  const [searchParams] = useSearchParams();

  // Map showroom aircraft ID → charter profile ID via cabinClass
  function showroomIdToCharterProfileId(aircraftId: string): string {
    const aircraft = SHOWROOM_AIRCRAFT.find((a) => a.id === aircraftId);
    if (!aircraft) return CHARTER_AIRCRAFT_PROFILES[2].id;
    const cls = aircraft.cabinClass;
    if (cls === 'Turboprop' || cls === 'Light Jet') return 'light';
    if (cls === 'Midsize Jet') return 'midsize';
    if (cls === 'Super Midsize Jet') return 'super-midsize';
    if (cls === 'Large Cabin Jet') return 'large';
    return 'ultra-long'; // Ultra Long Range
  }

  // Aircraft profile — pre-select from ?aircraft= query param if present
  const [profileId, setProfileId] = useState(() => {
    const paramAircraftId = searchParams.get('aircraft');
    if (paramAircraftId) return showroomIdToCharterProfileId(paramAircraftId);
    return CHARTER_AIRCRAFT_PROFILES[2].id;
  });
  const profile = CHARTER_AIRCRAFT_PROFILES.find((p) => p.id === profileId) ?? CHARTER_AIRCRAFT_PROFILES[2];

  // Inputs
  const [inputs, setInputs] = useState<CharterInputs>(() => defaultCharterInputs(profile, 200));

  const handleProfileChange = useCallback((id: string) => {
    const p = CHARTER_AIRCRAFT_PROFILES.find((x) => x.id === id) ?? CHARTER_AIRCRAFT_PROFILES[2];
    setProfileId(id);
    setInputs(defaultCharterInputs(p, inputs.annualPersonalHours));
  }, [inputs.annualPersonalHours]);

  const set = useCallback((patch: Partial<CharterInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  }, []);

  // Results
  const results = useMemo(() => calculateCharter(inputs), [inputs]);
  const scenarios = useMemo(() => buildScenarios(inputs), [inputs]);
  const scenarioResults = useMemo(() => ({
    conservative: calculateScenarioResults(inputs, scenarios.conservative),
    moderate: calculateScenarioResults(inputs, scenarios.moderate),
    aggressive: calculateScenarioResults(inputs, scenarios.aggressive),
  }), [inputs, scenarios]);
  const projection = useMemo(() => buildYearlyProjection(inputs, 5), [inputs]);

  const [activeScenario, setActiveScenario] = useState<ActiveScenario>('moderate');
  const [activeTab, setActiveTab] = useState<ActiveTab>('calculator');

  // Calendar
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const addEvent = useCallback((ev: Omit<CalendarEvent, 'id'>) => {
    setCalendarEvents((prev) => [...prev, { ...ev, id: `${uid}-${Date.now()}` }]);
  }, [uid]);
  const removeEvent = useCallback((id: string) => {
    setCalendarEvents((prev) => prev.filter((e) => e.id !== id));
  }, []);

  // Proposal form
  const [proposalForm, setProposalForm] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    aircraftManufacturer: '', aircraftModel: '', aircraftYear: '',
    homeAirportIata: '', homeAirportName: '',
    annualPersonalHours: String(inputs.annualPersonalHours),
    targetCharterHoursPerYear: String(inputs.annualBillableCharterHours),
    additionalNotes: '',
  });
  const [proposalStatus, setProposalStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [proposalError, setProposalError] = useState('');

  const handleProposalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProposalStatus('submitting');
    setProposalError('');
    try {
      const res = await fetch('/api/charter-proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...proposalForm,
          aircraftYear: proposalForm.aircraftYear ? Number(proposalForm.aircraftYear) : undefined,
          annualPersonalHours: Number(proposalForm.annualPersonalHours),
          targetCharterHoursPerYear: Number(proposalForm.targetCharterHoursPerYear),
        }),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? 'Submission failed');
      }
      setProposalStatus('success');
    } catch (err) {
      setProposalStatus('error');
      setProposalError(err instanceof Error ? err.message : 'An error occurred. Please try again.');
    }
  };

  // Calendar stats
  const personalDays = calendarEvents.filter((e) => e.type === 'personal').length;
  const availableDays = calendarEvents.filter((e) => e.type === 'available').length;
  const maintenanceDays = calendarEvents.filter((e) => e.type === 'maintenance').length;
  const confirmedCharters = calendarEvents.filter((e) => e.type === 'confirmed_charter').length;

  return (
    <>
      <Helmet>
        <title>Charter Network — Altivelor Private Aviation</title>
        <meta name="description" content="Model charter revenue offset for your private aircraft. Interactive calculator, availability calendar, and operator proposal marketplace." />
        <meta property="og:title" content="Charter Network — Altivelor" />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero — aircraft photo + identity */}
        <section className="relative bg-[hsl(var(--navy-deep))] pt-16 overflow-hidden">
          {/* Full-bleed aircraft photograph */}
          <div className="relative w-full" style={{ aspectRatio: '16/7', maxHeight: '520px' }}>
            {(() => {
              const aircraft = SHOWROOM_AIRCRAFT.find((entry) => entry.id === (REPRESENTATIVE_SHOWROOM_ID[profileId] ?? profileId));
              if (!aircraft) return null;
              return (
                <>
                  <AircraftExteriorMedia aircraft={aircraft} loading="eager" width={1440} height={630} />
                  <span className="absolute right-3 top-3 z-10 border border-[hsl(var(--gold)/0.45)] bg-[hsl(var(--navy-deep)/0.9)] px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-[hsl(var(--ivory)/0.85)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    Representative type · {aircraft.fullName}
                  </span>
                </>
              );
            })()}
            {/* Gradient: transparent top → navy bottom */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/30 to-[hsl(var(--navy-deep))] pointer-events-none" />
          </div>

          {/* Identity block below photo */}
          <div className="relative max-w-[1440px] mx-auto px-6 lg:px-12 pt-8 pb-10">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
              {charter_network.eyebrow}
            </p>
            <h1 className="text-4xl md:text-5xl font-normal text-[hsl(var(--ivory))] mb-3 max-w-3xl leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
              {charter_network.heading}
            </h1>
            <div className="h-px w-24 bg-[hsl(var(--gold))] mb-4" />
            <p className="text-sm font-light text-[hsl(var(--ivory)/0.6)] max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              {charter_network.subheading}
            </p>
            <div className="mt-4 flex items-start gap-2 text-[10px] text-[hsl(var(--ivory)/0.4)] max-w-2xl" style={{ fontFamily: 'var(--font-sans)' }}>
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <span>{charter_network.advisoryNote}</span>
            </div>
          </div>
        </section>

        {/* Tab nav */}
        <div className="bg-[hsl(var(--navy)/0.97)] border-b border-[hsl(var(--gold)/0.2)] sticky top-0 z-20">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="flex min-w-0 max-w-full gap-0 overflow-x-auto">
              {([
                { id: 'calculator', label: 'Revenue Calculator' },
                { id: 'calendar', label: 'Availability Calendar' },
                { id: 'proposals', label: 'Request Proposals' },
              ] as { id: ActiveTab; label: string }[]).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={[
                    'px-5 py-3.5 text-[9px] tracking-[0.15em] uppercase whitespace-nowrap transition-all duration-200 border-b-2 -mb-px',
                    activeTab === tab.id
                      ? 'border-[hsl(var(--gold))] text-[hsl(var(--gold))]'
                      : 'border-transparent text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >

            {/* ── CALCULATOR TAB ── */}
            {activeTab === 'calculator' && (
              <section className="bg-[hsl(var(--ivory))] py-8">
                <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
                  <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6">

                    {/* Inputs */}
                    <div className="min-w-0">
                      {/* Aircraft selector */}
                      <div className="bg-[hsl(var(--navy))] p-4 mb-4" style={{ borderRadius: '2px' }}>
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                          Aircraft category
                        </p>
                        <select
                          aria-label="Aircraft category"
                          value={profileId}
                          onChange={(e) => handleProfileChange(e.target.value)}
                          className="w-full bg-white/10 border border-[hsl(var(--gold)/0.4)] text-[hsl(var(--ivory))] px-3 py-2 text-sm focus:outline-none focus:border-[hsl(var(--gold))]"
                          style={{ fontFamily: 'var(--font-heading)', borderRadius: '1px' }}
                        >
                          {CHARTER_AIRCRAFT_PROFILES.map((p) => (
                            <option key={p.id} value={p.id} className="bg-white text-[hsl(var(--navy))]">
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <div>
                            <p className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Typical charter rate</p>
                            <p className="text-xs text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(profile.typicalCharterRatePerHour)}/hr</p>
                          </div>
                          <div>
                            <p className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Typical mgmt fee</p>
                            <p className="text-xs text-[hsl(var(--ivory)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(profile.typicalManagementFeePerMonth)}/mo</p>
                          </div>
                        </div>
                      </div>

                      {/* Usage */}
                      <CharterSectionPanel title="Aircraft Usage" eyebrow="Section 1" defaultOpen>
                        <div className="grid grid-cols-2 gap-x-3 mt-2">
                          <CharterInputField label="Annual personal hours" value={inputs.annualPersonalHours} onChange={(v) => set({ annualPersonalHours: v })} suffix="hrs/yr" step={25} />
                          <CharterInputField label="Annual charter hours" value={inputs.annualBillableCharterHours} onChange={(v) => set({ annualBillableCharterHours: v })} suffix="hrs/yr" step={25} note="Billable hours only" />
                          <CharterInputField label="Repositioning hours" value={inputs.repositioningFlightHoursPerYear} onChange={(v) => set({ repositioningFlightHoursPerYear: v })} suffix="hrs/yr" step={5} note="Unbilled ferry flights" />
                          <CharterInputField label="Existing ownership cost" value={inputs.annualOwnershipCostWithoutCharter} onChange={(v) => set({ annualOwnershipCostWithoutCharter: v })} prefix="$" step={10000} note="From Ownership Intelligence" />
                        </div>
                      </CharterSectionPanel>

                      {/* Revenue */}
                      <CharterSectionPanel title="Charter Revenue" eyebrow="Section 2" total={fmtUsd(results.grossCharterRevenue, true)}>
                        <div className="grid grid-cols-2 gap-x-3 mt-2">
                          <CharterInputField label="Avg charter rate" value={inputs.averageCharterRatePerHour} onChange={(v) => set({ averageCharterRatePerHour: v })} prefix="$" suffix="/hr" step={250} />
                          <CharterInputField label="Operator rev share" value={inputs.charterOperatorRevSharePct} onChange={(v) => set({ charterOperatorRevSharePct: v })} suffix="%" step={1} note="% of gross to operator" />
                        </div>
                        <div className="mt-2 p-2 bg-[hsl(var(--ivory))] border border-[hsl(var(--gold)/0.2)]" style={{ borderRadius: '1px' }}>
                          <div className="flex justify-between text-[9px]" style={{ fontFamily: 'var(--font-sans)' }}>
                            <span className="text-[hsl(var(--navy)/0.5)]">Gross revenue</span>
                            <span className="text-[hsl(var(--navy))] font-medium tabular-nums">{fmtUsd(results.grossCharterRevenue)}</span>
                          </div>
                          <div className="flex justify-between text-[9px] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>
                            <span className="text-[hsl(var(--navy)/0.5)]">Operator share ({inputs.charterOperatorRevSharePct}%)</span>
                            <span className="text-[hsl(var(--navy)/0.6)] tabular-nums">−{fmtUsd(results.operatorRevShare)}</span>
                          </div>
                          <div className="flex justify-between text-[9px] mt-1 pt-1 border-t border-[hsl(var(--gold)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
                            <span className="text-[hsl(var(--navy))] font-medium">Net to owner</span>
                            <span className="text-[hsl(var(--navy))] font-medium tabular-nums">{fmtUsd(results.netRevenueToOwner)}</span>
                          </div>
                        </div>
                      </CharterSectionPanel>

                      {/* Management fees */}
                      <CharterSectionPanel title="Management Fees" eyebrow="Section 3" total={fmtUsd(results.managementFees, true)}>
                        <div className="mt-2">
                          <CharterInputField label="Monthly management fee" value={inputs.aircraftManagementFeePerMonth} onChange={(v) => set({ aircraftManagementFeePerMonth: v })} prefix="$" suffix="/mo" step={500} note="Fixed fee to charter operator" />
                        </div>
                      </CharterSectionPanel>

                      {/* Operating costs */}
                      <CharterSectionPanel title="Incremental Operating Costs" eyebrow="Section 4" total={fmtUsd(results.fuelCosts + results.maintenanceReserveCosts + results.engineReserveCosts + results.additionalCrewCosts, true)}>
                        <p className="text-[9px] text-[hsl(var(--navy)/0.5)] mb-2 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                          Per-hour costs applied to billable charter hours only.
                        </p>
                        <div className="grid grid-cols-2 gap-x-3">
                          <CharterInputField label="Fuel cost" value={inputs.fuelCostPerHour} onChange={(v) => set({ fuelCostPerHour: v })} prefix="$" suffix="/hr" step={10} />
                          <CharterInputField label="Maintenance reserve" value={inputs.maintenanceReservePerHour} onChange={(v) => set({ maintenanceReservePerHour: v })} prefix="$" suffix="/hr" step={5} note="Incremental above personal use" />
                          <CharterInputField label="Engine reserve" value={inputs.engineReservePerHour} onChange={(v) => set({ engineReservePerHour: v })} prefix="$" suffix="/hr" step={5} />
                          <CharterInputField label="Additional crew" value={inputs.additionalCrewCostPerHour} onChange={(v) => set({ additionalCrewCostPerHour: v })} prefix="$" suffix="/hr" step={10} note="Contract crew for charter ops" />
                          <CharterInputField label="Repositioning fuel" value={inputs.repositioningFuelCostPerHour} onChange={(v) => set({ repositioningFuelCostPerHour: v })} prefix="$" suffix="/hr" step={10} />
                        </div>
                      </CharterSectionPanel>

                      {/* Annual incremental */}
                      <CharterSectionPanel title="Annual Incremental Costs" eyebrow="Section 5" total={fmtUsd(results.commercialInsurance + results.charterOnboarding + results.incrementalMaintenance + results.incrementalDepreciation, true)}>
                        <div className="grid grid-cols-2 gap-x-3 mt-2">
                          <CharterInputField label="Commercial insurance" value={inputs.commercialInsurancePremiumPerYear} onChange={(v) => set({ commercialInsurancePremiumPerYear: v })} prefix="$" step={1000} note="Incremental above personal policy" />
                          <CharterInputField label="Charter onboarding" value={inputs.charterOnboardingCostPerYear} onChange={(v) => set({ charterOnboardingCostPerYear: v })} prefix="$" step={500} note="Listing fees, compliance, marketing" />
                          <CharterInputField label="Incremental maintenance" value={inputs.incrementalMaintenancePerYear} onChange={(v) => set({ incrementalMaintenancePerYear: v })} prefix="$" step={1000} note="Additional wear from charter use" />
                          <CharterInputField label="Incremental depreciation" value={inputs.incrementalDepreciationPerYear} onChange={(v) => set({ incrementalDepreciationPerYear: v })} prefix="$" step={1000} note="Accelerated value loss from charter" />
                        </div>
                      </CharterSectionPanel>
                    </div>

                    {/* Results */}
                    <div className="min-w-0">
                      {/* KPI strip */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                        {[
                          { label: 'Gross charter revenue', value: fmtUsd(results.grossCharterRevenue, true), dark: true },
                          { label: 'Net charter contribution', value: fmtUsd(results.netCharterContribution, true), dark: true, positive: results.netCharterContribution > 0 },
                          { label: 'Remaining ownership cost', value: fmtUsd(results.remainingOwnershipCost, true), dark: false },
                          { label: 'Cost reduction', value: `${Math.max(0, results.effectiveOwnershipCostReduction).toFixed(0)}%`, dark: false },
                        ].map((kpi) => (
                          <div key={kpi.label} className={['p-4', kpi.dark ? 'bg-[hsl(var(--navy))]' : 'bg-white border border-[hsl(var(--gold)/0.3)]'].join(' ')} style={{ borderRadius: '2px' }}>
                            <p className={['text-[8px] tracking-[0.1em] uppercase mb-1', kpi.dark ? 'text-[hsl(var(--ivory)/0.4)]' : 'text-[hsl(var(--navy)/0.4)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
                              {kpi.label}
                            </p>
                            <p className={['text-xl font-normal tabular-nums', kpi.dark ? (kpi.positive !== undefined ? (kpi.positive ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--destructive))]') : 'text-[hsl(var(--ivory))]') : 'text-[hsl(var(--navy))]'].join(' ')} style={{ fontFamily: 'var(--font-heading)' }}>
                              {kpi.value}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Ownership comparison */}
                      <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5 mb-4" style={{ borderRadius: '2px' }}>
                        <OwnershipComparisonBar
                          withoutCharter={inputs.annualOwnershipCostWithoutCharter}
                          withCharter={results.remainingOwnershipCost}
                          label="Annual ownership cost: with vs. without charter"
                        />
                      </div>

                      {/* Scenarios */}
                      <div className="mb-4">
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                          Utilization scenarios
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {(['conservative', 'moderate', 'aggressive'] as ActiveScenario[]).map((s) => (
                            <ScenarioCard
                              key={s}
                              scenario={scenarios[s]}
                              results={scenarioResults[s]}
                              baseOwnershipCost={inputs.annualOwnershipCostWithoutCharter}
                              isActive={activeScenario === s}
                              onClick={() => setActiveScenario(s)}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Hourly economics */}
                      <div className="bg-[hsl(var(--navy))] p-5 mb-4" style={{ borderRadius: '2px' }}>
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                          Hourly economics
                        </p>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          {[
                            { label: 'Gross rate/hr', value: fmtUsd(inputs.averageCharterRatePerHour) },
                            { label: 'Net revenue/hr', value: fmtUsd(results.grossRevenuePerHour * (1 - inputs.charterOperatorRevSharePct / 100)) },
                            { label: 'Net contribution/hr', value: fmtUsd(results.netContributionPerHour) },
                            { label: 'Break-even hours', value: `${Math.ceil(results.breakEvenCharterHours)} hrs` },
                          ].map((item) => (
                            <div key={item.label}>
                              <p className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{item.label}</p>
                              <p className="text-xl font-normal text-[hsl(var(--ivory))] tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>{item.value}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Cost breakdown */}
                      <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5 mb-4" style={{ borderRadius: '2px' }}>
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                          Incremental cost breakdown
                        </p>
                        {[
                          { label: 'Management fees', v: results.managementFees },
                          { label: 'Fuel costs', v: results.fuelCosts },
                          { label: 'Maintenance reserves', v: results.maintenanceReserveCosts },
                          { label: 'Engine reserves', v: results.engineReserveCosts },
                          { label: 'Additional crew', v: results.additionalCrewCosts },
                          { label: 'Repositioning costs', v: results.repositioningCosts },
                          { label: 'Commercial insurance', v: results.commercialInsurance },
                          { label: 'Charter onboarding', v: results.charterOnboarding },
                          { label: 'Incremental maintenance', v: results.incrementalMaintenance },
                          { label: 'Incremental depreciation', v: results.incrementalDepreciation },
                        ].filter((r) => r.v > 0).map((row, i) => (
                          <div key={row.label} className={['flex items-center justify-between py-2 px-3', i % 2 === 0 ? 'bg-[hsl(var(--ivory))]' : 'bg-white'].join(' ')}>
                            <span className="text-xs text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                            <span className="text-xs tabular-nums text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.v)}</span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between py-2.5 px-3 bg-[hsl(var(--navy))] mt-1" style={{ borderRadius: '1px' }}>
                          <span className="text-xs text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Total incremental costs</span>
                          <span className="text-sm font-medium text-[hsl(var(--gold))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(results.totalIncrementalCosts)}</span>
                        </div>
                      </div>

                      {/* 5-year projection */}
                      <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5 mb-4" style={{ borderRadius: '2px' }}>
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                          5-year charter contribution projection
                        </p>
                        <div className="w-full min-w-0 max-w-full overflow-x-auto">
                          <table className="w-full border-collapse" style={{ minWidth: '480px' }}>
                            <thead>
                              <tr className="bg-[hsl(var(--navy))]">
                                {['Year', 'Charter Hrs', 'Gross Revenue', 'Net Contribution', 'Remaining Cost', 'Cumulative'].map((h) => (
                                  <th key={h} className="py-2 px-3 text-left text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {projection.map((row, i) => (
                                <tr key={row.year} className={i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'}>
                                  <td className="py-2 px-3 text-xs font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{row.year}</td>
                                  <td className="py-2 px-3 text-xs text-[hsl(var(--navy)/0.7)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{row.charterHours}</td>
                                  <td className="py-2 px-3 text-xs text-[hsl(var(--navy)/0.7)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.grossRevenue, true)}</td>
                                  <td className={['py-2 px-3 text-xs font-medium tabular-nums', row.netContribution >= 0 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--destructive))]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
                                    {row.netContribution >= 0 ? '+' : ''}{fmtUsd(row.netContribution, true)}
                                  </td>
                                  <td className="py-2 px-3 text-xs text-[hsl(var(--navy)/0.7)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.remainingOwnershipCost, true)}</td>
                                  <td className="py-2 px-3 text-xs font-medium text-[hsl(var(--gold))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.cumulativeNetContribution, true)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <p className="mt-3 text-[8px] italic text-[hsl(var(--navy)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>
                          {charter_network.revenueDisclaimer}
                        </p>
                      </div>

                      {/* CTAs */}
                      <div className="flex flex-wrap gap-3">
                        <button
                          className="flex items-center gap-2 px-5 py-3 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[10px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                          onClick={() => setActiveTab('proposals')}
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                          {charter_network.proposalCta}
                        </button>
                        <button
                          className="flex items-center gap-2 px-5 py-3 border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--navy))] text-[10px] tracking-[0.15em] uppercase hover:border-[hsl(var(--navy))] transition-all duration-200"
                          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                          onClick={() => window.print()}
                        >
                          <Download className="w-3.5 h-3.5" />
                          {charter_network.downloadLabel}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ── CALENDAR TAB ── */}
            {activeTab === 'calendar' && (
              <section className="bg-[hsl(var(--ivory))] py-8">
                <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
                  <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
                    <div>
                      <div className="mb-4">
                        <h2 className="text-2xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
                          {charter_network.calendarHeading}
                        </h2>
                        <p className="text-sm text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                          {charter_network.calendarDescription}
                        </p>
                      </div>
                      <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5" style={{ borderRadius: '2px' }}>
                        <CharterCalendar
                          events={calendarEvents}
                          onAddEvent={addEvent}
                          onRemoveEvent={removeEvent}
                        />
                      </div>
                    </div>

                    {/* Calendar stats + preferences */}
                    <div>
                      <div className="bg-[hsl(var(--navy))] p-5 mb-4" style={{ borderRadius: '2px' }}>
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                          Calendar summary
                        </p>
                        {[
                          { label: 'Personal travel', count: personalDays, color: 'bg-[hsl(var(--navy)/0.6)]' },
                          { label: 'Available for charter', count: availableDays, color: 'bg-[hsl(var(--success)/0.5)]' },
                          { label: 'Maintenance', count: maintenanceDays, color: 'bg-[hsl(var(--warning)/0.5)]' },
                          { label: 'Confirmed charters', count: confirmedCharters, color: 'bg-[hsl(var(--gold)/0.6)]' },
                        ].map((s) => (
                          <div key={s.label} className="flex items-center justify-between py-2 border-b border-[hsl(var(--gold)/0.1)] last:border-0">
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 ${s.color}`} style={{ borderRadius: '1px' }} />
                              <span className="text-xs text-[hsl(var(--ivory)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{s.label}</span>
                            </div>
                            <span className="text-xs font-medium text-[hsl(var(--ivory))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{s.count} day{s.count !== 1 ? 's' : ''}</span>
                          </div>
                        ))}
                      </div>

                      {/* Preferences */}
                      <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5" style={{ borderRadius: '2px' }}>
                        <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                          Charter preferences
                        </p>
                        <div className="flex flex-col gap-3">
                          <CharterInputField
                            label="Max annual charter hours"
                            value={inputs.annualBillableCharterHours}
                            onChange={(v) => set({ annualBillableCharterHours: v })}
                            suffix="hrs"
                            step={25}
                          />
                          <div>
                            <label htmlFor="charter-calendar-minimum-notice" className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                              Min. booking notice
                            </label>
                            <select
                              id="charter-calendar-minimum-notice"
                              className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-2 py-1.5 text-xs text-[hsl(var(--navy))] focus:outline-none"
                              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                            >
                              <option value="24">24 hours</option>
                              <option value="48" selected>48 hours</option>
                              <option value="72">72 hours</option>
                              <option value="168">1 week</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor="charter-calendar-restrictions" className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                              Operating restrictions
                            </label>
                            <textarea
                              id="charter-calendar-restrictions"
                              rows={3}
                              placeholder="e.g. No international operations, no pet transport, no smoking"
                              className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-2 py-1.5 text-xs text-[hsl(var(--navy))] focus:outline-none placeholder:text-[hsl(var(--navy)/0.3)] resize-none"
                              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ── PROPOSALS TAB ── */}
            {activeTab === 'proposals' && (
              <section className="bg-[hsl(var(--ivory))] py-8">
                <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
                  <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-8">

                    {/* Left: form */}
                    <div>
                      <div className="mb-6">
                        <h2 className="text-2xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
                          {charter_network.proposalHeading}
                        </h2>
                        <p className="text-sm text-[hsl(var(--navy)/0.6)] leading-relaxed mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                          {charter_network.proposalDescription}
                        </p>
                        <div className="flex items-start gap-2 p-3 bg-[hsl(var(--warning)/0.08)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
                          <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                          <p className="text-[9px] text-[hsl(var(--navy)/0.7)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                            {charter_network.proposalDisclaimer}
                          </p>
                        </div>
                      </div>

                      {proposalStatus === 'success' ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                          <CheckCircle className="w-10 h-10 text-[hsl(var(--success))] mb-4" />
                          <h3 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
                            Proposal request received
                          </h3>
                          <p className="text-sm text-[hsl(var(--navy)/0.6)] max-w-md leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                            Altivelor will review your aircraft profile and contact qualified operators on your behalf. You will receive competing proposals for your review and evaluation.
                          </p>
                          <button
                            onClick={() => setProposalStatus('idle')}
                            className="mt-6 px-5 py-2.5 border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--navy))] text-[9px] tracking-[0.15em] uppercase hover:border-[hsl(var(--navy))] transition-all"
                            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                          >
                            Submit another request
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleProposalSubmit} className="bg-white border border-[hsl(var(--gold)/0.3)] p-6" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                            Your information
                          </p>
                          <div className="grid grid-cols-2 gap-4 mb-6">
                            {[
                              { label: 'First name', key: 'firstName', required: true, placeholder: 'James' },
                              { label: 'Last name', key: 'lastName', required: true, placeholder: 'Harrison' },
                              { label: 'Email address', key: 'email', required: true, placeholder: 'james@example.com', type: 'email' },
                              { label: 'Phone', key: 'phone', required: false, placeholder: '+1 (615) 555-0100', type: 'tel' },
                            ].map((f) => (
                              <div key={f.key} className={f.key === 'email' ? 'col-span-2' : ''}>
                                <label htmlFor={`charter-proposal-${f.key}`} className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                                  {f.label}{f.required && <span className="text-[hsl(var(--destructive))] ml-0.5">*</span>}
                                </label>
                                <input
                                  id={`charter-proposal-${f.key}`}
                                  type={f.type ?? 'text'}
                                  required={f.required}
                                  placeholder={f.placeholder}
                                  value={proposalForm[f.key as keyof typeof proposalForm]}
                                  onChange={(e) => setProposalForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                                  className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-xs text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))] placeholder:text-[hsl(var(--navy)/0.3)]"
                                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                                />
                              </div>
                            ))}
                          </div>

                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                            Aircraft details
                          </p>
                          <div className="grid grid-cols-2 gap-4 mb-6">
                            {[
                              { label: 'Manufacturer', key: 'aircraftManufacturer', required: true, placeholder: 'Gulfstream' },
                              { label: 'Model', key: 'aircraftModel', required: true, placeholder: 'G500' },
                              { label: 'Year', key: 'aircraftYear', required: false, placeholder: '2021', type: 'number' },
                              { label: 'Home airport (ICAO/IATA)', key: 'homeAirportIata', required: false, placeholder: 'BNA' },
                              { label: 'Home airport name', key: 'homeAirportName', required: false, placeholder: 'Nashville International' },
                            ].map((f) => (
                              <div key={f.key} className={f.key === 'homeAirportName' ? 'col-span-2' : ''}>
                                <label htmlFor={`charter-proposal-${f.key}`} className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                                  {f.label}{f.required && <span className="text-[hsl(var(--destructive))] ml-0.5">*</span>}
                                </label>
                                <input
                                  id={`charter-proposal-${f.key}`}
                                  type={f.type ?? 'text'}
                                  required={f.required}
                                  placeholder={f.placeholder}
                                  value={proposalForm[f.key as keyof typeof proposalForm]}
                                  onChange={(e) => setProposalForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                                  className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-xs text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))] placeholder:text-[hsl(var(--navy)/0.3)]"
                                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                                />
                              </div>
                            ))}
                          </div>

                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                            Charter objectives
                          </p>
                          <div className="grid grid-cols-2 gap-4 mb-6">
                            <div>
                              <label htmlFor="charter-proposal-annual-personal-hours" className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                                Annual personal hours
                              </label>
                              <input
                                id="charter-proposal-annual-personal-hours"
                                type="number"
                                value={proposalForm.annualPersonalHours}
                                onChange={(e) => setProposalForm((prev) => ({ ...prev, annualPersonalHours: e.target.value }))}
                                className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-xs text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                              />
                            </div>
                            <div>
                              <label htmlFor="charter-proposal-target-charter-hours" className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                                Target charter hours/yr
                              </label>
                              <input
                                id="charter-proposal-target-charter-hours"
                                type="number"
                                value={proposalForm.targetCharterHoursPerYear}
                                onChange={(e) => setProposalForm((prev) => ({ ...prev, targetCharterHoursPerYear: e.target.value }))}
                                className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-xs text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                              />
                            </div>
                            <div className="col-span-2">
                              <label htmlFor="charter-proposal-additional-notes" className="block text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                                Additional notes
                              </label>
                              <textarea
                                id="charter-proposal-additional-notes"
                                rows={4}
                                value={proposalForm.additionalNotes}
                                onChange={(e) => setProposalForm((prev) => ({ ...prev, additionalNotes: e.target.value }))}
                                placeholder="Operating restrictions, preferred destinations, special requirements..."
                                className="w-full border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-xs text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))] placeholder:text-[hsl(var(--navy)/0.3)] resize-none"
                                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                              />
                            </div>
                          </div>

                          {proposalStatus === 'error' && (
                            <div className="mb-4 p-3 bg-[hsl(var(--destructive)/0.08)] border border-[hsl(var(--destructive)/0.3)]" style={{ borderRadius: '1px' }}>
                              <p className="text-xs text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{proposalError}</p>
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={proposalStatus === 'submitting'}
                            className="w-full py-3 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
                            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                          >
                            {proposalStatus === 'submitting' ? 'Submitting...' : charter_network.proposalCta}
                          </button>
                          <p className="mt-3 text-[9px] text-center text-[hsl(var(--navy)/0.4)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                            By submitting this form, you authorize Altivelor to share your aircraft profile with qualified charter management operators for the purpose of soliciting competing management proposals.
                          </p>
                        </form>
                      )}
                    </div>

                    {/* Right: operators */}
                    <div>
                      <div className="mb-4">
                        <h3 className="text-lg font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
                          {charter_network.operatorsHeading}
                        </h3>
                        <div className="flex items-start gap-2 p-3 bg-[hsl(var(--navy)/0.04)] border border-[hsl(var(--gold)/0.3)]" style={{ borderRadius: '1px' }}>
                          <Info className="w-3.5 h-3.5 text-[hsl(var(--navy)/0.4)] flex-shrink-0 mt-0.5" />
                          <p className="text-[9px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                            {charter_network.operatorsNote}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3">
                        {PROSPECTIVE_OPERATORS.map((op) => (
                          <div key={op.name} className="bg-white border border-[hsl(var(--gold)/0.3)] p-4" style={{ borderRadius: '2px' }}>
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 bg-[hsl(var(--navy)/0.08)] flex items-center justify-center flex-shrink-0" style={{ borderRadius: '1px' }}>
                                <Building2 className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>{op.name}</p>
                                <p className="text-[9px] text-[hsl(var(--navy)/0.5)] mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>{op.location}</p>
                                <p className="text-[9px] text-[hsl(var(--navy)/0.4)] mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Coverage: {op.region}</p>
                              </div>
                              <div className="flex-shrink-0">
                                <span className="text-[8px] tracking-[0.1em] uppercase px-2 py-1 bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border border-[hsl(var(--warning)/0.3)]" style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
                                  Under evaluation
                                </span>
                              </div>
                            </div>
                            <p className="mt-2 text-[9px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                              {op.notes}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 p-4 bg-[hsl(var(--navy))] text-center" style={{ borderRadius: '2px' }}>
                        <p className="text-[9px] text-[hsl(var(--ivory)/0.5)] mb-3 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                          Are you a qualified charter management operator interested in the Altivelor network?
                        </p>
                        <Link to="/private-office#consultation" className="flex items-center gap-2 mx-auto px-4 py-2 border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] text-[9px] tracking-[0.1em] uppercase no-underline hover:bg-[hsl(var(--gold)/0.1)] transition-all" style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
                          <Mail className="w-3 h-3" />
                          Operator inquiry
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

          </motion.div>
        </AnimatePresence>

        {/* Disclaimer */}
        <section className="bg-[hsl(var(--navy))] py-8">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <p className="text-[10px] text-[hsl(var(--ivory)/0.4)] leading-relaxed max-w-4xl" style={{ fontFamily: 'var(--font-sans)' }}>
              <strong className="text-[hsl(var(--ivory)/0.6)]">Important disclaimer:</strong> {charter_network.revenueDisclaimer} Commercial charter flights must be conducted by operators holding appropriate FAA or equivalent authority and exercising full operational control. Altivelor does not hold an Air Carrier Certificate and does not operate charter flights. All operator relationships are subject to independent verification of credentials, safety records, and operating authority before any agreement is established.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
