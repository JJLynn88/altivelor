import { useState, useMemo, useCallback, useEffect } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useLocation, useSearchParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Info,
  Download,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { ownership_intelligence } from 'virtual:content';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import {
  AIRCRAFT_PROFILES,
  defaultInputsForProfile,
  calculateOwnership,
  fmtUsd,
  OWNERSHIP_VALUE_STATUS,
  type OwnershipInputs,
} from '@/lib/ownership-model';
import InputField from '@/components/ownership/InputField';
import SectionPanel from '@/components/ownership/SectionPanel';
import MetricCard from '@/components/ownership/MetricCard';
import OwnershipChart from '@/components/ownership/OwnershipChart';
import CostBreakdownBar from '@/components/ownership/CostBreakdownBar';
import OwnershipScenarioDashboard from '@/components/ownership/OwnershipScenarioDashboard';

// ─── Comparison modes ─────────────────────────────────────────────────────────

type ComparisonMode = 'outright' | 'financed' | 'fractional' | 'charter';

const COMPARISON_LABELS = (mode: ComparisonMode): string => {
  if (mode === 'outright') return ownership_intelligence.compOutright;
  if (mode === 'financed') return ownership_intelligence.compFinanced;
  if (mode === 'fractional') return ownership_intelligence.compFractional;
  return ownership_intelligence.compCharter;
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function OwnershipIntelligencePage() {
  const [searchParams] = useSearchParams();
  return searchParams.get('view') === 'illustrative' ? <IllustrativeCalculator /> : <OwnershipScenarioDashboard />;
}

function IllustrativeCalculator() {
  // Pre-select aircraft from ?aircraft= query param (passed from Virtual Showroom)
  const [searchParams] = useSearchParams();
  const aircraftParam = searchParams.get('aircraft');
  const requestedAircraft = SHOWROOM_AIRCRAFT.find((aircraft) => aircraft.id === aircraftParam || aircraft.fullName === aircraftParam);
  const requestedProfile = AIRCRAFT_PROFILES.find((profile) => profile.id === (requestedAircraft?.id ?? aircraftParam));
  const initialProfileId = requestedProfile?.id ?? AIRCRAFT_PROFILES[3].id;
  const { state } = useLocation();
  const estimate: unknown = state?.missionAnnualHours;
  const missionHours = requestedProfile && typeof estimate === 'number' && Number.isFinite(estimate) && estimate > 0 && estimate <= 1500
    ? Math.round(estimate)
    : null;

  // Aircraft selection
  const [selectedProfileId, setSelectedProfileId] = useState(initialProfileId);
  const profile = AIRCRAFT_PROFILES.find((p) => p.id === selectedProfileId) ?? AIRCRAFT_PROFILES[3];

  // Inputs state
  const [inputs, setInputs] = useState<OwnershipInputs>(() => defaultInputsForProfile(profile, 300));
  const [appliedMissionHours, setAppliedMissionHours] = useState<number | null>(null);

  // Browser history state is unavailable to the server during a direct reload.
  useEffect(() => {
    setAppliedMissionHours(missionHours);
    if (missionHours !== null) {
      setInputs((previous) => ({
        ...previous,
        operating: { ...previous.operating, annualFlightHours: missionHours },
      }));
    }
  }, [missionHours]);

  // When profile changes, reset inputs
  const handleProfileChange = useCallback((id: string) => {
    const p = AIRCRAFT_PROFILES.find((x) => x.id === id) ?? AIRCRAFT_PROFILES[3];
    setSelectedProfileId(id);
    setInputs(defaultInputsForProfile(p, inputs.operating.annualFlightHours));
  }, [inputs.operating.annualFlightHours]);

  const resetInputs = useCallback(() => {
    setInputs(defaultInputsForProfile(profile, inputs.operating.annualFlightHours));
  }, [profile, inputs.operating.annualFlightHours]);

  // Partial update helpers
  const setAcq = useCallback((patch: Partial<OwnershipInputs['acquisition']>) => {
    setInputs((prev) => ({ ...prev, acquisition: { ...prev.acquisition, ...patch } }));
  }, []);
  const setCrew = useCallback((patch: Partial<OwnershipInputs['crew']>) => {
    setInputs((prev) => ({ ...prev, crew: { ...prev.crew, ...patch } }));
  }, []);
  const setIns = useCallback((patch: Partial<OwnershipInputs['insurance']>) => {
    setInputs((prev) => ({ ...prev, insurance: { ...prev.insurance, ...patch } }));
  }, []);
  const setHangar = useCallback((patch: Partial<OwnershipInputs['hangar']>) => {
    setInputs((prev) => ({ ...prev, hangar: { ...prev.hangar, ...patch } }));
  }, []);
  const setOp = useCallback((patch: Partial<OwnershipInputs['operating']>) => {
    setInputs((prev) => ({ ...prev, operating: { ...prev.operating, ...patch } }));
  }, []);
  const setDep = useCallback((patch: Partial<OwnershipInputs['depreciation']>) => {
    setInputs((prev) => ({ ...prev, depreciation: { ...prev.depreciation, ...patch } }));
  }, []);
  const setCharter = useCallback((patch: Partial<OwnershipInputs['charterOffset']>) => {
    setInputs((prev) => ({ ...prev, charterOffset: { ...prev.charterOffset, ...patch } }));
  }, []);

  // Results
  const results = useMemo(() => calculateOwnership(inputs), [inputs]);

  // Comparison mode
  const [compMode, setCompMode] = useState<ComparisonMode>('financed');

  // Charter offset toggle
  const hasCharterOffset = inputs.charterOffset.charterHoursPerYear > 0;

  // Active results tab
  const [activeTab, setActiveTab] = useState<'summary' | 'acquisition' | 'annual' | 'projection' | 'comparison'>('summary');

  // Cost breakdown segments — colors via CSS variables
  const breakdownSegments = [
    { label: 'Crew', value: results.crew.totalCrewCost, color: 'hsl(var(--chart-navy-1))' },
    { label: 'Insurance', value: results.insurance.totalInsuranceCost, color: 'hsl(var(--chart-navy-2))' },
    { label: 'Hangar', value: results.hangar.totalHangarCost, color: 'hsl(var(--chart-navy-3))' },
    { label: 'Fuel', value: results.operating.fuelCost, color: 'hsl(var(--chart-gold-1))' },
    { label: 'Maintenance', value: results.operating.engineReserves + results.operating.apuReserves + results.operating.airframeReserves + results.operating.scheduledInspections + results.operating.unscheduledMaintenance, color: 'hsl(var(--chart-gold-2))' },
    { label: 'Fees & Other', value: results.operating.landingFees + results.operating.handlingFees + results.operating.catering + results.operating.cleaning + results.operating.deicing + results.operating.connectivity + results.operating.managementFee, color: 'hsl(var(--chart-gold-3))' },
  ];

  // Charter comparison
  const charterOnlyHourlyCost = inputs.charterOffset.charterRatePerHour;
  const ownedHourlyCost = results.fullyAllocatedHourlyCost;
  const breakEvenHours = results.annualFixedCosts / Math.max(1, charterOnlyHourlyCost - results.wetVariableHourlyCost);

  return (
    <>
      <Helmet>
        <title>Ownership Intelligence — Altivelor Private Aviation</title>
        <meta
          name="description"
          content="Advanced private aircraft ownership cost calculator. Model acquisition, crew, insurance, hangar, operating expenses, depreciation, and charter offset. Compare outright purchase, financing, fractional, and charter."
        />
        <meta property="og:title" content="Ownership Intelligence — Altivelor" />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-[hsl(var(--navy))] pt-24 pb-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
              {ownership_intelligence.eyebrow}
            </p>
            <h1 className="text-4xl md:text-5xl font-normal text-[hsl(var(--ivory))] mb-3 max-w-3xl leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
              {ownership_intelligence.heading}
            </h1>
            <div className="h-px w-24 bg-[hsl(var(--gold))] mb-4" />
            <p className="text-sm font-light text-[hsl(var(--ivory)/0.6)] max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              {ownership_intelligence.description}
            </p>
            <div className="mt-4 flex items-center gap-2 text-[10px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
              <Info className="w-3.5 h-3.5 flex-shrink-0" />
              {ownership_intelligence.advisoryDisclaimer}
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2" aria-label="Ownership report value status">
              {(['verified', 'user', 'estimate', 'profile'] as const).map((status) => (
                <div key={status} className="border border-[hsl(var(--gold)/0.18)] px-3 py-2 text-[9px] text-[hsl(var(--ivory)/0.55)]" style={{ borderRadius: '2px', fontFamily: 'var(--font-sans)' }}>
                  {OWNERSHIP_VALUE_STATUS[status]}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Main layout */}
        <section className="bg-[hsl(var(--ivory))] py-8">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6">

              {/* ── LEFT: Inputs ── */}
              <div>
                {/* Aircraft selector */}
                <div className="bg-[hsl(var(--navy))] p-4 mb-4" style={{ borderRadius: '2px' }}>
                  {aircraftParam && !requestedProfile && (
                    <p role="status" className="mb-4 border-l-2 border-[hsl(var(--gold))] pl-3 text-sm leading-relaxed text-[hsl(var(--ivory)/0.85)]">
                      A dedicated ownership profile for {requestedAircraft?.fullName ?? 'the requested aircraft'} is unavailable.
                      {' '}The calculator currently uses {profile.name}.
                    </p>
                  )}
                  <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                    Aircraft
                  </p>
                  <select
                    aria-label="Aircraft profile"
                    value={selectedProfileId}
                    onChange={(e) => handleProfileChange(e.target.value)}
                    className="w-full bg-white/10 border border-[hsl(var(--gold)/0.4)] text-[hsl(var(--ivory))] px-3 py-2 text-sm focus:outline-none focus:border-[hsl(var(--gold))]"
                    style={{ fontFamily: 'var(--font-heading)', borderRadius: '1px' }}
                  >
                    {AIRCRAFT_PROFILES.map((p) => (
                      <option key={p.id} value={p.id} className="text-[hsl(var(--navy))] bg-white">
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Category</p>
                      <p className="text-xs text-[hsl(var(--ivory)/0.8)] capitalize" style={{ fontFamily: 'var(--font-sans)' }}>{profile.category.replace(/-/g, ' ')}</p>
                    </div>
                    <div>
                      <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Typical new list</p>
                      <p className="text-xs text-[hsl(var(--ivory)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(profile.newListPriceUsd, true)}</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <InputField
                      label="Annual flight hours"
                      value={inputs.operating.annualFlightHours}
                      onChange={(v) => setOp({ annualFlightHours: v })}
                      suffix="hrs/yr"
                      step={1}
                      min={0}
                      max={1500}
                      compact
                    />
                    {appliedMissionHours !== null && (
                      <p className="text-xs leading-relaxed text-[hsl(var(--ivory)/0.7)]">
                        Mission Studio estimated {appliedMissionHours} hours per year for trips the {requestedProfile?.name} covered in screening. Adjust the hours for your ownership scenario.
                      </p>
                    )}
                  </div>
                  <button
                    onClick={resetInputs}
                    className="mt-2 flex items-center gap-1.5 text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))] transition-colors"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    <RefreshCw className="w-3 h-3" />
                    Reset to defaults
                  </button>
                </div>

                {/* Acquisition */}
                <SectionPanel
                  title="Acquisition & Capital"
                  eyebrow="Section 1"
                  total={fmtUsd(results.acquisition.totalAcquisitionCost, true)}
                  defaultOpen
                >
                  <div className="mt-3 grid grid-cols-2 gap-x-3">
                    <InputField label="Purchase price" value={inputs.acquisition.purchasePriceUsd} onChange={(v) => setAcq({ purchasePriceUsd: v })} prefix="$" step={100000} />
                    <InputField label="Commission" value={inputs.acquisition.acquisitionCommissionPct} onChange={(v) => setAcq({ acquisitionCommissionPct: v })} suffix="%" step={0.1} />
                    <InputField label="Escrow fees" value={inputs.acquisition.escrowFeesUsd} onChange={(v) => setAcq({ escrowFeesUsd: v })} prefix="$" step={1000} />
                    <InputField label="Pre-purchase inspection" value={inputs.acquisition.prePurchaseInspectionUsd} onChange={(v) => setAcq({ prePurchaseInspectionUsd: v })} prefix="$" step={1000} />
                    <InputField label="Legal fees" value={inputs.acquisition.legalFeesUsd} onChange={(v) => setAcq({ legalFeesUsd: v })} prefix="$" step={1000} />
                    <InputField label="Registration" value={inputs.acquisition.registrationCostsUsd} onChange={(v) => setAcq({ registrationCostsUsd: v })} prefix="$" step={500} />
                    <InputField label="Sales tax" value={inputs.acquisition.salesTaxPct} onChange={(v) => setAcq({ salesTaxPct: v })} suffix="%" step={0.1} note="Varies by jurisdiction" />
                    <InputField label="Financing" value={inputs.acquisition.financingPct} onChange={(v) => setAcq({ financingPct: v })} suffix="%" step={5} min={0} max={100} />
                    <InputField label="Interest rate" value={inputs.acquisition.interestRatePct} onChange={(v) => setAcq({ interestRatePct: v })} suffix="%" step={0.1} />
                    <InputField label="Loan term" value={inputs.acquisition.loanTermYears} onChange={(v) => setAcq({ loanTermYears: v })} suffix="yrs" step={1} min={1} max={20} />
                    <InputField label="Opportunity cost" value={inputs.acquisition.opportunityCostOfCapitalPct} onChange={(v) => setAcq({ opportunityCostOfCapitalPct: v })} suffix="%" step={0.5} note="Expected return on capital if not deployed" />
                    <InputField label="Depreciation rate" value={inputs.depreciation.depreciationRatePct} onChange={(v) => setDep({ depreciationRatePct: v })} suffix="%" step={0.1} note="Annual % of current value" />
                  </div>
                </SectionPanel>

                {/* Crew */}
                <SectionPanel
                  title="Crew Expenses"
                  eyebrow="Section 2"
                  total={fmtUsd(results.crew.totalCrewCost, true)}
                >
                  <p className="text-[9px] text-[hsl(var(--navy)/0.5)] mb-3 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    Min. certified crew: {profile.minCrew} pilots. Recommended for this aircraft: {profile.recommendedCrew} pilots{profile.flightAttendantTypical ? ' + flight attendant' : ''}.
                  </p>
                  <div className="grid grid-cols-2 gap-x-3">
                    <InputField label="Captain salary" value={inputs.crew.captainSalaryUsd} onChange={(v) => setCrew({ captainSalaryUsd: v })} prefix="$" step={5000} />
                    <InputField label="First officer salary" value={inputs.crew.firstOfficerSalaryUsd} onChange={(v) => setCrew({ firstOfficerSalaryUsd: v })} prefix="$" step={5000} />
                    <InputField label="Additional pilots" value={inputs.crew.additionalPilots} onChange={(v) => setCrew({ additionalPilots: v })} step={1} min={0} max={4} />
                    <InputField label="Add'l pilot salary" value={inputs.crew.additionalPilotSalaryUsd} onChange={(v) => setCrew({ additionalPilotSalaryUsd: v })} prefix="$" step={5000} />
                    <InputField label="Flight attendants" value={inputs.crew.flightAttendants} onChange={(v) => setCrew({ flightAttendants: v })} step={1} min={0} max={3} />
                    <InputField label="FA salary" value={inputs.crew.flightAttendantSalaryUsd} onChange={(v) => setCrew({ flightAttendantSalaryUsd: v })} prefix="$" step={5000} />
                    <InputField label="Contract crew / yr" value={inputs.crew.contractCrewCostPerYear} onChange={(v) => setCrew({ contractCrewCostPerYear: v })} prefix="$" step={5000} />
                    <InputField label="Payroll tax rate" value={inputs.crew.payrollTaxRatePct} onChange={(v) => setCrew({ payrollTaxRatePct: v })} suffix="%" step={0.1} />
                    <InputField label="Benefits rate" value={inputs.crew.benefitsRatePct} onChange={(v) => setCrew({ benefitsRatePct: v })} suffix="%" step={1} />
                    <InputField label="Training / crew" value={inputs.crew.recurrentTrainingPerCrewUsd} onChange={(v) => setCrew({ recurrentTrainingPerCrewUsd: v })} prefix="$" step={1000} />
                    <InputField label="Travel & accommodation" value={inputs.crew.travelAccommodationPerYear} onChange={(v) => setCrew({ travelAccommodationPerYear: v })} prefix="$" step={1000} />
                  </div>
                </SectionPanel>

                {/* Insurance */}
                <SectionPanel
                  title="Insurance"
                  eyebrow="Section 3"
                  total={fmtUsd(results.insurance.totalInsuranceCost, true)}
                >
                  <div className="grid grid-cols-2 gap-x-3 mt-3">
                    <InputField label="Hull insurance rate" value={inputs.insurance.hullInsuranceRatePct} onChange={(v) => setIns({ hullInsuranceRatePct: v })} suffix="%" step={0.01} note={`= ${fmtUsd(results.insurance.hullInsurance, true)}/yr`} />
                    <InputField label="Liability insurance" value={inputs.insurance.liabilityInsuranceUsd} onChange={(v) => setIns({ liabilityInsuranceUsd: v })} prefix="$" step={1000} />
                    <InputField label="Charter coverage" value={inputs.insurance.charterCoverageUsd} onChange={(v) => setIns({ charterCoverageUsd: v })} prefix="$" step={1000} />
                    <InputField label="International coverage" value={inputs.insurance.internationalCoverageUsd} onChange={(v) => setIns({ internationalCoverageUsd: v })} prefix="$" step={1000} />
                    <InputField label="Other insurance" value={inputs.insurance.otherInsuranceUsd} onChange={(v) => setIns({ otherInsuranceUsd: v })} prefix="$" step={500} />
                  </div>
                  <div className="mt-3 p-3 bg-[hsl(var(--navy)/0.04)] border border-[hsl(var(--gold)/0.2)]" style={{ borderRadius: '1px' }}>
                    <p className="text-[9px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      Insurance rates vary significantly based on pilot qualifications, aircraft age, usage, and coverage limits. Request competitive quotes through Altivelor's preferred licensed insurance partners.
                    </p>
                    <Link to="/private-office#services" className="mt-2 flex items-center gap-1.5 text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-colors" style={{ fontFamily: 'var(--font-sans)' }}>
                      <Mail className="w-3 h-3" />
                      Request insurance quotes
                    </Link>
                  </div>
                </SectionPanel>

                {/* Hangar */}
                <SectionPanel
                  title="Hangar & Home Airport"
                  eyebrow="Section 4"
                  total={fmtUsd(results.hangar.totalHangarCost, true)}
                >
                  <p className="text-[9px] text-[hsl(var(--navy)/0.5)] mb-3 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    Typical hangar footprint for this aircraft: ~{profile.hangarSqFt.toLocaleString()} sq ft. Costs shown are estimates — contact your home airport for confirmed quotations.
                  </p>
                  <div className="grid grid-cols-2 gap-x-3">
                    <InputField label="Monthly hangar cost" value={inputs.hangar.monthlyHangarCostUsd} onChange={(v) => setHangar({ monthlyHangarCostUsd: v })} prefix="$" step={500} note="Estimated — confirm with airport" />
                    <InputField label="Airport fees / yr" value={inputs.hangar.airportFeePerYear} onChange={(v) => setHangar({ airportFeePerYear: v })} prefix="$" step={500} />
                    <InputField label="Ground handling / yr" value={inputs.hangar.groundHandlingPerYear} onChange={(v) => setHangar({ groundHandlingPerYear: v })} prefix="$" step={1000} />
                  </div>
                </SectionPanel>

                {/* Operating */}
                <SectionPanel
                  title="Operating Expenses"
                  eyebrow="Section 5"
                  total={fmtUsd(results.operating.totalOperatingCost, true)}
                >
                  <div className="grid grid-cols-2 gap-x-3 mt-3">
                    <InputField label="Fuel burn" value={inputs.operating.fuelBurnGph} onChange={(v) => setOp({ fuelBurnGph: v })} suffix="GPH" step={5} />
                    <InputField label="Jet A price" value={inputs.operating.jetAFuelPricePerGallon} onChange={(v) => setOp({ jetAFuelPricePerGallon: v })} prefix="$" suffix="/gal" step={0.10} />
                    <InputField label="Engine reserve" value={inputs.operating.engineReservePerHour} onChange={(v) => setOp({ engineReservePerHour: v })} prefix="$" suffix="/hr" step={10} />
                    <InputField label="APU reserve" value={inputs.operating.apuReservePerHour} onChange={(v) => setOp({ apuReservePerHour: v })} prefix="$" suffix="/hr" step={5} />
                    <InputField label="Airframe reserve" value={inputs.operating.airframeReservePerHour} onChange={(v) => setOp({ airframeReservePerHour: v })} prefix="$" suffix="/hr" step={5} />
                    <InputField label="Scheduled inspections" value={inputs.operating.scheduledInspectionPerYear} onChange={(v) => setOp({ scheduledInspectionPerYear: v })} prefix="$" step={5000} />
                    <InputField label="Unscheduled maint." value={inputs.operating.unscheduledMaintenanceReservePerYear} onChange={(v) => setOp({ unscheduledMaintenanceReservePerYear: v })} prefix="$" step={5000} />
                    <InputField label="Landing fees" value={inputs.operating.landingFeesPerHour} onChange={(v) => setOp({ landingFeesPerHour: v })} prefix="$" suffix="/hr" step={5} />
                    <InputField label="Handling fees" value={inputs.operating.handlingFeesPerHour} onChange={(v) => setOp({ handlingFeesPerHour: v })} prefix="$" suffix="/hr" step={5} />
                    <InputField label="Catering" value={inputs.operating.cateringPerHour} onChange={(v) => setOp({ cateringPerHour: v })} prefix="$" suffix="/hr" step={5} />
                    <InputField label="Cleaning / yr" value={inputs.operating.cleaningPerYear} onChange={(v) => setOp({ cleaningPerYear: v })} prefix="$" step={1000} />
                    <InputField label="De-icing / yr" value={inputs.operating.deicingPerYear} onChange={(v) => setOp({ deicingPerYear: v })} prefix="$" step={500} />
                    <InputField label="Connectivity / yr" value={inputs.operating.connectivityPerYear} onChange={(v) => setOp({ connectivityPerYear: v })} prefix="$" step={1000} />
                    <InputField label="Management fee / yr" value={inputs.operating.managementFeeUsd} onChange={(v) => setOp({ managementFeeUsd: v })} prefix="$" step={5000} />
                  </div>
                </SectionPanel>

                {/* Charter offset */}
                <SectionPanel
                  title="Charter Revenue Offset"
                  eyebrow="Section 6"
                  total={hasCharterOffset ? (results.netCharterOffset >= 0 ? `−${fmtUsd(results.netCharterOffset, true)}` : `+${fmtUsd(Math.abs(results.netCharterOffset), true)} cost`) : 'Not modeled'}
                >
                  <p className="text-[9px] text-[hsl(var(--navy)/0.5)] mb-3 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    Charter revenue can offset ownership costs when the aircraft is not in personal use. Set charter hours to zero to exclude this from the model. Charter losses (when incremental costs exceed revenue) are reflected as additional ownership expenses.
                  </p>
                  <div className="grid grid-cols-2 gap-x-3">
                    <InputField label="Billable charter hrs / yr" value={inputs.charterOffset.charterHoursPerYear} onChange={(v) => setCharter({ charterHoursPerYear: v })} suffix="hrs" step={25} min={0} note="Hours sold to charter customers" />
                    <InputField label="Charter rate" value={inputs.charterOffset.charterRatePerHour} onChange={(v) => setCharter({ charterRatePerHour: v })} prefix="$" suffix="/hr" step={500} />
                    <InputField label="Operator rev share" value={inputs.charterOffset.charterManagementFeePct} onChange={(v) => setCharter({ charterManagementFeePct: v })} suffix="%" step={1} note="% of gross revenue to operator" />
                    <InputField label="Repositioning hrs" value={inputs.charterOffset.repositioningHoursPct} onChange={(v) => setCharter({ repositioningHoursPct: v })} suffix="% of charter hrs" step={5} min={0} note="Unbilled ferry flights" />
                    <InputField label="Incremental fixed costs" value={inputs.charterOffset.incrementalAnnualFixedCosts} onChange={(v) => setCharter({ incrementalAnnualFixedCosts: v })} prefix="$" step={5000} note="Commercial insurance, listing fees" />
                  </div>
                </SectionPanel>
              </div>

              {/* ── RIGHT: Results ── */}
              <div>
                {/* Results tab nav */}
                <div className="flex min-w-0 max-w-full gap-0 border-b border-[hsl(var(--gold)/0.4)] mb-6 overflow-x-auto">
                  {(['summary', 'acquisition', 'annual', 'projection', 'comparison'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={[
                        'px-4 py-3 text-[9px] tracking-[0.15em] uppercase whitespace-nowrap transition-all duration-200 border-b-2 -mb-px',
                        activeTab === tab
                          ? 'border-[hsl(var(--navy))] text-[hsl(var(--navy))]'
                          : 'border-transparent text-[hsl(var(--navy)/0.4)] hover:text-[hsl(var(--navy)/0.7)]',
                      ].join(' ')}
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      {tab === 'summary' ? 'Summary' : tab === 'acquisition' ? 'Acquisition' : tab === 'annual' ? 'Annual Costs' : tab === 'projection' ? '10-Year Projection' : 'Comparison'}
                    </button>
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >

                    {/* ── SUMMARY ── */}
                    {activeTab === 'summary' && (
                      <div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                          <MetricCard dark label="Monthly ownership cost" value={fmtUsd(results.monthlyOwnershipCost, true)} sub="Cash operating + debt service" />
                          <MetricCard dark label="Annual cash operating cost" value={fmtUsd(results.annualCashOperatingCost, true)} sub="Excl. debt service" />
                          <MetricCard dark label="Annual economic cost" value={fmtUsd(results.annualEconomicCost, true)} sub="Incl. interest expense, depreciation & opp. cost" />
                          <MetricCard dark label="Fully allocated hourly cost" value={inputs.operating.annualFlightHours > 0 ? fmtUsd(results.fullyAllocatedHourlyCost) : 'N/A'} sub={inputs.operating.annualFlightHours > 0 ? `At ${inputs.operating.annualFlightHours} hrs/yr` : 'Set flight hours to calculate'} />
                        </div>

                        {/* Hourly cost breakdown */}
                        <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5 mb-4" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                            Hourly cost breakdown
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                            <div className="text-center p-4 bg-[hsl(var(--ivory))]" style={{ borderRadius: '1px' }}>
                              <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Dry variable</p>
                              <p className="text-2xl font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>{fmtUsd(results.dryVariableHourlyCost)}</p>
                              <p className="text-[8px] text-[hsl(var(--navy)/0.4)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>Excl. fuel</p>
                            </div>
                            <div className="text-center p-4 bg-[hsl(var(--ivory))]" style={{ borderRadius: '1px' }}>
                              <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Wet variable</p>
                              <p className="text-2xl font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>{fmtUsd(results.wetVariableHourlyCost)}</p>
                              <p className="text-[8px] text-[hsl(var(--navy)/0.4)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>Incl. fuel</p>
                            </div>
                            <div className="text-center p-4 bg-[hsl(var(--navy))]" style={{ borderRadius: '1px' }}>
                              <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Fully allocated</p>
                              <p className="text-2xl font-normal text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-heading)' }}>{fmtUsd(results.fullyAllocatedHourlyCost)}</p>
                              <p className="text-[8px] text-[hsl(var(--ivory)/0.4)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>All costs ÷ hours</p>
                            </div>
                          </div>
                          <p className="text-[8px] italic text-[hsl(var(--navy)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>
                            "Dry" and "wet" here refer to whether fuel is included in the variable hourly cost — not to the legal definitions of dry and wet aircraft leases, which relate to crew and operational control.
                          </p>
                        </div>

                        {/* Annual cost breakdown bar */}
                        <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5 mb-4" style={{ borderRadius: '2px' }}>
                          <div className="flex items-center justify-between mb-4">
                            <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                              Annual cost composition
                            </p>
                            <p className="text-sm font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
                              {fmtUsd(results.annualCashOperatingCost)}
                            </p>
                          </div>
                          <CostBreakdownBar segments={breakdownSegments} total={results.annualCashOperatingCost} />
                        </div>

                        {/* Charter offset */}
                        {hasCharterOffset && (
                          <div className={[
                            'border p-4 mb-4',
                            results.netCharterOffset >= 0
                              ? 'bg-[hsl(var(--success)/0.08)] border-[hsl(var(--success)/0.3)]'
                              : 'bg-[hsl(var(--destructive)/0.06)] border-[hsl(var(--destructive)/0.3)]',
                          ].join(' ')} style={{ borderRadius: '2px' }}>
                            <p className={[
                              'text-[9px] tracking-[0.15em] uppercase mb-2',
                              results.netCharterOffset >= 0 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--destructive))]',
                            ].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
                              {results.netCharterOffset >= 0 ? 'Charter revenue offset' : 'Charter operations — net loss'}
                            </p>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-2 mb-3">
                              <div>
                                <p className="text-[8px] text-[hsl(var(--navy)/0.5)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Gross revenue</p>
                                <p className="text-sm font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(results.charterRevenue)}</p>
                              </div>
                              <div>
                                <p className="text-[8px] text-[hsl(var(--navy)/0.5)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Operator rev share</p>
                                <p className="text-sm font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>−{fmtUsd(results.charterOperatorShare)}</p>
                              </div>
                              <div>
                                <p className="text-[8px] text-[hsl(var(--navy)/0.5)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Incremental flight costs</p>
                                <p className="text-sm font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>−{fmtUsd(results.charterIncrementalHourlyCosts)}</p>
                              </div>
                              {results.charterIncrementalFixedCosts > 0 && (
                                <div>
                                  <p className="text-[8px] text-[hsl(var(--navy)/0.5)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Additional annual costs</p>
                                  <p className="text-sm font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>−{fmtUsd(results.charterIncrementalFixedCosts)}</p>
                                </div>
                              )}
                            </div>
                            <div className="border-t border-[hsl(var(--navy)/0.15)] pt-2 flex items-center justify-between">
                              <p className="text-[8px] text-[hsl(var(--navy)/0.5)] uppercase tracking-wider" style={{ fontFamily: 'var(--font-sans)' }}>Net charter contribution</p>
                              <p className={[
                                'text-sm font-semibold',
                                results.netCharterOffset >= 0 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--destructive))]',
                              ].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
                                {results.netCharterOffset >= 0 ? '' : '−'}{fmtUsd(Math.abs(results.netCharterOffset))}
                              </p>
                            </div>
                            {results.netCharterOffset < 0 && (
                              <p className="text-[8px] text-[hsl(var(--destructive)/0.8)] mt-2" style={{ fontFamily: 'var(--font-sans)' }}>
                                Charter operations increase annual ownership cost by {fmtUsd(Math.abs(results.netCharterOffset), true)}.
                              </p>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                          <MetricCard label="5-year total cost" value={fmtUsd(results.fiveYearTotalCost, true)} sub={`Net cash cost: ${fmtUsd(results.fiveYearNetCost, true)}`} highlight />
                          <MetricCard label="10-year total cost" value={fmtUsd(results.tenYearTotalCost, true)} sub={`Net cash cost: ${fmtUsd(results.tenYearNetCost, true)}`} highlight />
                        </div>
                      </div>
                    )}

                    {/* ── ACQUISITION ── */}
                    {activeTab === 'acquisition' && (
                      <div>
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
                          <MetricCard label="Purchase price" value={fmtUsd(results.acquisition.purchasePrice)} />
                          <MetricCard label="Commission" value={fmtUsd(results.acquisition.commission)} />
                          <MetricCard label="Escrow fees" value={fmtUsd(results.acquisition.escrowFees)} />
                          <MetricCard label="Pre-purchase inspection" value={fmtUsd(results.acquisition.prePurchaseInspection)} />
                          <MetricCard label="Legal fees" value={fmtUsd(results.acquisition.legalFees)} />
                          <MetricCard label="Registration" value={fmtUsd(results.acquisition.registrationCosts)} />
                          <MetricCard label="Sales tax" value={fmtUsd(results.acquisition.salesTax)} />
                          <MetricCard label="Total acquisition cost" value={fmtUsd(results.acquisition.totalAcquisitionCost)} highlight />
                        </div>

                        <div className="bg-[hsl(var(--navy))] p-5 mb-4" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                            Financing structure
                          </p>
                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                            {[
                              { label: 'Down payment', value: fmtUsd(results.acquisition.downPayment, true) },
                              { label: 'Loan amount', value: fmtUsd(results.acquisition.loanAmount, true) },
                              { label: 'Monthly payment', value: fmtUsd(results.acquisition.monthlyPayment, true) },
                              { label: 'Total interest', value: fmtUsd(results.acquisition.totalInterestPaid, true) },
                            ].map((s) => (
                              <div key={s.label}>
                                <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{s.label}</p>
                                <p className="text-lg font-normal text-[hsl(var(--ivory))] tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>{s.value}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <MetricCard label="Annual debt service" value={fmtUsd(results.annualDebtService)} sub={`${inputs.acquisition.loanTermYears}-year term at ${inputs.acquisition.interestRatePct}%`} />
                          <MetricCard label="Annual depreciation" value={fmtUsd(results.annualDepreciation)} sub={`${inputs.depreciation.depreciationRatePct}% of current value`} />
                          <MetricCard label="Annual opportunity cost" value={fmtUsd(results.annualOpportunityCost)} sub={`${inputs.acquisition.opportunityCostOfCapitalPct}% on ${fmtUsd(results.acquisition.downPayment, true)} equity`} />
                          <MetricCard label="Annual economic cost" value={fmtUsd(results.annualEconomicCost)} highlight sub="Cash + interest expense + depreciation + opp. cost" />
                        </div>
                      </div>
                    )}

                    {/* ── ANNUAL COSTS ── */}
                    {activeTab === 'annual' && (
                      <div>
                        {/* Crew */}
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Crew</p>
                            <p className="text-sm font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(results.crew.totalCrewCost)}</p>
                          </div>
                          {[
                            { label: 'Captain salary', v: results.crew.captainSalary },
                            { label: 'First officer salary', v: results.crew.firstOfficerSalary },
                            { label: 'Additional pilots', v: results.crew.additionalPilotsSalary },
                            { label: 'Flight attendants', v: results.crew.flightAttendantsSalary },
                            { label: 'Contract crew', v: results.crew.contractCrew },
                            { label: 'Payroll taxes', v: results.crew.payrollTaxes },
                            { label: 'Benefits', v: results.crew.benefits },
                            { label: 'Recurrent training', v: results.crew.recurrentTraining },
                            { label: 'Travel & accommodation', v: results.crew.travelAccommodation },
                          ].filter((r) => r.v > 0).map((row, i) => (
                            <div key={row.label} className={['flex items-center justify-between py-2 px-3', i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'].join(' ')}>
                              <span className="text-xs text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                              <span className="text-xs tabular-nums text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.v)}</span>
                            </div>
                          ))}
                        </div>

                        {/* Insurance */}
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Insurance</p>
                            <p className="text-sm font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(results.insurance.totalInsuranceCost)}</p>
                          </div>
                          {[
                            { label: 'Hull insurance', v: results.insurance.hullInsurance },
                            { label: 'Liability insurance', v: results.insurance.liabilityInsurance },
                            { label: 'Charter coverage', v: results.insurance.charterCoverage },
                            { label: 'International coverage', v: results.insurance.internationalCoverage },
                            { label: 'Other insurance', v: results.insurance.otherInsurance },
                          ].filter((r) => r.v > 0).map((row, i) => (
                            <div key={row.label} className={['flex items-center justify-between py-2 px-3', i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'].join(' ')}>
                              <span className="text-xs text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                              <span className="text-xs tabular-nums text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.v)}</span>
                            </div>
                          ))}
                        </div>

                        {/* Hangar */}
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Hangar & Airport</p>
                            <p className="text-sm font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(results.hangar.totalHangarCost)}</p>
                          </div>
                          {[
                            { label: 'Hangar', v: results.hangar.hangar },
                            { label: 'Airport fees', v: results.hangar.airportFees },
                            { label: 'Ground handling', v: results.hangar.groundHandling },
                          ].map((row, i) => (
                            <div key={row.label} className={['flex items-center justify-between py-2 px-3', i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'].join(' ')}>
                              <span className="text-xs text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                              <span className="text-xs tabular-nums text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.v)}</span>
                            </div>
                          ))}
                        </div>

                        {/* Operating */}
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Operating</p>
                            <p className="text-sm font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(results.operating.totalOperatingCost)}</p>
                          </div>
                          {[
                            { label: 'Fuel', v: results.operating.fuelCost },
                            { label: 'Engine reserves', v: results.operating.engineReserves },
                            { label: 'APU reserves', v: results.operating.apuReserves },
                            { label: 'Airframe reserves', v: results.operating.airframeReserves },
                            { label: 'Scheduled inspections', v: results.operating.scheduledInspections },
                            { label: 'Unscheduled maintenance', v: results.operating.unscheduledMaintenance },
                            { label: 'Landing fees', v: results.operating.landingFees },
                            { label: 'Handling fees', v: results.operating.handlingFees },
                            { label: 'Catering', v: results.operating.catering },
                            { label: 'Cleaning', v: results.operating.cleaning },
                            { label: 'De-icing', v: results.operating.deicing },
                            { label: 'Connectivity', v: results.operating.connectivity },
                            { label: 'Management fee', v: results.operating.managementFee },
                          ].filter((r) => r.v > 0).map((row, i) => (
                            <div key={row.label} className={['flex items-center justify-between py-2 px-3', i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'].join(' ')}>
                              <span className="text-xs text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                              <span className="text-xs tabular-nums text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.v)}</span>
                            </div>
                          ))}
                        </div>

                        {/* Totals */}
                        <div className="bg-[hsl(var(--navy))] p-4" style={{ borderRadius: '2px' }}>
                          {[
                            { label: 'Annual fixed costs', v: results.annualFixedCosts },
                            { label: 'Annual cash operating cost', v: results.annualCashOperatingCost },
                            { label: 'Annual debt service', v: results.annualDebtService },
                            { label: 'Annual depreciation', v: results.annualDepreciation },
                            { label: 'Annual opportunity cost', v: results.annualOpportunityCost },
                            { label: 'Annual economic cost', v: results.annualEconomicCost },
                          ].map((row) => (
                            <div key={row.label} className="flex items-center justify-between py-2 border-b border-[hsl(var(--gold)/0.15)] last:border-0">
                              <span className="text-xs text-[hsl(var(--ivory)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                              <span className="text-sm font-medium text-[hsl(var(--gold))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.v)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* ── 10-YEAR PROJECTION ── */}
                    {activeTab === 'projection' && (
                      <div>
                        <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5 mb-4" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                            10-year cumulative cost vs. aircraft value
                          </p>
                          <OwnershipChart data={results.yearlyProjection} showNetCost={hasCharterOffset} />
                        </div>

                        {/* Depreciation assumption disclosure */}
                        <div className="bg-[hsl(var(--ivory))] border border-[hsl(var(--gold)/0.3)] px-4 py-3 mb-4 flex items-start gap-2" style={{ borderRadius: '2px' }}>
                          <span className="text-[hsl(var(--gold))] text-xs mt-0.5">ℹ</span>
                          <p className="text-[10px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                            <strong className="text-[hsl(var(--navy)/0.8)]">Depreciation assumption:</strong> Years 1–{5}: {results.depreciationRatePct.toFixed(1)}% per year. Years 6–10: {results.depreciationRatePctYears6to10.toFixed(1)}% per year ({Math.round((1 - results.depreciationSlowdownFactor) * 100)}% slower — aircraft depreciation typically decelerates on older vintages). This assumption is not user-editable in the current version.
                          </p>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse" style={{ minWidth: '600px' }}>
                            <thead>
                              <tr className="bg-[hsl(var(--navy))]">
                                {['Year', 'Aircraft Value', 'Annual Cash Cost', 'Debt Service', 'Depreciation', 'Cumulative Cost'].map((h) => (
                                  <th key={h} className="py-2.5 px-3 text-left text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {results.yearlyProjection.map((row, i) => (
                                <tr key={row.year} className={i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'}>
                                  <td className="py-2.5 px-3 text-xs font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{row.year}</td>
                                  <td className="py-2.5 px-3 text-xs text-[hsl(var(--gold))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.aircraftValue, true)}</td>
                                  <td className="py-2.5 px-3 text-xs text-[hsl(var(--navy)/0.7)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.annualCashCost, true)}</td>
                                  <td className="py-2.5 px-3 text-xs text-[hsl(var(--navy)/0.7)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.annualDebtService, true)}</td>
                                  <td className="py-2.5 px-3 text-xs text-[hsl(var(--navy)/0.7)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.annualDepreciation, true)}</td>
                                  <td className="py-2.5 px-3 text-xs font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{fmtUsd(row.cumulativeCost, true)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <p className="mt-3 text-[9px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                          Projections are illustrative estimates based on the assumptions entered above. Aircraft values, operating costs, and market conditions will vary. This is not a guarantee of future costs or residual values.
                        </p>
                      </div>
                    )}

                    {/* ── COMPARISON ── */}
                    {activeTab === 'comparison' && (
                      <div>
                        <div className="flex gap-2 mb-6 flex-wrap">
                          {(Object.keys(COMPARISON_LABELS) as ComparisonMode[]).map((m) => (
                            <button
                              key={m}
                              onClick={() => setCompMode(m)}
                              className={['px-4 py-2 text-[9px] tracking-[0.1em] uppercase border transition-all duration-150', compMode === m ? 'bg-[hsl(var(--navy))] border-[hsl(var(--navy))] text-[hsl(var(--ivory))]' : 'border-[hsl(var(--gold)/0.5)] text-[hsl(var(--navy)/0.6)] hover:border-[hsl(var(--navy))]'].join(' ')}
                              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                            >
                              {COMPARISON_LABELS(m)}
                            </button>
                          ))}
                        </div>

                        {compMode === 'outright' && (
                          <div>
                            <div className="grid grid-cols-2 gap-3 mb-4">
                              <MetricCard dark label="Total acquisition cost" value={fmtUsd(results.acquisition.totalAcquisitionCost, true)} sub="No financing" />
                              <MetricCard dark label="Annual cash operating cost" value={fmtUsd(results.annualCashOperatingCost, true)} sub="No debt service" />
                              <MetricCard label="Annual economic cost" value={fmtUsd(results.annualEconomicCost, true)} sub="Incl. interest, depreciation & opp. cost" />
                              <MetricCard label="Fully allocated hourly" value={fmtUsd(ownedHourlyCost)} sub="All costs ÷ hours" />
                            </div>
                            <p className="text-xs text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                              Outright purchase eliminates interest expense and monthly debt obligations, but maximizes capital deployed and opportunity cost. Best suited for buyers with significant liquidity who prioritize operational simplicity and full equity ownership.
                            </p>
                          </div>
                        )}

                        {compMode === 'financed' && (
                          <div>
                            <div className="grid grid-cols-2 gap-3 mb-4">
                              <MetricCard dark label="Down payment" value={fmtUsd(results.acquisition.downPayment, true)} sub={`${inputs.acquisition.financingPct}% financed`} />
                              <MetricCard dark label="Monthly payment" value={fmtUsd(results.acquisition.monthlyPayment, true)} sub={`${inputs.acquisition.loanTermYears}-yr at ${inputs.acquisition.interestRatePct}%`} />
                              <MetricCard label="Annual total cost" value={fmtUsd(results.annualCashOperatingCost + results.annualDebtService, true)} sub="Operating + debt service" />
                              <MetricCard label="Total interest paid" value={fmtUsd(results.acquisition.totalInterestPaid, true)} sub="Over loan term" />
                            </div>
                            <p className="text-xs text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                              Financing preserves capital for other investments while enabling full ownership. The interest cost is offset by the opportunity cost savings on retained capital. Aviation financing typically requires 20–50% down and strong financial qualification.
                            </p>
                          </div>
                        )}

                        {compMode === 'fractional' && (
                          <div className="mb-4">
                            <div className="bg-[hsl(var(--navy)/0.04)] border border-[hsl(var(--gold)/0.3)] p-5 mb-4" style={{ borderRadius: '2px' }}>
                              <p className="text-sm font-normal text-[hsl(var(--navy))] mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
                                Fractional ownership reference
                              </p>
                              <p className="text-xs text-[hsl(var(--navy)/0.6)] leading-relaxed mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                                Fractional programs (NetJets, Flexjet, Wheels Up) typically price a 1/16 share at approximately 6.25% of new aircraft list price, plus monthly management fees of $10,000–$25,000 and occupied hourly rates of $3,500–$8,000 depending on aircraft category.
                              </p>
                              <div className="grid grid-cols-2 gap-3">
                                {[
                                  { label: '1/16 share (est.)', value: fmtUsd(profile.newListPriceUsd * 0.0625, true) },
                                  { label: 'Annual management fee (est.)', value: '$144K–$300K' },
                                  { label: 'Occupied hourly rate (est.)', value: '$3,500–$8,000' },
                                  { label: 'Guaranteed hours (typical)', value: '50 hrs/yr' },
                                ].map((s) => (
                                  <div key={s.label} className="bg-white p-3" style={{ borderRadius: '1px' }}>
                                    <p className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{s.label}</p>
                                    <p className="text-sm font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{s.value}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <p className="text-[9px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                              Fractional program terms vary significantly. These are illustrative reference figures only. Contact Altivelor for current program pricing and terms from major fractional providers.
                            </p>
                          </div>
                        )}

                        {compMode === 'charter' && (
                          <div>
                            <div className="bg-[hsl(var(--navy))] p-5 mb-4" style={{ borderRadius: '2px' }}>
                              <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                                Charter vs. ownership break-even
                              </p>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <p className="text-[8px] text-[hsl(var(--ivory)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Ownership fully allocated cost</p>
                                  <p className="text-2xl font-normal text-[hsl(var(--ivory))] tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>{fmtUsd(ownedHourlyCost)}/hr</p>
                                </div>
                                <div>
                                  <p className="text-[8px] text-[hsl(var(--ivory)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Charter market rate (est.)</p>
                                  <p className="text-2xl font-normal text-[hsl(var(--gold))] tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>{fmtUsd(charterOnlyHourlyCost)}/hr</p>
                                </div>
                              </div>
                              <div className="mt-4 pt-4 border-t border-[hsl(var(--gold)/0.2)]">
                                <p className="text-[8px] text-[hsl(var(--ivory)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                                  Ownership becomes cost-competitive above approximately
                                </p>
                                <p className="text-3xl font-normal text-[hsl(var(--gold))] tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>
                                  {Math.round(breakEvenHours).toLocaleString()} hrs/yr
                                </p>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <MetricCard label={`Charter cost at ${inputs.operating.annualFlightHours} hrs`} value={fmtUsd(inputs.operating.annualFlightHours * charterOnlyHourlyCost, true)} sub="Estimated charter spend" />
                              <MetricCard label="Ownership annual cost" value={fmtUsd(results.annualCashOperatingCost, true)} sub="Cash operating cost" />
                            </div>
                            <p className="mt-3 text-[9px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                              Charter rates are illustrative estimates for this aircraft category. Actual charter rates vary by operator, route, season, and availability. The break-even analysis is simplified and does not account for availability, scheduling flexibility, or aircraft customization.
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                  </motion.div>
                </AnimatePresence>

                {/* Download CTA */}
                <div className="mt-8 border-t border-[hsl(var(--gold)/0.3)] pt-6 flex flex-wrap gap-3">
                  <button
                    className="flex items-center gap-2 px-5 py-3 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[10px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                    style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                    onClick={() => window.print()}
                  >
                    <Download className="w-3.5 h-3.5" />
                    {ownership_intelligence.downloadLabel}
                  </button>
                  <Link
                    to="/private-office#consultation"
                    className="flex items-center gap-2 px-5 py-3 border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--navy))] text-[10px] tracking-[0.15em] uppercase hover:border-[hsl(var(--navy))] transition-all duration-200"
                    style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {ownership_intelligence.advisorLabel}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Disclaimer */}
        <section className="bg-[hsl(var(--navy))] py-8">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <p className="text-[10px] text-[hsl(var(--ivory)/0.4)] leading-relaxed max-w-4xl" style={{ fontFamily: 'var(--font-sans)' }}>
              <strong className="text-[hsl(var(--ivory)/0.6)]">{ownership_intelligence.disclaimerLabel}</strong> {ownership_intelligence.disclaimer}
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
