import { useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion } from 'motion/react';
import { CheckCircle, AlertTriangle, Shield } from 'lucide-react';
import { exchange_buyer } from 'virtual:content';
import ExchangeFormField from '@/components/exchange/ExchangeFormField';

type Status = 'idle' | 'submitting' | 'success' | 'error';

const AIRCRAFT_CATEGORIES = [
  { value: 'light_jet', label: 'Light Jet' },
  { value: 'midsize', label: 'Midsize' },
  { value: 'super_midsize', label: 'Super Midsize' },
  { value: 'large_cabin', label: 'Large Cabin' },
  { value: 'ultra_long_range', label: 'Ultra Long Range' },
  { value: 'vip_airliner', label: 'VIP Airliner' },
  { value: 'turboprop', label: 'Turboprop' },
  { value: 'helicopter', label: 'Helicopter' },
];

const TIMELINES = [
  { value: 'within_30_days', label: 'Within 30 days' },
  { value: 'within_60_days', label: 'Within 60 days' },
  { value: 'within_90_days', label: 'Within 90 days' },
  { value: 'within_6_months', label: 'Within 6 months' },
  { value: 'within_12_months', label: 'Within 12 months' },
  { value: 'flexible', label: 'Flexible' },
];

interface FormState {
  firstName: string; lastName: string; email: string; phone: string;
  company: string; country: string; passportCountry: string;
  aircraftCategory: string; preferredManufacturers: string; preferredModels: string;
  minYear: string; maxYear: string; maxAirframeHours: string;
  minRangeNm: string; minPassengers: string;
  acquisitionBudgetMin: string; acquisitionBudgetMax: string;
  financingRequired: boolean; financingNotes: string;
  purchaseTimeline: string; preferredDeliveryLocation: string;
  primaryMissionDescription: string; annualFlightHours: string; primaryBaseAirport: string;
  representedByBroker: boolean; brokerName: string; brokerFirm: string;
  brokerEmail: string; brokerCompensationDisclosed: boolean; brokerCompensationTerms: string;
  additionalNotes: string;
}

const EMPTY: FormState = {
  firstName: '', lastName: '', email: '', phone: '',
  company: '', country: '', passportCountry: '',
  aircraftCategory: '', preferredManufacturers: '', preferredModels: '',
  minYear: '', maxYear: '', maxAirframeHours: '',
  minRangeNm: '', minPassengers: '',
  acquisitionBudgetMin: '', acquisitionBudgetMax: '',
  financingRequired: false, financingNotes: '',
  purchaseTimeline: '', preferredDeliveryLocation: '',
  primaryMissionDescription: '', annualFlightHours: '', primaryBaseAirport: '',
  representedByBroker: false, brokerName: '', brokerFirm: '',
  brokerEmail: '', brokerCompensationDisclosed: false, brokerCompensationTerms: '',
  additionalNotes: '',
};

