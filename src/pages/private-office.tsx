import { useId, useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield, Landmark, UserCheck, Users, Settings, Plane,
  Warehouse, Fuel, Wrench, Cog, Search, FileText, Globe,
  Scale, Calculator, Wifi, Car, Utensils, ChevronDown,
  ChevronUp, AlertTriangle, CheckCircle, ArrowRight, Lock,
  Star, Building2, PaintBucket, Armchair,
} from 'lucide-react';
import { private_office } from 'virtual:content';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import { resolveIllustrativeCabinMedia } from '@/lib/aircraft-assets';

const HERO_CABIN_AIRCRAFT = SHOWROOM_AIRCRAFT.find((aircraft) => aircraft.id === 'g600');
const HERO_CABIN = HERO_CABIN_AIRCRAFT ? resolveIllustrativeCabinMedia(HERO_CABIN_AIRCRAFT) : null;

// ── Icon map ──────────────────────────────────────────────────────────────────
const ICON_MAP: Record<string, React.ReactNode> = {
  shield:       <Shield className="w-5 h-5" />,
  landmark:     <Landmark className="w-5 h-5" />,
  'user-check': <UserCheck className="w-5 h-5" />,
  users:        <Users className="w-5 h-5" />,
  settings:     <Settings className="w-5 h-5" />,
  plane:        <Plane className="w-5 h-5" />,
  warehouse:    <Warehouse className="w-5 h-5" />,
  fuel:         <Fuel className="w-5 h-5" />,
  wrench:       <Wrench className="w-5 h-5" />,
  cog:          <Cog className="w-5 h-5" />,
  search:       <Search className="w-5 h-5" />,
  'file-text':  <FileText className="w-5 h-5" />,
  globe:        <Globe className="w-5 h-5" />,
  scale:        <Scale className="w-5 h-5" />,
  calculator:   <Calculator className="w-5 h-5" />,
  armchair:     <Armchair className="w-5 h-5" />,
  paintbrush:   <PaintBucket className="w-5 h-5" />,
  wifi:         <Wifi className="w-5 h-5" />,
  car:          <Car className="w-5 h-5" />,
  utensils:     <Utensils className="w-5 h-5" />,
};

const CATEGORY_ORDER = [
  'Risk & protection',
  'Finance & acquisition',
  'Crew & personnel',
  'Operations',
  'Airworthiness',
  'Regulatory & legal',
  'Completions & modifications',
  'Travel services',
];

const FADE_UP = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' as const } },
};

// ── Types ─────────────────────────────────────────────────────────────────────
interface ServiceItem {
  id: string; name: string; category: string; description: string;
  regulated: boolean; regulatoryNote: string; typicalProviders: string;
  priceIndicator: string; icon: string;
}

type QuoteStatus = 'idle' | 'submitting' | 'success' | 'error';
type ConsultStatus = 'idle' | 'submitting' | 'success' | 'error';
type ProviderStatus = 'idle' | 'submitting' | 'success' | 'error';

interface QuoteForm {
  serviceId: string; serviceName: string;
  firstName: string; lastName: string; email: string; phone: string;
  company: string; aircraftDescription: string; notes: string;
}

interface ConsultForm {
  firstName: string; lastName: string; email: string; phone: string;
  company: string; aircraftDescription: string;
  servicesRequested: string[]; currentProviders: string; notes: string;
}

interface ProviderForm {
  companyName: string; contactName: string; email: string; phone: string;
  website: string; serviceCategories: string[]; geographicCoverage: string;
  licensesCertifications: string; yearsInOperation: string; description: string;
}

const EMPTY_QUOTE: QuoteForm = {
  serviceId: '', serviceName: '', firstName: '', lastName: '',
  email: '', phone: '', company: '', aircraftDescription: '', notes: '',
};

const EMPTY_CONSULT: ConsultForm = {
  firstName: '', lastName: '', email: '', phone: '', company: '',
  aircraftDescription: '', servicesRequested: [], currentProviders: '', notes: '',
};

const EMPTY_PROVIDER: ProviderForm = {
  companyName: '', contactName: '', email: '', phone: '', website: '',
  serviceCategories: [], geographicCoverage: '', licensesCertifications: '',
  yearsInOperation: '', description: '',
};

