import { useState, useEffect } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, CheckCircle, AlertTriangle, ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import { exchange_mandates } from 'virtual:content';
import ExchangeFormField from '@/components/exchange/ExchangeFormField';

interface Mandate {
  id: number;
  mandateRef: string;
  aircraftCategory: string;
  preferredManufacturers: string | null;
  preferredModels: string | null;
  minYear: number | null;
  maxYear: number | null;
  maxAirframeHours: number | null;
  minRangeNm: number | null;
  minPassengers: number | null;
  budgetRange: string | null;
  purchaseTimeline: string | null;
  preferredDeliveryLocation: string | null;
  additionalRequirements: string | null;
  buyerIdentityProtected: boolean;
  status: string;
  createdAt: string;
}

interface RespondForm {
  mandateId: number;
  respondentRole: string;
  firstName: string; lastName: string; email: string; phone: string; company: string;
  manufacturer: string; model: string; year: string; serialNumber: string;
  totalAirframeHours: string; askingPrice: string; priceOnRequest: boolean;
  locationCity: string; locationCountry: string; additionalNotes: string;
  brokerCompensationDisclosed: boolean; brokerCompensationTerms: string;
}

interface SubmitMandateForm {
  aircraftCategory: string; preferredManufacturers: string; preferredModels: string;
  minYear: string; maxYear: string; maxAirframeHours: string;
  minRangeNm: string; minPassengers: string;
  budgetRange: string; purchaseTimeline: string;
  preferredDeliveryLocation: string; additionalRequirements: string;
}

const AIRCRAFT_CATEGORIES = [
  { value: 'light_jet', label: 'Light Jet' },
  { value: 'midsize', label: 'Midsize' },
  { value: 'super_midsize', label: 'Super Midsize' },
  { value: 'large_cabin', label: 'Large Cabin' },
  { value: 'ultra_long_range', label: 'Ultra Long Range' },
  { value: 'vip_airliner', label: 'VIP Airliner' },
  { value: 'turboprop', label: 'Turboprop' },
];

const TIMELINES = [
  { value: 'within_30_days', label: 'Within 30 days' },
  { value: 'within_60_days', label: 'Within 60 days' },
  { value: 'within_90_days', label: 'Within 90 days' },
  { value: 'within_6_months', label: 'Within 6 months' },
  { value: 'within_12_months', label: 'Within 12 months' },
  { value: 'flexible', label: 'Flexible' },
];

const RESPONDENT_ROLES = [
  { value: 'seller', label: 'Aircraft owner / seller' },
  { value: 'broker', label: 'Authorized broker' },
];

const EMPTY_RESPOND: Omit<RespondForm, 'mandateId'> = {
  respondentRole: '', firstName: '', lastName: '', email: '', phone: '', company: '',
  manufacturer: '', model: '', year: '', serialNumber: '',
  totalAirframeHours: '', askingPrice: '', priceOnRequest: false,
  locationCity: '', locationCountry: '', additionalNotes: '',
  brokerCompensationDisclosed: false, brokerCompensationTerms: '',
};

const EMPTY_MANDATE: SubmitMandateForm = {
  aircraftCategory: '', preferredManufacturers: '', preferredModels: '',
  minYear: '', maxYear: '', maxAirframeHours: '',
  minRangeNm: '', minPassengers: '',
  budgetRange: '', purchaseTimeline: '',
  preferredDeliveryLocation: '', additionalRequirements: '',
};