export default function ExchangeBuyerPage() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [status, setStatus] = useState<Status>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setErrorMsg('');
    try {
      const res = await fetch('/api/exchange/buyers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          minYear: form.minYear ? Number(form.minYear) : undefined,
          maxYear: form.maxYear ? Number(form.maxYear) : undefined,
          maxAirframeHours: form.maxAirframeHours ? Number(form.maxAirframeHours) : undefined,
          minRangeNm: form.minRangeNm ? Number(form.minRangeNm) : undefined,
          minPassengers: form.minPassengers ? Number(form.minPassengers) : undefined,
          acquisitionBudgetMin: form.acquisitionBudgetMin || undefined,
          acquisitionBudgetMax: form.acquisitionBudgetMax,
          annualFlightHours: form.annualFlightHours ? Number(form.annualFlightHours) : undefined,
        }),
      });
      const data = await res.json() as { ok?: boolean; id?: number; error?: string; message?: string };
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      setSubmittedRef(`ALT-B-${String(data.id ?? 0).padStart(4, '0')}`);
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'An error occurred. Please try again.');
    }
  };

  return (
    <>
      <Helmet>
        <title>Buyer Registration — Altivelor Exchange</title>
        <meta name="description" content="Register as a qualified aircraft buyer on Altivelor Exchange. Submit your acquisition requirements and begin the verification process." />
      </Helmet>

      <main>
        <section className="bg-[hsl(var(--navy))] pt-24 pb-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
              {exchange_buyer.eyebrow}
            </p>
            <h1 className="text-4xl font-normal text-[hsl(var(--ivory))] mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
              {exchange_buyer.heading}
            </h1>
            <div className="h-px w-20 bg-[hsl(var(--gold))] mb-4" />
            <p className="text-sm text-[hsl(var(--ivory)/0.6)] max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              {exchange_buyer.subheading}
            </p>
          </div>
        </section>

        <section className="bg-[hsl(var(--ivory))] py-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-8">

              {/* Form */}
              <div>
                {status === 'success' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center justify-center py-20 text-center bg-white border border-[hsl(var(--gold)/0.3)] px-8"
                    style={{ borderRadius: '2px' }}
                  >
                    <CheckCircle className="w-12 h-12 text-[hsl(var(--success))] mb-5" />
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                      Reference: {submittedRef}
                    </p>
                    <h2 className="text-2xl font-normal text-[hsl(var(--navy))] mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
                      {exchange_buyer.successHeading}
                    </h2>
                    <p className="text-sm text-[hsl(var(--navy)/0.6)] max-w-md leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      {exchange_buyer.successMessage}
                    </p>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSubmit} className="bg-white border border-[hsl(var(--gold)/0.3)] p-6 md:p-8" style={{ borderRadius: '2px' }}>

                    {/* Section: Identity */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Identity
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="First name" required value={form.firstName} onChange={(v) => set({ firstName: v })} placeholder="James" />
                        <ExchangeFormField label="Last name" required value={form.lastName} onChange={(v) => set({ lastName: v })} placeholder="Harrison" />
                        <ExchangeFormField label="Email address" required type="email" value={form.email} onChange={(v) => set({ email: v })} placeholder="james@example.com" className="md:col-span-2" />
                        <ExchangeFormField label="Phone" type="tel" value={form.phone} onChange={(v) => set({ phone: v })} placeholder="+1 (615) 555-0100" />
                        <ExchangeFormField label="Company / entity" value={form.company} onChange={(v) => set({ company: v })} placeholder="Harrison Capital LLC" />
                        <ExchangeFormField label="Country of residence" value={form.country} onChange={(v) => set({ country: v })} placeholder="United States" />
                        <ExchangeFormField label="Passport country" value={form.passportCountry} onChange={(v) => set({ passportCountry: v })} placeholder="United States" note="Required for identity verification" />
                      </div>
                    </div>

                    {/* Section: Acquisition requirements */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Acquisition requirements
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="Aircraft category" required type="select" value={form.aircraftCategory} onChange={(v) => set({ aircraftCategory: v })} options={AIRCRAFT_CATEGORIES} className="md:col-span-2" />
                        <ExchangeFormField label="Preferred manufacturers" value={form.preferredManufacturers} onChange={(v) => set({ preferredManufacturers: v })} placeholder="e.g. Gulfstream, Bombardier" note="Comma-separated" />
                        <ExchangeFormField label="Preferred models" value={form.preferredModels} onChange={(v) => set({ preferredModels: v })} placeholder="e.g. G550, G600, Global 7500" note="Comma-separated" />
                        <ExchangeFormField label="Minimum year" type="number" value={form.minYear} onChange={(v) => set({ minYear: v })} placeholder="2015" />
                        <ExchangeFormField label="Maximum year" type="number" value={form.maxYear} onChange={(v) => set({ maxYear: v })} placeholder="2024" />
                        <ExchangeFormField label="Maximum airframe hours" type="number" value={form.maxAirframeHours} onChange={(v) => set({ maxAirframeHours: v })} placeholder="8000" suffix="hrs" />
                        <ExchangeFormField label="Minimum range" type="number" value={form.minRangeNm} onChange={(v) => set({ minRangeNm: v })} placeholder="5000" suffix="nm" />
                        <ExchangeFormField label="Minimum passengers" type="number" value={form.minPassengers} onChange={(v) => set({ minPassengers: v })} placeholder="10" />
                      </div>
                    </div>

                    {/* Section: Budget & financing */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Budget & financing
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="Budget minimum" type="number" value={form.acquisitionBudgetMin} onChange={(v) => set({ acquisitionBudgetMin: v })} prefix="$" placeholder="20000000" note="USD" />
                        <ExchangeFormField label="Budget maximum" required type="number" value={form.acquisitionBudgetMax} onChange={(v) => set({ acquisitionBudgetMax: v })} prefix="$" placeholder="35000000" note="USD" />
                        <div className="md:col-span-2">
                          <ExchangeFormField label="Financing required" type="checkbox" checked={form.financingRequired} onChange={(v) => set({ financingRequired: v })} />
                        </div>
                        {form.financingRequired && (
                          <ExchangeFormField label="Financing notes" type="textarea" value={form.financingNotes} onChange={(v) => set({ financingNotes: v })} placeholder="Describe your financing arrangement or requirements" className="md:col-span-2" />
                        )}
                      </div>
                    </div>

                    {/* Section: Timeline & delivery */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Timeline & delivery
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="Purchase timeline" required type="select" value={form.purchaseTimeline} onChange={(v) => set({ purchaseTimeline: v })} options={TIMELINES} />
                        <ExchangeFormField label="Preferred delivery location" value={form.preferredDeliveryLocation} onChange={(v) => set({ preferredDeliveryLocation: v })} placeholder="e.g. KTEB, KPBI, LFPB" note="Airport code or city" />
                      </div>
                    </div>

                    {/* Section: Mission profile */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Mission profile
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="Primary mission description" type="textarea" value={form.primaryMissionDescription} onChange={(v) => set({ primaryMissionDescription: v })} placeholder="e.g. Transatlantic family travel, U.S. domestic business, international charter" className="md:col-span-2" />
                        <ExchangeFormField label="Estimated annual flight hours" type="number" value={form.annualFlightHours} onChange={(v) => set({ annualFlightHours: v })} placeholder="300" suffix="hrs/yr" />
                        <ExchangeFormField label="Primary base airport" value={form.primaryBaseAirport} onChange={(v) => set({ primaryBaseAirport: v })} placeholder="KTEB" note="ICAO or IATA code" />
                      </div>
                    </div>

                    {/* Section: Broker */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Broker representation
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <ExchangeFormField label="I am represented by a broker" type="checkbox" checked={form.representedByBroker} onChange={(v) => set({ representedByBroker: v })} />
                        </div>
                        {form.representedByBroker && (
                          <>
                            <ExchangeFormField label="Broker name" required value={form.brokerName} onChange={(v) => set({ brokerName: v })} placeholder="John Smith" />
                            <ExchangeFormField label="Broker firm" value={form.brokerFirm} onChange={(v) => set({ brokerFirm: v })} placeholder="Aviation Capital Partners" />
                            <ExchangeFormField label="Broker email" type="email" value={form.brokerEmail} onChange={(v) => set({ brokerEmail: v })} placeholder="jsmith@aviationcapital.com" />
                            <div className="md:col-span-2">
                              <ExchangeFormField label="I confirm that my broker's compensation arrangement has been disclosed to Altivelor and will be disclosed to any seller prior to introduction" required type="checkbox" checked={form.brokerCompensationDisclosed} onChange={(v) => set({ brokerCompensationDisclosed: v })} />
                            </div>
                            <ExchangeFormField label="Compensation terms" type="textarea" value={form.brokerCompensationTerms} onChange={(v) => set({ brokerCompensationTerms: v })} placeholder="Describe the compensation arrangement" className="md:col-span-2" />
                          </>
                        )}
                      </div>
                    </div>

                    {/* Additional notes */}
                    <div className="mb-8">
                      <ExchangeFormField label="Additional notes" type="textarea" value={form.additionalNotes} onChange={(v) => set({ additionalNotes: v })} placeholder="Any additional requirements, preferences, or context" rows={4} />
                    </div>

                    {/* Disclaimer */}
                    <div className="mb-6 p-4 bg-[hsl(var(--warning)/0.06)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                        <p className="text-[10px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                          {exchange_buyer.verificationNote}
                        </p>
                      </div>
                    </div>

                    {status === 'error' && (
                      <div className="mb-4 p-3 bg-[hsl(var(--destructive)/0.08)] border border-[hsl(var(--destructive)/0.3)]" style={{ borderRadius: '1px' }}>
                        <p className="text-xs text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{errorMsg}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={status === 'submitting'}
                      className="w-full py-3.5 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
                      style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                    >
                      {status === 'submitting' ? 'Submitting…' : exchange_buyer.submitLabel}
                    </button>
                  </form>
                )}
              </div>

              {/* Sidebar */}
              <div className="flex flex-col gap-4">
                <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <Shield className="w-4 h-4 text-[hsl(var(--gold))]" />
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                      Verification process
                    </p>
                  </div>
                  {[
                    'Identity documentation review',
                    'Proof of financial capability',
                    'Altivelor approval required',
                    'No introductions before verification',
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2 py-2 border-b border-[hsl(var(--gold)/0.1)] last:border-0">
                      <div className="w-1 h-1 bg-[hsl(var(--gold))] rounded-full mt-1.5 flex-shrink-0" />
                      <p className="text-xs text-[hsl(var(--ivory)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{item}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5" style={{ borderRadius: '2px' }}>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                    What happens next
                  </p>
                  {[
                    { n: '1', t: 'Altivelor reviews your submission' },
                    { n: '2', t: 'You are contacted to provide identity documentation' },
                    { n: '3', t: 'Financial capability is independently verified' },
                    { n: '4', t: 'Your account is activated and aircraft matching begins' },
                  ].map((s) => (
                    <div key={s.n} className="flex items-start gap-3 py-2 border-b border-[hsl(var(--gold)/0.15)] last:border-0">
                      <div className="w-5 h-5 bg-[hsl(var(--navy)/0.08)] flex items-center justify-center flex-shrink-0" style={{ borderRadius: '50%' }}>
                        <span className="text-[9px] text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>{s.n}</span>
                      </div>
                      <p className="text-xs text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{s.t}</p>
                    </div>
                  ))}
                </div>

                <div className="p-4 bg-[hsl(var(--warning)/0.06)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
                  <p className="text-[10px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    {exchange_buyer.brokerDisclosureNote}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