// ── Small shared components ───────────────────────────────────────────────────
function FieldInput({
  label, value, onChange, type = 'text', placeholder = '', required = false, className = '',
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean; className?: string;
}) {
  const fieldId = useId();
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}{required && <span className="text-[hsl(var(--gold)/0.7)] ml-0.5">*</span>}
      </label>
      <input
        id={fieldId}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full bg-[hsl(var(--navy)/0.4)] border border-[hsl(var(--gold)/0.25)] text-[hsl(var(--ivory)/0.9)] text-sm px-3 py-2.5 focus:outline-none focus:border-[hsl(var(--gold)/0.6)] placeholder:text-[hsl(var(--ivory)/0.2)]"
        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
      />
    </div>
  );
}

function FieldTextarea({
  label, value, onChange, placeholder = '', rows = 3, className = '',
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; rows?: number; className?: string;
}) {
  const fieldId = useId();
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}
      </label>
      <textarea
        id={fieldId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full bg-[hsl(var(--navy)/0.4)] border border-[hsl(var(--gold)/0.25)] text-[hsl(var(--ivory)/0.9)] text-sm px-3 py-2.5 focus:outline-none focus:border-[hsl(var(--gold)/0.6)] placeholder:text-[hsl(var(--ivory)/0.2)] resize-none"
        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
      />
    </div>
  );
}