export default function ExchangeMandatesPage() {
  const [mandates, setMandates] = useState<Mandate[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [respondingTo, setRespondingTo] = useState<number | null>(null);
  const [respondForm, setRespondForm] = useState<Omit<RespondForm, 'mandateId'>>(EMPTY_RESPOND);
  const [respondStatus, setRespondStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [respondError, setRespondError] = useState('');

  const [showSubmitMandate, setShowSubmitMandate] = useState(false);
  const [mandateForm, setMandateForm] = useState<SubmitMandateForm>(EMPTY_MANDATE);
  const [mandateStatus, setMandateStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [mandateError, setMandateError] = useState('');
  const [submittedMandateRef, setSubmittedMandateRef] = useState('');

  useEffect(() => {
    fetch('/api/exchange/mandates')
      .then((r) => r.json())
      .then((d: { mandates?: Mandate[]; availability?: string }) => {
        setMandates(d.mandates ?? []);
        setUnavailable(d.availability === 'unavailable');
        setLoading(false);
      })
      .catch(() => { setUnavailable(true); setLoading(false); });
  }, []);

  const setR = (patch: Partial<Omit<RespondForm, 'mandateId'>>) =>
    setRespondForm((f) => ({ ...f, ...patch }));

  const setM = (patch: Partial<SubmitMandateForm>) =>
    setMandateForm((f) => ({ ...f, ...patch }));

  const handleRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondingTo) return;
    setRespondStatus('submitting');
    setRespondError('');
    try {
      const res = await fetch('/api/exchange/mandates/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mandateId: respondingTo,
          ...respondForm,
          year: Number(respondForm.year),
          totalAirframeHours: respondForm.totalAirframeHours || undefined,
          askingPrice: respondForm.priceOnRequest ? undefined : (respondForm.askingPrice || undefined),
        }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      setRespondStatus('success');
    } catch (err) {
      setRespondStatus('error');
      setRespondError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const handleSubmitMandate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMandateStatus('submitting');
    setMandateError('');
    try {
      const res = await fetch('/api/exchange/mandates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...mandateForm,
          minYear: mandateForm.minYear ? Number(mandateForm.minYear) : undefined,
          maxYear: mandateForm.maxYear ? Number(mandateForm.maxYear) : undefined,
          maxAirframeHours: mandateForm.maxAirframeHours ? Number(mandateForm.maxAirframeHours) : undefined,
          minRangeNm: mandateForm.minRangeNm ? Number(mandateForm.minRangeNm) : undefined,
          minPassengers: mandateForm.minPassengers ? Number(mandateForm.minPassengers) : undefined,
        }),
      });
      const data = await res.json() as { ok?: boolean; mandateRef?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      setSubmittedMandateRef(data.mandateRef ?? '');
      setMandateStatus('success');
    } catch (err) {
      setMandateStatus('error');
      setMandateError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const categoryLabel = (cat: string) =>
    AIRCRAFT_CATEGORIES.find((c) => c.value === cat)?.label ?? cat;

  return (
    <>
      <Helmet>
        <title>Private Buyer Mandates — Altivelor Exchange</title>
        <meta name="description" content="Verified buyers confidentially advertise the aircraft they are seeking. Qualified sellers and brokers may respond through Altivelor." />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-[hsl(var(--navy))] pt-24 pb-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
              {exchange_mandates.eyebrow}
            </p>
            <h1 className="text-4xl font-normal text-[hsl(var(--ivory))] mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
              {exchange_mandates.heading}
            </h1>
            <div className="h-px w-20 bg-[hsl(var(--gold))] mb-4" />
            <p className="text-sm text-[hsl(var(--ivory)/0.6)] max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              {exchange_mandates.subheading}
            </p>
          </div>
        </section>

        <section className="bg-[hsl(var(--ivory))] py-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-8">

              {/* Mandates list */}
              <div>
                <div className="flex items-center justify-between mb-5">
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    {loading ? 'Loading…' : unavailable ? 'Mandate browsing unavailable' : `${mandates.length} active mandate${mandates.length !== 1 ? 's' : ''}`}
                  </p>
                  <div className="flex items-center gap-1.5 text-[9px] text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    <Eye className="w-3 h-3" />
                    Buyer identities protected
                  </div>
                </div>

                {loading ? (
                  <div className="flex flex-col gap-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-24 bg-[hsl(var(--navy)/0.05)] animate-pulse" style={{ borderRadius: '2px' }} />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {mandates.map((m) => {
                      const expanded = expandedId === m.id;
                      const responding = respondingTo === m.id;
                      return (
                        <div key={m.id} className="bg-white border border-[hsl(var(--gold)/0.3)]" style={{ borderRadius: '2px' }}>
                          {/* Header */}
                          <button
                            onClick={() => setExpandedId(expanded ? null : m.id)}
                            className="w-full flex items-start justify-between p-5 text-left hover:bg-[hsl(var(--ivory)/0.5)] transition-colors"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-1.5">
                                <span className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                                  {m.mandateRef}
                                </span>
                                <span className="text-[9px] px-2 py-0.5 bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border border-[hsl(var(--success)/0.3)]" style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
                                  Active
                                </span>
                              </div>
                              <p className="text-base font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>
                                {categoryLabel(m.aircraftCategory)}
                                {m.preferredManufacturers && ` — ${m.preferredManufacturers}`}
                              </p>
                              <div className="flex flex-wrap gap-3 mt-2">
                                {m.budgetRange && (
                                  <span className="text-[10px] text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                                    Budget: <strong className="text-[hsl(var(--navy)/0.8)]">{m.budgetRange}</strong>
                                  </span>
                                )}
                                {m.purchaseTimeline && (
                                  <span className="text-[10px] text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                                    Timeline: <strong className="text-[hsl(var(--navy)/0.8)]">{m.purchaseTimeline}</strong>
                                  </span>
                                )}
                                {m.preferredDeliveryLocation && (
                                  <span className="text-[10px] text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                                    Delivery: <strong className="text-[hsl(var(--navy)/0.8)]">{m.preferredDeliveryLocation}</strong>
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="ml-4 flex-shrink-0 text-[hsl(var(--navy)/0.4)]">
                              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </div>
                          </button>

                          {/* Expanded detail */}
                          <AnimatePresence>
                            {expanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="px-5 pb-5 border-t border-[hsl(var(--gold)/0.2)]">
                                  <div className="pt-4 grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                                    {[
                                      { label: 'Models', value: m.preferredModels },
                                      { label: 'Min year', value: m.minYear ? String(m.minYear) : null },
                                      { label: 'Max year', value: m.maxYear ? String(m.maxYear) : null },
                                      { label: 'Max airframe hours', value: m.maxAirframeHours ? `${m.maxAirframeHours.toLocaleString()} hrs` : null },
                                      { label: 'Min range', value: m.minRangeNm ? `${m.minRangeNm.toLocaleString()} nm` : null },
                                      { label: 'Min passengers', value: m.minPassengers ? String(m.minPassengers) : null },
                                    ].filter((r) => r.value).map((row) => (
                                      <div key={row.label}>
                                        <p className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</p>
                                        <p className="text-sm text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{row.value}</p>
                                      </div>
                                    ))}
                                  </div>

                                  {m.additionalRequirements && (
                                    <div className="mb-4 p-3 bg-[hsl(var(--ivory))] border border-[hsl(var(--gold)/0.2)]" style={{ borderRadius: '1px' }}>
                                      <p className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Additional requirements</p>
                                      <p className="text-xs text-[hsl(var(--navy)/0.7)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{m.additionalRequirements}</p>
                                    </div>
                                  )}

                                  <div className="flex items-center gap-1.5 mb-4 text-[9px] text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                                    <Eye className="w-3 h-3" />
                                    Buyer identity is protected. Altivelor will not disclose buyer contact information without buyer consent.
                                  </div>

                                  {!responding ? (
                                    <button
                                      onClick={() => { setRespondingTo(m.id); setRespondStatus('idle'); setRespondForm(EMPTY_RESPOND); }}
                                      className="flex items-center gap-2 px-4 py-2 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[9px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all"
                                      style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                                    >
                                      {exchange_mandates.respondCta}
                                    </button>
                                  ) : respondStatus === 'success' ? (
                                    <div className="flex items-center gap-2 p-3 bg-[hsl(var(--success)/0.08)] border border-[hsl(var(--success)/0.3)]" style={{ borderRadius: '1px' }}>
                                      <CheckCircle className="w-4 h-4 text-[hsl(var(--success))]" />
                                      <p className="text-xs text-[hsl(var(--success))]" style={{ fontFamily: 'var(--font-sans)' }}>
                                        Response received. Altivelor will review your submission.
                                      </p>
                                    </div>
                                  ) : (
                                    <form onSubmit={handleRespond} className="border border-[hsl(var(--gold)/0.3)] p-4 bg-[hsl(var(--ivory))]" style={{ borderRadius: '2px' }}>
                                      <div className="flex items-center justify-between mb-4">
                                        <p className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                                          Respond to {m.mandateRef}
                                        </p>
                                        <button type="button" onClick={() => setRespondingTo(null)}>
                                          <X className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />
                                        </button>
                                      </div>

                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                                        <ExchangeFormField label="Your role" required type="select" value={respondForm.respondentRole} onChange={(v) => setR({ respondentRole: v })} options={RESPONDENT_ROLES} className="md:col-span-2" />
                                        <ExchangeFormField label="First name" required value={respondForm.firstName} onChange={(v) => setR({ firstName: v })} />
                                        <ExchangeFormField label="Last name" required value={respondForm.lastName} onChange={(v) => setR({ lastName: v })} />
                                        <ExchangeFormField label="Email" required type="email" value={respondForm.email} onChange={(v) => setR({ email: v })} />
                                        <ExchangeFormField label="Phone" type="tel" value={respondForm.phone} onChange={(v) => setR({ phone: v })} />
                                        <ExchangeFormField label="Company" value={respondForm.company} onChange={(v) => setR({ company: v })} className="md:col-span-2" />
                                      </div>

                                      <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>Aircraft being offered</p>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                                        <ExchangeFormField label="Manufacturer" required value={respondForm.manufacturer} onChange={(v) => setR({ manufacturer: v })} />
                                        <ExchangeFormField label="Model" required value={respondForm.model} onChange={(v) => setR({ model: v })} />
                                        <ExchangeFormField label="Year" required type="number" value={respondForm.year} onChange={(v) => setR({ year: v })} />
                                        <ExchangeFormField label="Serial number" value={respondForm.serialNumber} onChange={(v) => setR({ serialNumber: v })} />
                                        <ExchangeFormField label="Airframe hours" type="number" value={respondForm.totalAirframeHours} onChange={(v) => setR({ totalAirframeHours: v })} suffix="hrs" />
                                        <ExchangeFormField label="Location city" value={respondForm.locationCity} onChange={(v) => setR({ locationCity: v })} />
                                        <div className="md:col-span-2">
                                          <ExchangeFormField label="Price on request" type="checkbox" checked={respondForm.priceOnRequest} onChange={(v) => setR({ priceOnRequest: v })} />
                                        </div>
                                        {!respondForm.priceOnRequest && (
                                          <ExchangeFormField label="Asking price" type="number" value={respondForm.askingPrice} onChange={(v) => setR({ askingPrice: v })} prefix="$" />
                                        )}
                                        <ExchangeFormField label="Additional notes" type="textarea" value={respondForm.additionalNotes} onChange={(v) => setR({ additionalNotes: v })} className="md:col-span-2" />
                                      </div>

                                      {respondForm.respondentRole === 'broker' && (
                                        <div className="mb-4">
                                          <ExchangeFormField label="I confirm that my broker compensation arrangement will be disclosed to Altivelor and to the buyer prior to any introduction" required type="checkbox" checked={respondForm.brokerCompensationDisclosed} onChange={(v) => setR({ brokerCompensationDisclosed: v })} />
                                        </div>
                                      )}

                                      {respondStatus === 'error' && (
                                        <div className="mb-3 p-2 bg-[hsl(var(--destructive)/0.08)] border border-[hsl(var(--destructive)/0.3)]" style={{ borderRadius: '1px' }}>
                                          <p className="text-[10px] text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{respondError}</p>
                                        </div>
                                      )}

                                      <button
                                        type="submit"
                                        disabled={respondStatus === 'submitting'}
                                        className="w-full py-2.5 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[9px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all disabled:opacity-50"
                                        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                                      >
                                        {respondStatus === 'submitting' ? 'Submitting…' : 'Submit response'}
                                      </button>
                                    </form>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sidebar: submit mandate + notes */}
              <div className="flex flex-col gap-4">
                {/* Confidentiality note */}
                <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <Eye className="w-4 h-4 text-[hsl(var(--gold))]" />
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                      Confidentiality
                    </p>
                  </div>
                  <p className="text-xs text-[hsl(var(--ivory)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    {exchange_mandates.confidentialityNote}
                  </p>
                </div>

                {/* Respond note */}
                <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-4" style={{ borderRadius: '2px' }}>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                    <p className="text-[10px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      {exchange_mandates.respondNote}
                    </p>
                  </div>
                </div>

                {/* Submit a mandate */}
                <div className="bg-white border border-[hsl(var(--gold)/0.3)]" style={{ borderRadius: '2px' }}>
                  <button
                    onClick={() => setShowSubmitMandate((v) => !v)}
                    className="w-full flex items-center justify-between p-4 hover:bg-[hsl(var(--ivory)/0.5)] transition-colors"
                  >
                    <div>
                      <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                        {exchange_mandates.submitMandateHeading}
                      </p>
                      <p className="text-xs text-[hsl(var(--navy)/0.6)] text-left" style={{ fontFamily: 'var(--font-sans)' }}>
                        {exchange_mandates.submitMandateDescription}
                      </p>
                    </div>
                    {showSubmitMandate ? <ChevronUp className="w-4 h-4 text-[hsl(var(--navy)/0.4)] flex-shrink-0 ml-3" /> : <Plus className="w-4 h-4 text-[hsl(var(--navy)/0.4)] flex-shrink-0 ml-3" />}
                  </button>

                  <AnimatePresence>
                    {showSubmitMandate && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 border-t border-[hsl(var(--gold)/0.2)]">
                          {mandateStatus === 'success' ? (
                            <div className="pt-4 flex flex-col items-center text-center">
                              <CheckCircle className="w-8 h-8 text-[hsl(var(--success))] mb-3" />
                              <p className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                                {submittedMandateRef}
                              </p>
                              <p className="text-xs text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                                Your mandate has been submitted. Altivelor will review and publish it to qualified sellers.
                              </p>
                            </div>
                          ) : (
                            <form onSubmit={handleSubmitMandate} className="pt-4">
                              <div className="mb-3 p-2.5 bg-[hsl(var(--warning)/0.06)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
                                <p className="text-[9px] text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>
                                  {exchange_mandates.submitMandateNote}
                                </p>
                              </div>
                              <div className="flex flex-col gap-3">
                                <ExchangeFormField label="Aircraft category" required type="select" value={mandateForm.aircraftCategory} onChange={(v) => setM({ aircraftCategory: v })} options={AIRCRAFT_CATEGORIES} />
                                <ExchangeFormField label="Preferred manufacturers" value={mandateForm.preferredManufacturers} onChange={(v) => setM({ preferredManufacturers: v })} placeholder="e.g. Gulfstream, Bombardier" />
                                <ExchangeFormField label="Preferred models" value={mandateForm.preferredModels} onChange={(v) => setM({ preferredModels: v })} placeholder="e.g. G550, Global 7500" />
                                <ExchangeFormField label="Budget range" required value={mandateForm.budgetRange} onChange={(v) => setM({ budgetRange: v })} placeholder="e.g. $25M – $40M" note="No exact figure required" />
                                <ExchangeFormField label="Purchase timeline" required type="select" value={mandateForm.purchaseTimeline} onChange={(v) => setM({ purchaseTimeline: v })} options={TIMELINES} />
                                <ExchangeFormField label="Preferred delivery location" value={mandateForm.preferredDeliveryLocation} onChange={(v) => setM({ preferredDeliveryLocation: v })} placeholder="e.g. KTEB, KPBI" />
                                <ExchangeFormField label="Additional requirements" type="textarea" value={mandateForm.additionalRequirements} onChange={(v) => setM({ additionalRequirements: v })} placeholder="Engine programs, maintenance status, operating history requirements…" rows={3} />
                              </div>

                              {mandateStatus === 'error' && (
                                <div className="mt-3 p-2 bg-[hsl(var(--destructive)/0.08)] border border-[hsl(var(--destructive)/0.3)]" style={{ borderRadius: '1px' }}>
                                  <p className="text-[10px] text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{mandateError}</p>
                                </div>
                              )}

                              <button
                                type="submit"
                                disabled={mandateStatus === 'submitting'}
                                className="mt-4 w-full py-2.5 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[9px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all disabled:opacity-50"
                                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                              >
                                {mandateStatus === 'submitting' ? 'Submitting…' : exchange_mandates.submitMandateCta}
                              </button>
                            </form>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