// ── Quote modal ───────────────────────────────────────────────────────────────
function QuoteModal({
  form, setForm, status, error, onSubmit, onClose,
}: {
  form: QuoteForm;
  setForm: (p: Partial<QuoteForm>) => void;
  status: QuoteStatus;
  error: string;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        className="relative w-full max-w-lg bg-[hsl(var(--navy))] border border-[hsl(var(--gold)/0.3)] overflow-y-auto max-h-[90vh]"
        style={{ borderRadius: '2px' }}
      >
        <div className="p-6">
          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.7)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                Request quote
              </p>
              <h3 className="text-xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
                {form.serviceName}
              </h3>
            </div>
            <button onClick={onClose} className="text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.8)] transition-colors text-lg leading-none mt-1">×</button>
          </div>

          <div className="mb-4 p-3 border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy)/0.5)]" style={{ borderRadius: '1px' }}>
            <p className="text-[9px] text-[hsl(var(--ivory)/0.45)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              Altivelor will coordinate with qualified providers on your behalf. All compensation arrangements are disclosed in writing before any referral is made. You are under no obligation to use any referred provider.
            </p>
          </div>

          {status === 'success' ? (
            <div className="flex flex-col items-center py-10 text-center">
              <CheckCircle className="w-10 h-10 text-[hsl(var(--success))] mb-3" />
              <p className="text-base font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Quote request received</p>
              <p className="text-xs text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                Altivelor will coordinate with qualified providers and respond within two business days.
              </p>
              <button onClick={onClose} className="mt-6 px-6 py-2.5 border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] text-[10px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold)/0.1)] transition-colors" style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <FieldInput label="First name" value={form.firstName} onChange={(v) => setForm({ firstName: v })} required />
                <FieldInput label="Last name" value={form.lastName} onChange={(v) => setForm({ lastName: v })} required />
              </div>
              <FieldInput label="Email" type="email" value={form.email} onChange={(v) => setForm({ email: v })} required />
              <FieldInput label="Phone" type="tel" value={form.phone} onChange={(v) => setForm({ phone: v })} />
              <FieldInput label="Company" value={form.company} onChange={(v) => setForm({ company: v })} />
              <FieldInput label="Aircraft" value={form.aircraftDescription} onChange={(v) => setForm({ aircraftDescription: v })} placeholder="e.g. 2021 Gulfstream G600" />
              <FieldTextarea label="Notes" value={form.notes} onChange={(v) => setForm({ notes: v })} placeholder="Any specific requirements or questions" rows={3} />

              {status === 'error' && (
                <p className="text-xs text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{error}</p>
              )}

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="mt-1 py-3 border border-[hsl(var(--gold))] text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                {status === 'submitting' ? 'Submitting…' : 'Request quote'}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function PrivateOfficePage() {
  const services = private_office.serviceCategories as ServiceItem[];

  // Active category filter
  const [activeCategory, setActiveCategory] = useState<string>('All');

  // Quote modal
  const [quoteForm, setQuoteFormState] = useState<QuoteForm>(EMPTY_QUOTE);
  const [quoteStatus, setQuoteStatus] = useState<QuoteStatus>('idle');
  const [quoteError, setQuoteError] = useState('');
  const setQuoteForm = (p: Partial<QuoteForm>) => setQuoteFormState((f) => ({ ...f, ...p }));

  const openQuote = (svc: ServiceItem) => {
    setQuoteFormState({ ...EMPTY_QUOTE, serviceId: svc.id, serviceName: svc.name });
    setQuoteStatus('idle');
    setQuoteError('');
  };
  const closeQuote = () => setQuoteFormState(EMPTY_QUOTE);

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteStatus('submitting');
    try {
      const res = await fetch('/api/private-office/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quoteForm),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      setQuoteStatus('success');
    } catch (err) {
      setQuoteStatus('error');
      setQuoteError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  // Consultation form
  const [consultForm, setConsultFormState] = useState<ConsultForm>(EMPTY_CONSULT);
  const [consultStatus, setConsultStatus] = useState<ConsultStatus>('idle');
  const [consultError, setConsultError] = useState('');
  const setConsult = (p: Partial<ConsultForm>) => setConsultFormState((f) => ({ ...f, ...p }));

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConsultStatus('submitting');
    try {
      const res = await fetch('/api/private-office/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(consultForm),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      setConsultStatus('success');
    } catch (err) {
      setConsultStatus('error');
      setConsultError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  // Provider application
  const [providerForm, setProviderFormState] = useState<ProviderForm>(EMPTY_PROVIDER);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus>('idle');
  const [providerError, setProviderError] = useState('');
  const [showProviderForm, setShowProviderForm] = useState(false);
  const setProvider = (p: Partial<ProviderForm>) => setProviderFormState((f) => ({ ...f, ...p }));

  const toggleProviderCategory = (cat: string) => {
    setProvider({
      serviceCategories: providerForm.serviceCategories.includes(cat)
        ? providerForm.serviceCategories.filter((c) => c !== cat)
        : [...providerForm.serviceCategories, cat],
    });
  };

  const handleProviderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProviderStatus('submitting');
    try {
      const res = await fetch('/api/private-office/provider-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(providerForm),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      setProviderStatus('success');
    } catch (err) {
      setProviderStatus('error');
      setProviderError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  // Admin dashboard accordion
  const [showAdmin, setShowAdmin] = useState(false);

  // Filtered services
  const filteredServices = activeCategory === 'All'
    ? services
    : services.filter((s) => s.category === activeCategory);

  const isQuoteOpen = quoteForm.serviceId !== '';

  return (
    <>
      <Helmet>
        <title>Altivelor Private Office — Aviation Family Office Services</title>
        <meta name="description" content="Altivelor Private Office coordinates every dimension of aircraft ownership — insurance, financing, crew, maintenance, completions, and travel services — through a single relationship managed on your behalf." />
        <meta property="og:title" content="Altivelor Private Office" />
        <meta property="og:description" content="Your aviation family office. Every service coordinated, every provider vetted, every commercial relationship disclosed." />
        <meta property="og:type" content="website" />
      </Helmet>

      {/* Quote modal */}
      <AnimatePresence>
        {isQuoteOpen && (
          <QuoteModal
            form={quoteForm}
            setForm={setQuoteForm}
            status={quoteStatus}
            error={quoteError}
            onSubmit={handleQuoteSubmit}
            onClose={closeQuote}
          />
        )}
      </AnimatePresence>

      <main>
        {/* ── Hero ──────────────────────────────────────────────────────────── */}
        <section className="bg-[hsl(var(--navy))] pt-24 pb-16 relative overflow-hidden">
          {/* Subtle grid texture */}
          <div className="absolute inset-0 opacity-[0.02]" style={{
            backgroundImage: 'linear-gradient(hsl(var(--gold)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--gold)) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }} />
          {/* Vertical rule */}
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[hsl(var(--gold)/0.06)]" />

          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <motion.div initial="hidden" animate="visible" variants={FADE_UP} className="max-w-3xl">
              <p className="text-[10px] tracking-[0.4em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                {private_office.eyebrow}
              </p>
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-normal text-[hsl(var(--ivory))] mb-5 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                {private_office.heading}
              </h1>
              <div className="h-px w-24 bg-[hsl(var(--gold))] mb-7" />
              <p className="text-base font-light text-[hsl(var(--ivory)/0.65)] leading-relaxed mb-8 max-w-2xl" style={{ fontFamily: 'var(--font-sans)' }}>
                {private_office.subheading}
              </p>
              <div className="flex flex-wrap gap-4">
                <a
                  href="#consultation"
                  className="flex items-center gap-2 px-7 py-3.5 bg-[hsl(var(--gold))] text-[hsl(var(--navy))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold)/0.85)] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  Request consultation
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <a
                  href="#services"
                  className="flex items-center gap-2 px-7 py-3.5 border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:border-[hsl(var(--gold))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  Explore services
                </a>
                {import.meta.env.VITE_PRIVATE_VIEWING_STAGE === 'true' && (
                  <Link to="/partner-alliance?from=reserve#member-benefits" className="inline-flex items-center gap-2 px-7 py-3.5 text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:underline underline-offset-4">
                    Preview Reserve introductions <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </motion.div>
            {HERO_CABIN && (
              <figure className="m-0">
                <div className="relative overflow-hidden border border-[hsl(var(--gold)/0.25)]" style={{ borderRadius: '2px', aspectRatio: '4 / 3' }}>
                  <img
                    src={HERO_CABIN.url}
                    alt="Illustrative large-cabin jet interior concept; not aircraft photography"
                    data-showroom-illustration="true"
                    className="h-full w-full object-cover"
                    width={960}
                    height={720}
                    loading="eager"
                  />
                  <span className="absolute bottom-3 left-3 border border-[hsl(var(--gold)/0.55)] bg-[hsl(var(--navy-deep)/0.9)] px-3 py-2 text-[9px] uppercase tracking-[0.12em] text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-sans)' }}>
                    Illustrative cabin concept · not aircraft photography
                  </span>
                </div>
              </figure>
            )}
          </div>
        </section>

        {/* ── Mission statement ─────────────────────────────────────────────── */}
        <section className="bg-[hsl(var(--navy)/0.97)] border-b border-[hsl(var(--gold)/0.12)] py-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8 items-center">
              <div>
                <p className="text-[9px] tracking-[0.3em] uppercase text-[hsl(var(--gold)/0.6)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                  Our purpose
                </p>
                <div className="h-px w-12 bg-[hsl(var(--gold)/0.4)]" />
              </div>
              <p className="text-base font-light text-[hsl(var(--ivory)/0.7)] leading-relaxed italic" style={{ fontFamily: 'var(--font-heading)' }}>
                "{private_office.missionStatement}"
              </p>
            </div>
          </div>
        </section>

        {/* ── Disclosure notice ─────────────────────────────────────────────── */}
        <section className="bg-[hsl(var(--navy)/0.95)] border-b border-[hsl(var(--gold)/0.1)] py-5">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="flex items-start gap-3">
              <Scale className="w-4 h-4 text-[hsl(var(--gold)/0.5)] flex-shrink-0 mt-0.5" />
              <p className="text-[10px] text-[hsl(var(--ivory)/0.4)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                <span className="text-[hsl(var(--gold)/0.7)] font-medium">Compensation disclosure:</span>{' '}
                {private_office.disclosureNotice}
              </p>
            </div>
          </div>
        </section>

        {/* ── Service categories ────────────────────────────────────────────── */}
        <section id="services" className="bg-[hsl(var(--ivory))] py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={FADE_UP} className="mb-10">
              <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                Service catalogue
              </p>
              <h2 className="text-3xl font-normal text-[hsl(var(--navy))] mb-3 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                Every dimension of ownership, coordinated
              </h2>
              <div className="h-px w-16 bg-[hsl(var(--gold))] mb-6" />
              <p className="text-sm text-[hsl(var(--navy)/0.55)] max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                Twenty service categories spanning the full lifecycle of aircraft ownership. Request a quote from multiple qualified providers and compare pricing, coverage, and availability. You may engage your own providers at any time without penalty.
              </p>
            </motion.div>

            {/* Category filter tabs */}
            <div className="flex flex-wrap gap-2 mb-8">
              {['All', ...CATEGORY_ORDER].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={[
                    'px-4 py-2 text-[9px] tracking-[0.12em] uppercase border transition-all duration-150',
                    activeCategory === cat
                      ? 'bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] border-[hsl(var(--navy))]'
                      : 'bg-white text-[hsl(var(--navy)/0.55)] border-[hsl(var(--gold)/0.35)] hover:border-[hsl(var(--navy)/0.4)] hover:text-[hsl(var(--navy)/0.8)]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Service grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredServices.map((svc, i) => (
                <motion.div
                  key={svc.id}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35, delay: (i % 8) * 0.04 } } }}
                  className="bg-white border border-[hsl(var(--gold)/0.3)] flex flex-col"
                  style={{ borderRadius: '2px' }}
                >
                  {/* Card header */}
                  <div className="p-5 flex-1">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-9 h-9 bg-[hsl(var(--navy)/0.06)] flex items-center justify-center text-[hsl(var(--navy)/0.6)]" style={{ borderRadius: '2px' }}>
                        {ICON_MAP[svc.icon] ?? <Settings className="w-5 h-5" />}
                      </div>
                      {svc.regulated && (
                        <span className="flex items-center gap-1 text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--warning))] border border-[hsl(var(--warning)/0.35)] px-1.5 py-0.5 bg-[hsl(var(--warning)/0.06)]" style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
                          <Lock className="w-2.5 h-2.5" />
                          Regulated
                        </span>
                      )}
                    </div>

                    <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold))] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                      {svc.category}
                    </p>
                    <h3 className="text-sm font-normal text-[hsl(var(--navy))] mb-2 leading-snug" style={{ fontFamily: 'var(--font-heading)' }}>
                      {svc.name}
                    </h3>
                    <p className="text-xs text-[hsl(var(--navy)/0.55)] leading-relaxed mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                      {svc.description}
                    </p>

                    {svc.regulated && svc.regulatoryNote && (
                      <div className="flex items-start gap-1.5 p-2 bg-[hsl(var(--warning)/0.05)] border border-[hsl(var(--warning)/0.2)] mb-3" style={{ borderRadius: '1px' }}>
                        <AlertTriangle className="w-3 h-3 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                        <p className="text-[9px] text-[hsl(var(--navy)/0.5)] leading-snug" style={{ fontFamily: 'var(--font-sans)' }}>
                          {svc.regulatoryNote}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3 h-3 text-[hsl(var(--navy)/0.3)]" />
                        <p className="text-[9px] text-[hsl(var(--navy)/0.45)]" style={{ fontFamily: 'var(--font-sans)' }}>
                          {svc.typicalProviders}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Star className="w-3 h-3 text-[hsl(var(--gold)/0.7)]" />
                        <p className="text-[9px] text-[hsl(var(--navy)/0.45)]" style={{ fontFamily: 'var(--font-sans)' }}>
                          {svc.priceIndicator}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card footer */}
                  <div className="border-t border-[hsl(var(--gold)/0.2)] p-3">
                    <button
                      onClick={() => openQuote(svc)}
                      className="w-full py-2 border border-[hsl(var(--navy)/0.2)] text-[hsl(var(--navy)/0.7)] text-[9px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--navy))] hover:text-[hsl(var(--ivory))] hover:border-[hsl(var(--navy))] transition-all duration-150"
                      style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                    >
                      Request quote
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Own provider notice ───────────────────────────────────────────── */}
        <section className="bg-white py-8 border-y border-[hsl(var(--gold)/0.2)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="flex items-start gap-4">
              <CheckCircle className="w-5 h-5 text-[hsl(var(--success))] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-normal text-[hsl(var(--navy))] mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
                  Your providers are always welcome
                </p>
                <p className="text-sm text-[hsl(var(--navy)/0.55)] leading-relaxed max-w-3xl" style={{ fontFamily: 'var(--font-sans)' }}>
                  Altivelor Private Office is designed to complement your existing relationships, not replace them. You may engage your own insurance broker, maintenance facility, legal counsel, or any other provider at any time without penalty, disadvantage, or change in service level. Our role is coordination and advocacy — not exclusivity.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Provider registration ─────────────────────────────────────────── */}
        <section className="bg-[hsl(var(--ivory))] py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_480px] gap-12 items-start">
              <div>
                <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={FADE_UP}>
                  <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                    Provider network
                  </p>
                  <h2 className="text-3xl font-normal text-[hsl(var(--navy))] mb-3 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                    {private_office.providerRegistrationHeading}
                  </h2>
                  <div className="h-px w-16 bg-[hsl(var(--gold))] mb-5" />
                  <p className="text-sm text-[hsl(var(--navy)/0.6)] leading-relaxed mb-6 max-w-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                    {private_office.providerRegistrationDescription}
                  </p>

                  {/* Provider standards */}
                  <div className="flex flex-col gap-3 mb-6">
                    {[
                      'Written provider agreement disclosing all compensation arrangements',
                      'Defined service standards and client protection protocols',
                      'Current licensure and authorization for regulated services',
                      'Client satisfaction monitoring and annual review',
                      'Transparent commission disclosure to every referred client',
                    ].map((item) => (
                      <div key={item} className="flex items-start gap-2.5">
                        <CheckCircle className="w-3.5 h-3.5 text-[hsl(var(--success))] flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-[hsl(var(--navy)/0.65)]" style={{ fontFamily: 'var(--font-sans)' }}>{item}</p>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 bg-[hsl(var(--navy)/0.04)] border border-[hsl(var(--navy)/0.1)]" style={{ borderRadius: '1px' }}>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      {private_office.providerRegistrationNote}
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Provider application form */}
              <div>
                <button
                  onClick={() => setShowProviderForm((v) => !v)}
                  className="w-full flex items-center justify-between p-4 bg-white border border-[hsl(var(--gold)/0.4)] hover:bg-[hsl(var(--ivory)/0.5)] transition-colors mb-0"
                  style={{ borderRadius: showProviderForm ? '2px 2px 0 0' : '2px' }}
                >
                  <p className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    Apply to become a preferred provider
                  </p>
                  {showProviderForm ? <ChevronUp className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" /> : <ChevronDown className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />}
                </button>

                <AnimatePresence>
                  {showProviderForm && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="bg-[hsl(var(--navy))] border border-t-0 border-[hsl(var(--gold)/0.3)] p-6" style={{ borderRadius: '0 0 2px 2px' }}>
                        {providerStatus === 'success' ? (
                          <div className="flex flex-col items-center py-10 text-center">
                            <CheckCircle className="w-10 h-10 text-[hsl(var(--success))] mb-3" />
                            <p className="text-base font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Application received</p>
                            <p className="text-xs text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                              The Altivelor Private Office team will review your application and respond within five business days.
                            </p>
                          </div>
                        ) : (
                          <form onSubmit={handleProviderSubmit} className="flex flex-col gap-3">
                            <div className="grid grid-cols-2 gap-3">
                              <FieldInput label="Company name" value={providerForm.companyName} onChange={(v) => setProvider({ companyName: v })} required className="col-span-2" />
                              <FieldInput label="Contact name" value={providerForm.contactName} onChange={(v) => setProvider({ contactName: v })} required />
                              <FieldInput label="Email" type="email" value={providerForm.email} onChange={(v) => setProvider({ email: v })} required />
                              <FieldInput label="Phone" type="tel" value={providerForm.phone} onChange={(v) => setProvider({ phone: v })} />
                              <FieldInput label="Website" type="url" value={providerForm.website} onChange={(v) => setProvider({ website: v })} />
                            </div>

                            {/* Service categories multi-select */}
                            <div>
                              <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                                Service categories <span className="text-[hsl(var(--gold)/0.7)]">*</span>
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {CATEGORY_ORDER.map((cat) => (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => toggleProviderCategory(cat)}
                                    className={[
                                      'px-2.5 py-1 text-[8px] tracking-[0.1em] uppercase border transition-all duration-100',
                                      providerForm.serviceCategories.includes(cat)
                                        ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))] border-[hsl(var(--gold))]'
                                        : 'bg-transparent text-[hsl(var(--ivory)/0.5)] border-[hsl(var(--gold)/0.25)] hover:border-[hsl(var(--gold)/0.5)]',
                                    ].join(' ')}
                                    style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                                  >
                                    {cat}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <FieldInput label="Geographic coverage" value={providerForm.geographicCoverage} onChange={(v) => setProvider({ geographicCoverage: v })} placeholder="e.g. Continental US, Europe" />
                            <FieldInput label="Licenses & certifications" value={providerForm.licensesCertifications} onChange={(v) => setProvider({ licensesCertifications: v })} placeholder="e.g. FAA Part 145, State insurance license" />
                            <FieldInput label="Years in operation" type="number" value={providerForm.yearsInOperation} onChange={(v) => setProvider({ yearsInOperation: v })} />
                            <FieldTextarea label="Description" value={providerForm.description} onChange={(v) => setProvider({ description: v })} placeholder="Describe your services, capabilities, and why you would be a strong preferred provider" rows={3} />

                            {providerStatus === 'error' && (
                              <p className="text-xs text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{providerError}</p>
                            )}

                            <button
                              type="submit"
                              disabled={providerStatus === 'submitting' || providerForm.serviceCategories.length === 0}
                              className="py-3 border border-[hsl(var(--gold))] text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
                              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                            >
                              {providerStatus === 'submitting' ? 'Submitting…' : 'Submit application'}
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
        </section>

        {/* ── Administrative dashboard (accordion) ─────────────────────────── */}
        <section className="bg-white py-10 border-y border-[hsl(var(--gold)/0.2)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <button
              onClick={() => setShowAdmin((v) => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-3">
                <Lock className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />
                <div>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    Administrative
                  </p>
                  <p className="text-sm font-normal text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-heading)' }}>
                    Provider & referral management dashboard
                  </p>
                </div>
              </div>
              {showAdmin ? <ChevronUp className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" /> : <ChevronDown className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />}
            </button>

            <AnimatePresence>
              {showAdmin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      { title: 'Provider agreements', description: 'Track active, pending, and expired provider agreements. View commission rates, negotiated discounts, and agreement terms.', icon: <FileText className="w-5 h-5 text-[hsl(var(--gold))]" /> },
                      { title: 'Client referrals', description: 'Monitor referrals by service category, provider, and client. Track referral status from introduction through completion.', icon: <Users className="w-5 h-5 text-[hsl(var(--gold))]" /> },
                      { title: 'Commission tracking', description: 'Record and reconcile disclosed commissions. Confirm client disclosure before any referral is made. Track payment status.', icon: <Scale className="w-5 h-5 text-[hsl(var(--gold))]" /> },
                      { title: 'Recurring revenue', description: 'Track recurring revenue from management fee arrangements, fuel programs, and ongoing service relationships.', icon: <Star className="w-5 h-5 text-[hsl(var(--gold))]" /> },
                      { title: 'Client satisfaction', description: 'Monitor satisfaction scores by provider and service category. Flag underperforming providers for review or removal.', icon: <CheckCircle className="w-5 h-5 text-[hsl(var(--gold))]" /> },
                      { title: 'Provider applications', description: 'Review and process incoming provider applications. Verify licensure, certifications, and service standards before approval.', icon: <Building2 className="w-5 h-5 text-[hsl(var(--gold))]" /> },
                    ].map((item) => (
                      <div key={item.title} className="p-5 bg-[hsl(var(--ivory)/0.5)] border border-[hsl(var(--gold)/0.25)]" style={{ borderRadius: '2px' }}>
                        <div className="w-9 h-9 bg-[hsl(var(--navy)/0.05)] flex items-center justify-center mb-3" style={{ borderRadius: '2px' }}>
                          {item.icon}
                        </div>
                        <h3 className="text-sm font-normal text-[hsl(var(--navy))] mb-1.5" style={{ fontFamily: 'var(--font-heading)' }}>{item.title}</h3>
                        <p className="text-xs text-[hsl(var(--navy)/0.55)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{item.description}</p>
                        <div className="mt-3 flex items-center gap-1.5 text-[9px] text-[hsl(var(--navy)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>
                          <Lock className="w-3 h-3" />
                          Restricted to authorized personnel
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-4 bg-[hsl(var(--navy)/0.04)] border border-[hsl(var(--navy)/0.1)]" style={{ borderRadius: '1px' }}>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      The administrative dashboard tracks provider agreements, client referrals, negotiated discounts, disclosed commissions, recurring revenue, and client satisfaction scores. Access is restricted to authorized Altivelor personnel.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* ── Consultation form ─────────────────────────────────────────────── */}
        <section id="consultation" className="bg-[hsl(var(--navy))] py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_520px] gap-12 items-start">
              {/* Left: context */}
              <div>
                <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={FADE_UP}>
                  <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                    Begin your relationship
                  </p>
                  <h2 className="text-3xl font-normal text-[hsl(var(--ivory))] mb-3 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                    {private_office.consultationHeading}
                  </h2>
                  <div className="h-px w-16 bg-[hsl(var(--gold))] mb-5" />
                  <p className="text-sm text-[hsl(var(--ivory)/0.6)] leading-relaxed mb-6 max-w-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                    {private_office.consultationDescription}
                  </p>

                  {/* What to expect */}
                  <div className="flex flex-col gap-4 mb-6">
                    {[
                      { step: '01', title: 'Confidential consultation', body: 'A Private Office advisor reviews your aircraft, operation, and priorities. No obligation, no fee.' },
                      { step: '02', title: 'Service assessment', body: 'We identify which services are relevant to your situation and which providers are best positioned to serve you.' },
                      { step: '03', title: 'Provider introductions', body: 'With your approval, we introduce you to qualified providers. All compensation arrangements are disclosed in writing before any introduction.' },
                      { step: '04', title: 'Ongoing coordination', body: 'Your Private Office advisor coordinates across all service categories, tracks performance, and advocates on your behalf.' },
                    ].map((item) => (
                      <div key={item.step} className="flex items-start gap-4">
                        <span className="text-[hsl(var(--gold)/0.4)] text-xs font-normal flex-shrink-0 w-6 mt-0.5" style={{ fontFamily: 'var(--font-heading)' }}>
                          {item.step}
                        </span>
                        <div>
                          <p className="text-sm font-normal text-[hsl(var(--ivory)/0.85)] mb-0.5" style={{ fontFamily: 'var(--font-heading)' }}>{item.title}</p>
                          <p className="text-xs text-[hsl(var(--ivory)/0.45)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{item.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy)/0.4)]" style={{ borderRadius: '1px' }}>
                    <p className="text-[10px] text-[hsl(var(--ivory)/0.4)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      {private_office.consultationNote}
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Right: form */}
              <div>
                {consultStatus === 'success' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center justify-center py-16 text-center bg-[hsl(var(--navy)/0.5)] border border-[hsl(var(--gold)/0.3)] px-8"
                    style={{ borderRadius: '2px' }}
                  >
                    <CheckCircle className="w-10 h-10 text-[hsl(var(--success))] mb-4" />
                    <h3 className="text-xl font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
                      Consultation request received
                    </h3>
                    <p className="text-sm text-[hsl(var(--ivory)/0.55)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      Altivelor will respond within two business days. This request does not create a client relationship or any obligation.
                    </p>
                  </motion.div>
                ) : (
                  <form
                    onSubmit={handleConsultSubmit}
                    className="bg-[hsl(var(--navy)/0.4)] border border-[hsl(var(--gold)/0.25)] p-6"
                    style={{ borderRadius: '2px' }}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <FieldInput label="First name" value={consultForm.firstName} onChange={(v) => setConsult({ firstName: v })} required />
                      <FieldInput label="Last name" value={consultForm.lastName} onChange={(v) => setConsult({ lastName: v })} required />
                      <FieldInput label="Email" type="email" value={consultForm.email} onChange={(v) => setConsult({ email: v })} required className="md:col-span-2" />
                      <FieldInput label="Phone" type="tel" value={consultForm.phone} onChange={(v) => setConsult({ phone: v })} />
                      <FieldInput label="Company" value={consultForm.company} onChange={(v) => setConsult({ company: v })} />
                      <FieldInput label="Aircraft" value={consultForm.aircraftDescription} onChange={(v) => setConsult({ aircraftDescription: v })} placeholder="e.g. 2021 Gulfstream G600" className="md:col-span-2" />

                      {/* Services of interest */}
                      <div className="md:col-span-2">
                        <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                          Services of interest
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {services.map((svc) => (
                            <button
                              key={svc.id}
                              type="button"
                              onClick={() => {
                                const current = consultForm.servicesRequested;
                                setConsult({
                                  servicesRequested: current.includes(svc.id)
                                    ? current.filter((s) => s !== svc.id)
                                    : [...current, svc.id],
                                });
                              }}
                              className={[
                                'px-2.5 py-1 text-[8px] tracking-[0.08em] border transition-all duration-100',
                                consultForm.servicesRequested.includes(svc.id)
                                  ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))] border-[hsl(var(--gold))]'
                                  : 'bg-transparent text-[hsl(var(--ivory)/0.45)] border-[hsl(var(--gold)/0.2)] hover:border-[hsl(var(--gold)/0.45)]',
                              ].join(' ')}
                              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                            >
                              {svc.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <FieldTextarea
                        label="Current providers (optional)"
                        value={consultForm.currentProviders}
                        onChange={(v) => setConsult({ currentProviders: v })}
                        placeholder="List any existing providers you'd like to retain"
                        rows={2}
                        className="md:col-span-2"
                      />
                      <FieldTextarea
                        label="Notes"
                        value={consultForm.notes}
                        onChange={(v) => setConsult({ notes: v })}
                        placeholder="Describe your situation and priorities"
                        rows={3}
                        className="md:col-span-2"
                      />
                    </div>

                    {consultStatus === 'error' && (
                      <div className="mb-4 p-3 bg-[hsl(var(--destructive)/0.1)] border border-[hsl(var(--destructive)/0.4)]" style={{ borderRadius: '1px' }}>
                        <p className="text-xs text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{consultError}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={consultStatus === 'submitting'}
                      className="w-full py-3.5 border border-[hsl(var(--gold))] text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
                      style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                    >
                      {consultStatus === 'submitting' ? 'Submitting…' : 'Request consultation'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
