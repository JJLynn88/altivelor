import { useState, useEffect, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { isAcademicDemo } from '@/lib/demo-mode';
import { motion, AnimatePresence } from 'motion/react';
import { Minus, AlertTriangle, Shield, CheckCircle, Lock, Eye, FileText, BarChart3, Calculator, BookOpen, Star, ChevronDown, ChevronUp, Info, Database, Building2, Search } from 'lucide-react';
import { market_intelligence } from 'virtual:content';

// ── Types ─────────────────────────────────────────────────────────────────────
interface ReferenceRow {
  id: number;
  manufacturer: string;
  model: string;
  data_year: number;
  data_quarter: number | null;
  asking_price_low: number | null;
  asking_price_high: number | null;
  asking_price_median: number | null;
  asking_price_sample_size: number | null;
  avg_days_on_market: number | null;
  median_days_on_market: number | null;
  total_fleet_size: number | null;
  units_for_sale: number | null;
  pct_fleet_for_sale: number | null;
  annual_deliveries: number | null;
  backlog_units: number | null;
  data_quality: string;
  disclosure_note: string;
}

interface EstimateResult {
  hasEstimate: boolean;
  manufacturer: string;
  model: string;
  yearOfManufacture: number;
  estimate: {
    low: number;
    mid: number;
    high: number;
    currency: string;
    basis: string;
    adjustmentFactors: string[];
  } | null;
  methodology: {
    note: string;
    dataSource: string;
    referenceDisclosure: string;
    certifiedAppraisalNote: string;
  };
}

type PassportField = string | number | boolean | null | undefined;
interface PassportResult {
  passport: Record<string, PassportField>;
  records: Record<string, PassportField>[];
  dataClassification: Record<string, string>;
  disclaimer: string;
}

type TabId = 'overview' | 'estimator' | 'passport' | 'subscriptions';

const FADE_UP = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};

// ── Formatting helpers ────────────────────────────────────────────────────────
function fmtM(n: number | null): string {
  if (n === null) return '—';
  return `$${(n / 1_000_000).toFixed(1)}M`;
}
function fmtN(n: number | null): string {
  if (n === null) return '—';
  return n.toLocaleString();
}
function fmtPct(n: number | null): string {
  if (n === null) return '—';
  return `${n.toFixed(1)}%`;
}

// ── Data badge ────────────────────────────────────────────────────────────────
function DataBadge({ quality }: { quality: string }) {
  const map: Record<string, { label: string; color: string }> = {
    indicative: { label: 'Indicative', color: 'text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.4)] bg-[hsl(var(--warning)/0.06)]' },
    estimated:  { label: 'Estimated',  color: 'text-[hsl(var(--info))] border-[hsl(var(--info)/0.4)] bg-[hsl(var(--info)/0.06)]' },
    reported:   { label: 'Reported',   color: 'text-[hsl(var(--success))] border-[hsl(var(--success)/0.4)] bg-[hsl(var(--success)/0.06)]' },
  };
  const { label, color } = map[quality] ?? map.indicative;
  return (
    <span className={`inline-flex items-center gap-1 text-[8px] tracking-[0.1em] uppercase border px-1.5 py-0.5 ${color}`} style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
      {label}
    </span>
  );
}

// ── Source classification badge ───────────────────────────────────────────────
function SourceBadge({ source }: { source: string }) {
  const map: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
    public:                 { label: 'Public',    icon: <Eye className="w-2.5 h-2.5" />,     color: 'text-[hsl(var(--info))] border-[hsl(var(--info)/0.4)] bg-[hsl(var(--info)/0.06)]' },
    seller_supplied:        { label: 'Seller',    icon: <FileText className="w-2.5 h-2.5" />, color: 'text-[hsl(var(--warning))] border-[hsl(var(--warning)/0.4)] bg-[hsl(var(--warning)/0.06)]' },
    independently_verified: { label: 'Verified',  icon: <CheckCircle className="w-2.5 h-2.5" />, color: 'text-[hsl(var(--success))] border-[hsl(var(--success)/0.4)] bg-[hsl(var(--success)/0.06)]' },
  };
  const { label, icon, color } = map[source] ?? map.seller_supplied;
  return (
    <span className={`inline-flex items-center gap-1 text-[8px] tracking-[0.1em] uppercase border px-1.5 py-0.5 ${color}`} style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
      {icon}{label}
    </span>
  );
}

// ── Stat cell ─────────────────────────────────────────────────────────────────
function StatCell({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[8px] tracking-[0.12em] uppercase text-[hsl(var(--ivory)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>{label}</span>
      <span className="text-base font-normal text-[hsl(var(--ivory)/0.9)]" style={{ fontFamily: 'var(--font-heading)' }}>{value}</span>
      {sub && <span className="text-[9px] text-[hsl(var(--ivory)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>{sub}</span>}
    </div>
  );
}

// ── Field components ──────────────────────────────────────────────────────────
function DarkInput({ label, value, onChange, type = 'text', placeholder = '', required = false, className = '' }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean; className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.45)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}{required && <span className="text-[hsl(var(--gold)/0.7)] ml-0.5">*</span>}
      </label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required}
        className="w-full bg-[hsl(var(--navy)/0.5)] border border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.9)] text-sm px-3 py-2.5 focus:outline-none focus:border-[hsl(var(--gold)/0.5)] placeholder:text-[hsl(var(--ivory)/0.2)]"
        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }} />
    </div>
  );
}

function DarkSelect({ label, value, onChange, options, required = false, className = '' }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; required?: boolean; className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.45)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}{required && <span className="text-[hsl(var(--gold)/0.7)] ml-0.5">*</span>}
      </label>
      <select value={value} onChange={(e) => onChange(e.target.value)} required={required}
        className="w-full bg-[hsl(var(--navy)/0.5)] border border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.9)] text-sm px-3 py-2.5 focus:outline-none focus:border-[hsl(var(--gold)/0.5)]"
        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
        <option value="">Select…</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function DarkTextarea({ label, value, onChange, placeholder = '', rows = 3, className = '' }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; rows?: number; className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.45)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}
      </label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={rows}
        className="w-full bg-[hsl(var(--navy)/0.5)] border border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.9)] text-sm px-3 py-2.5 focus:outline-none focus:border-[hsl(var(--gold)/0.5)] placeholder:text-[hsl(var(--ivory)/0.2)] resize-none"
        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }} />
    </div>
  );
}

// ── Market Overview tab ───────────────────────────────────────────────────────
function MarketOverviewTab() {
  const [data, setData] = useState<ReferenceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [filterMfr, setFilterMfr] = useState('');

  useEffect(() => {
    setLoading(true);
    fetch('/api/market-intelligence/reference-data')
      .then((r) => r.json())
      .then((d: { data: ReferenceRow[]; disclaimer: string }) => { setData(d.data); setLoading(false); })
      .catch(() => { setError('Failed to load market data.'); setLoading(false); });
  }, []);

  const manufacturers = [...new Set(data.map((r) => r.manufacturer))].sort();
  const filtered = filterMfr ? data.filter((r) => r.manufacturer === filterMfr) : data;

  return (
    <div>
      {/* Data integrity notice */}
      <div className="mb-6 flex items-start gap-3 p-4 border border-[hsl(var(--warning)/0.3)] bg-[hsl(var(--warning)/0.05)]" style={{ borderRadius: '2px' }}>
        <AlertTriangle className="w-4 h-4 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-[10px] font-medium text-[hsl(var(--warning))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
            Asking prices — not transaction prices
          </p>
          <p className="text-[10px] text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
            {market_intelligence.marketOverviewIntro}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2 mb-5">
        <button onClick={() => setFilterMfr('')}
          className={`px-3 py-1.5 text-[9px] tracking-[0.1em] uppercase border transition-all duration-100 ${!filterMfr ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))] border-[hsl(var(--gold))]' : 'text-[hsl(var(--ivory)/0.5)] border-[hsl(var(--gold)/0.2)] hover:border-[hsl(var(--gold)/0.5)]'}`}
          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>All</button>
        {manufacturers.map((m) => (
          <button key={m} onClick={() => setFilterMfr(m)}
            className={`px-3 py-1.5 text-[9px] tracking-[0.1em] uppercase border transition-all duration-100 ${filterMfr === m ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))] border-[hsl(var(--gold))]' : 'text-[hsl(var(--ivory)/0.5)] border-[hsl(var(--gold)/0.2)] hover:border-[hsl(var(--gold)/0.5)]'}`}
            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>{m}</button>
        ))}
      </div>

      {loading && <p className="text-sm text-[hsl(var(--ivory)/0.4)] py-8 text-center" style={{ fontFamily: 'var(--font-sans)' }}>Loading market data…</p>}
      {error && <p className="text-sm text-[hsl(var(--destructive))] py-4" style={{ fontFamily: 'var(--font-sans)' }}>{error}</p>}

      {!loading && !error && (
        <div className="flex flex-col gap-2">
          {filtered.map((row) => (
            <div key={row.id} className="border border-[hsl(var(--gold)/0.15)] bg-[hsl(var(--navy)/0.3)]" style={{ borderRadius: '2px' }}>
              {/* Row header */}
              <button
                onClick={() => setExpandedRow(expandedRow === row.id ? null : row.id)}
                className="w-full flex items-center gap-4 p-4 text-left hover:bg-[hsl(var(--gold)/0.04)] transition-colors"
              >
                {/* Aircraft identity */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-normal text-[hsl(var(--ivory)/0.9)]" style={{ fontFamily: 'var(--font-heading)' }}>
                      {row.manufacturer} {row.model}
                    </p>
                    <DataBadge quality={row.data_quality} />
                  </div>
                  <p className="text-[9px] text-[hsl(var(--ivory)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    Q{row.data_quarter ?? '?'} {row.data_year}
                    {row.asking_price_sample_size !== null && ` · ${row.asking_price_sample_size} listings observed`}
                  </p>
                </div>

                {/* Key stats */}
                <div className="hidden md:grid grid-cols-4 gap-6 flex-shrink-0">
                  <StatCell label="Asking low" value={fmtM(row.asking_price_low)} sub="not txn price" />
                  <StatCell label="Asking median" value={fmtM(row.asking_price_median)} sub="not txn price" />
                  <StatCell label="Asking high" value={fmtM(row.asking_price_high)} sub="not txn price" />
                  <StatCell label="Avg DOM" value={row.avg_days_on_market !== null ? `${row.avg_days_on_market}d` : '—'} />
                </div>

                {expandedRow === row.id
                  ? <ChevronUp className="w-4 h-4 text-[hsl(var(--ivory)/0.3)] flex-shrink-0" />
                  : <ChevronDown className="w-4 h-4 text-[hsl(var(--ivory)/0.3)] flex-shrink-0" />}
              </button>

              {/* Expanded detail */}
              <AnimatePresence>
                {expandedRow === row.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden border-t border-[hsl(var(--gold)/0.1)]"
                  >
                    <div className="p-4">
                      {/* Mobile stats */}
                      <div className="grid grid-cols-2 md:hidden gap-4 mb-4">
                        <StatCell label="Asking low" value={fmtM(row.asking_price_low)} sub="not txn price" />
                        <StatCell label="Asking median" value={fmtM(row.asking_price_median)} sub="not txn price" />
                        <StatCell label="Asking high" value={fmtM(row.asking_price_high)} sub="not txn price" />
                        <StatCell label="Avg DOM" value={row.avg_days_on_market !== null ? `${row.avg_days_on_market}d` : '—'} />
                      </div>

                      {/* Full stats grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <StatCell label="Median DOM" value={row.median_days_on_market !== null ? `${row.median_days_on_market}d` : '—'} />
                        <StatCell label="Fleet size" value={fmtN(row.total_fleet_size)} sub="approx." />
                        <StatCell label="Units for sale" value={fmtN(row.units_for_sale)} />
                        <StatCell label="% fleet for sale" value={fmtPct(row.pct_fleet_for_sale)} />
                        <StatCell label="Annual deliveries" value={fmtN(row.annual_deliveries)} sub="mfr reported" />
                        <StatCell label="Backlog" value={fmtN(row.backlog_units)} sub="mfr reported" />
                      </div>

                      {/* Disclosure */}
                      <div className="p-3 bg-[hsl(var(--navy)/0.4)] border border-[hsl(var(--gold)/0.1)]" style={{ borderRadius: '1px' }}>
                        <p className="text-[9px] text-[hsl(var(--ivory)/0.35)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                          <span className="text-[hsl(var(--gold)/0.6)]">Data source:</span> {row.disclosure_note}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      )}

      {/* Covered types */}
      <div className="mt-8 p-5 border border-[hsl(var(--gold)/0.15)] bg-[hsl(var(--navy)/0.2)]" style={{ borderRadius: '2px' }}>
        <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
          Aircraft types covered
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {market_intelligence.coveredAircraftTypes.map((mfr) => (
            <div key={mfr.manufacturer}>
              <p className="text-[10px] font-medium text-[hsl(var(--ivory)/0.7)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{mfr.manufacturer}</p>
              <p className="text-[9px] text-[hsl(var(--ivory)/0.35)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{mfr.models.join(' · ')}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Value Estimator tab ───────────────────────────────────────────────────────
function ValueEstimatorTab() {
  const [form, setFormState] = useState({
    manufacturer: '', model: '', yearOfManufacture: '',
    airframeHours: '', landings: '', engine1Hours: '', engine2Hours: '',
    engineProgramEnrolled: false, airframeProgramEnrolled: false,
    lastInspectionStatus: '', interiorCondition: '', damageHistory: false,
    damageDescription: '', marketConditions: 'neutral',
    requesterEmail: '', requesterCompany: '', requesterType: '',
  });
  const setForm = (p: Partial<typeof form>) => setFormState((f) => ({ ...f, ...p }));

  const [result, setResult] = useState<EstimateResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setResult(null);
    try {
      const res = await fetch('/api/market-intelligence/value-estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          manufacturer: form.manufacturer,
          model: form.model,
          yearOfManufacture: Number(form.yearOfManufacture),
          airframeHours: form.airframeHours ? Number(form.airframeHours) : undefined,
          landings: form.landings ? Number(form.landings) : undefined,
          engine1Hours: form.engine1Hours ? Number(form.engine1Hours) : undefined,
          engine2Hours: form.engine2Hours ? Number(form.engine2Hours) : undefined,
          engineProgramEnrolled: form.engineProgramEnrolled,
          airframeProgramEnrolled: form.airframeProgramEnrolled,
          lastInspectionStatus: form.lastInspectionStatus || undefined,
          interiorCondition: form.interiorCondition || undefined,
          damageHistory: form.damageHistory,
          damageDescription: form.damageDescription || undefined,
          marketConditions: form.marketConditions,
          requesterEmail: form.requesterEmail || undefined,
          requesterCompany: form.requesterCompany || undefined,
          requesterType: form.requesterType || undefined,
        }),
      });
      const data = await res.json() as EstimateResult & { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Estimate failed');
      setResult(data);
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const mfrOptions = market_intelligence.coveredAircraftTypes.map((m) => ({ value: m.manufacturer, label: m.manufacturer }));
  const modelOptions = form.manufacturer
    ? (market_intelligence.coveredAircraftTypes.find((m) => m.manufacturer === form.manufacturer)?.models ?? []).map((m) => ({ value: m, label: m }))
    : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8">
      {/* Form */}
      <div>
        <div className="mb-5 flex items-start gap-3 p-4 border border-[hsl(var(--info)/0.3)] bg-[hsl(var(--info)/0.05)]" style={{ borderRadius: '2px' }}>
          <Info className="w-4 h-4 text-[hsl(var(--info))] flex-shrink-0 mt-0.5" />
          <p className="text-[10px] text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
            {market_intelligence.valueEstimatorIntro}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>Aircraft identity</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <DarkSelect label="Manufacturer" value={form.manufacturer} onChange={(v) => setForm({ manufacturer: v, model: '' })} options={mfrOptions} required />
            <DarkSelect label="Model" value={form.model} onChange={(v) => setForm({ model: v })} options={modelOptions} required />
            <DarkInput label="Year of manufacture" type="number" value={form.yearOfManufacture} onChange={(v) => setForm({ yearOfManufacture: v })} placeholder="e.g. 2019" required />
          </div>

          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mt-2" style={{ fontFamily: 'var(--font-sans)' }}>Airframe & engine hours</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <DarkInput label="Airframe hours" type="number" value={form.airframeHours} onChange={(v) => setForm({ airframeHours: v })} placeholder="e.g. 3200" />
            <DarkInput label="Landings" type="number" value={form.landings} onChange={(v) => setForm({ landings: v })} placeholder="e.g. 1800" />
            <DarkInput label="Engine 1 hours" type="number" value={form.engine1Hours} onChange={(v) => setForm({ engine1Hours: v })} placeholder="e.g. 3200" />
            <DarkInput label="Engine 2 hours" type="number" value={form.engine2Hours} onChange={(v) => setForm({ engine2Hours: v })} placeholder="e.g. 3200" />
          </div>

          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mt-2" style={{ fontFamily: 'var(--font-sans)' }}>Maintenance & condition</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.engineProgramEnrolled} onChange={(e) => setForm({ engineProgramEnrolled: e.target.checked })}
                  className="w-3.5 h-3.5 accent-[hsl(var(--gold))]" />
                <span className="text-xs text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Engine maintenance program enrolled</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.airframeProgramEnrolled} onChange={(e) => setForm({ airframeProgramEnrolled: e.target.checked })}
                  className="w-3.5 h-3.5 accent-[hsl(var(--gold))]" />
                <span className="text-xs text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Airframe maintenance program enrolled</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.damageHistory} onChange={(e) => setForm({ damageHistory: e.target.checked })}
                  className="w-3.5 h-3.5 accent-[hsl(var(--gold))]" />
                <span className="text-xs text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Damage history</span>
              </label>
            </div>
            <div className="flex flex-col gap-3">
              <DarkSelect label="Last inspection status" value={form.lastInspectionStatus} onChange={(v) => setForm({ lastInspectionStatus: v })}
                options={[{ value: 'current', label: 'Current' }, { value: 'overdue', label: 'Overdue' }, { value: 'unknown', label: 'Unknown' }]} />
              <DarkSelect label="Interior condition" value={form.interiorCondition} onChange={(v) => setForm({ interiorCondition: v })}
                options={[{ value: 'excellent', label: 'Excellent' }, { value: 'good', label: 'Good' }, { value: 'fair', label: 'Fair' }, { value: 'poor', label: 'Poor' }]} />
            </div>
          </div>

          {form.damageHistory && (
            <DarkTextarea label="Damage description" value={form.damageDescription} onChange={(v) => setForm({ damageDescription: v })} placeholder="Describe the damage history" rows={2} />
          )}

          <DarkSelect label="Market conditions" value={form.marketConditions} onChange={(v) => setForm({ marketConditions: v })}
            options={[{ value: 'strong', label: 'Strong (seller\'s market)' }, { value: 'neutral', label: 'Neutral' }, { value: 'soft', label: 'Soft (buyer\'s market)' }]} />

          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mt-2" style={{ fontFamily: 'var(--font-sans)' }}>Requester information (optional)</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <DarkInput label="Email" type="email" value={form.requesterEmail} onChange={(v) => setForm({ requesterEmail: v })} />
            <DarkInput label="Company" value={form.requesterCompany} onChange={(v) => setForm({ requesterCompany: v })} />
            <DarkSelect label="Requester type" value={form.requesterType} onChange={(v) => setForm({ requesterType: v })}
              options={[
                { value: 'owner', label: 'Aircraft owner' },
                { value: 'buyer', label: 'Prospective buyer' },
                { value: 'insurer', label: 'Insurer' },
                { value: 'lender', label: 'Lender' },
                { value: 'advisor', label: 'Advisor/broker' },
                { value: 'other', label: 'Other' },
              ]} />
          </div>

          {status === 'error' && (
            <p className="text-xs text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{errorMsg}</p>
          )}

          <button type="submit" disabled={status === 'submitting'}
            className="py-3 border border-[hsl(var(--gold))] text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
            {status === 'submitting' ? 'Calculating…' : 'Generate estimate'}
          </button>
        </form>
      </div>

      {/* Result panel */}
      <div>
        {!result && (
          <div className="flex flex-col items-center justify-center h-64 border border-[hsl(var(--gold)/0.15)] bg-[hsl(var(--navy)/0.2)] text-center p-6" style={{ borderRadius: '2px' }}>
            <Calculator className="w-8 h-8 text-[hsl(var(--gold)/0.3)] mb-3" />
            <p className="text-sm text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-heading)' }}>Complete the form to generate an indicative value estimate</p>
          </div>
        )}

        {result && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="border border-[hsl(var(--gold)/0.25)] bg-[hsl(var(--navy)/0.3)]" style={{ borderRadius: '2px' }}>
            <div className="p-5 border-b border-[hsl(var(--gold)/0.1)]">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Indicative value estimate</p>
              <p className="text-lg font-normal text-[hsl(var(--ivory)/0.9)]" style={{ fontFamily: 'var(--font-heading)' }}>
                {result.manufacturer} {result.model} · {result.yearOfManufacture}
              </p>
            </div>

            {result.hasEstimate && result.estimate ? (
              <div className="p-5">
                {/* Range bar */}
                <div className="mb-5">
                  <div className="flex justify-between mb-2">
                    <div className="text-center">
                      <p className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.35)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Low</p>
                      <p className="text-base font-normal text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-heading)' }}>{fmtM(result.estimate.low)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--gold)/0.7)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Mid</p>
                      <p className="text-xl font-normal text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-heading)' }}>{fmtM(result.estimate.mid)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.35)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>High</p>
                      <p className="text-base font-normal text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-heading)' }}>{fmtM(result.estimate.high)}</p>
                    </div>
                  </div>
                  <div className="h-1.5 bg-[hsl(var(--navy)/0.5)] relative" style={{ borderRadius: '1px' }}>
                    <div className="absolute inset-y-0 left-[15%] right-[15%] bg-[hsl(var(--gold)/0.4)]" style={{ borderRadius: '1px' }} />
                    <div className="absolute inset-y-0 left-[45%] right-[45%] bg-[hsl(var(--gold))]" style={{ borderRadius: '1px' }} />
                  </div>
                  <p className="text-[8px] text-[hsl(var(--ivory)/0.3)] mt-1.5 text-center" style={{ fontFamily: 'var(--font-sans)' }}>
                    Indicative range — not a certified appraisal
                  </p>
                </div>

                {/* Adjustment factors */}
                <div className="mb-4">
                  <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>Adjustment factors applied</p>
                  <div className="flex flex-col gap-1">
                    {result.estimate.adjustmentFactors.map((f, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className="text-[hsl(var(--gold)/0.5)] text-[9px] mt-0.5">·</span>
                        <p className="text-[9px] text-[hsl(var(--ivory)/0.5)] leading-snug" style={{ fontFamily: 'var(--font-sans)' }}>{f}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Basis */}
                <div className="p-3 bg-[hsl(var(--navy)/0.4)] border border-[hsl(var(--gold)/0.1)] mb-3" style={{ borderRadius: '1px' }}>
                  <p className="text-[9px] text-[hsl(var(--ivory)/0.4)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{result.estimate.basis}</p>
                </div>
              </div>
            ) : (
              <div className="p-5">
                <p className="text-sm text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{result.methodology.note}</p>
              </div>
            )}

            {/* Methodology disclosure */}
            <div className="p-4 border-t border-[hsl(var(--gold)/0.1)] bg-[hsl(var(--navy)/0.2)]">
              <p className="text-[9px] tracking-[0.12em] uppercase text-[hsl(var(--warning)/0.7)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>Methodology & limitations</p>
              <p className="text-[9px] text-[hsl(var(--ivory)/0.35)] leading-relaxed mb-2" style={{ fontFamily: 'var(--font-sans)' }}>{result.methodology.note}</p>
              <p className="text-[9px] text-[hsl(var(--gold)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{result.methodology.certifiedAppraisalNote}</p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

// ── Digital Passport tab ──────────────────────────────────────────────────────
function PassportTab() {
  const [searchMsn, setSearchMsn] = useState('');
  const [passport, setPassport] = useState<PassportResult | null>(null);
  const [searchStatus, setSearchStatus] = useState<'idle' | 'loading' | 'found' | 'notfound' | 'error'>('idle');
  const [createMode, setCreateMode] = useState(false);
  const [createForm, setCreateFormState] = useState({
    msn: '', registration: '', manufacturer: '', model: '', variant: '',
    yearOfManufacture: '', deliveryDate: '',
    sellerAirframeHours: '', sellerLandings: '',
    sellerEngine1Hours: '', sellerEngine2Hours: '',
    sellerInteriorCondition: '', sellerDamageHistory: '',
    sellerAskingPrice: '', engineProgramEnrolled: false, engineProgramName: '',
    airframeProgramEnrolled: false, airframeProgramName: '',
    lastAnnualInspectionDate: '', nextInspectionDueDate: '',
    isPublic: false, isForSale: false,
  });
  const setCreate = (p: Partial<typeof createForm>) => setCreateFormState((f) => ({ ...f, ...p }));
  const [createStatus, setCreateStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [createError, setCreateError] = useState('');
  const [expandedRecord, setExpandedRecord] = useState<number | null>(null);

  const handleSearch = useCallback(async () => {
    if (!searchMsn.trim()) return;
    setSearchStatus('loading');
    setPassport(null);
    try {
      const res = await fetch(`/api/market-intelligence/passport?msn=${encodeURIComponent(searchMsn.trim())}`);
      if (res.status === 404) { setSearchStatus('notfound'); return; }
      const data = await res.json() as PassportResult & { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Lookup failed');
      setPassport(data);
      setSearchStatus('found');
    } catch {
      setSearchStatus('error');
    }
  }, [searchMsn]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateStatus('submitting');
    try {
      const res = await fetch('/api/market-intelligence/passport', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...createForm,
          yearOfManufacture: createForm.yearOfManufacture ? Number(createForm.yearOfManufacture) : undefined,
          sellerAirframeHours: createForm.sellerAirframeHours ? Number(createForm.sellerAirframeHours) : undefined,
          sellerLandings: createForm.sellerLandings ? Number(createForm.sellerLandings) : undefined,
          sellerEngine1Hours: createForm.sellerEngine1Hours ? Number(createForm.sellerEngine1Hours) : undefined,
          sellerEngine2Hours: createForm.sellerEngine2Hours ? Number(createForm.sellerEngine2Hours) : undefined,
          sellerAskingPrice: createForm.sellerAskingPrice ? Number(createForm.sellerAskingPrice) : undefined,
        }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Creation failed');
      setCreateStatus('success');
    } catch (err) {
      setCreateStatus('error');
      setCreateError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const p = passport?.passport;
  const records = passport?.records ?? [];

  const RECORD_TYPE_LABELS: Record<string, string> = {
    maintenance: 'Maintenance', inspection: 'Inspection', engine: 'Engine',
    ownership: 'Ownership', photo: 'Photo', refurbishment: 'Refurbishment', title: 'Title',
  };

  return (
    <div>
      <div className="mb-5 flex items-start gap-3 p-4 border border-[hsl(var(--info)/0.3)] bg-[hsl(var(--info)/0.05)]" style={{ borderRadius: '2px' }}>
        <Database className="w-4 h-4 text-[hsl(var(--info))] flex-shrink-0 mt-0.5" />
        <p className="text-[10px] text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
          {market_intelligence.passportIntro}
        </p>
      </div>

      {/* Data classification legend */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-6">
        {market_intelligence.passportDataClassification.map((cls) => {
          const colorMap: Record<string, string> = {
            blue:  'border-[hsl(var(--info)/0.4)] bg-[hsl(var(--info)/0.06)]',
            amber: 'border-[hsl(var(--warning)/0.4)] bg-[hsl(var(--warning)/0.06)]',
            green: 'border-[hsl(var(--success)/0.4)] bg-[hsl(var(--success)/0.06)]',
            red:   'border-[hsl(var(--destructive)/0.4)] bg-[hsl(var(--destructive)/0.06)]',
          };
          const textMap: Record<string, string> = {
            blue: 'text-[hsl(var(--info))]', amber: 'text-[hsl(var(--warning))]',
            green: 'text-[hsl(var(--success))]', red: 'text-[hsl(var(--destructive))]',
          };
          return (
            <div key={cls.id} className={`p-3 border ${colorMap[cls.color] ?? ''}`} style={{ borderRadius: '2px' }}>
              <p className={`text-[9px] tracking-[0.1em] uppercase font-medium mb-1 ${textMap[cls.color] ?? ''}`} style={{ fontFamily: 'var(--font-sans)' }}>{cls.label}</p>
              <p className="text-[9px] text-[hsl(var(--ivory)/0.4)] leading-snug" style={{ fontFamily: 'var(--font-sans)' }}>{cls.description}</p>
            </div>
          );
        })}
      </div>

      {/* Search */}
      <div className="flex gap-2 mb-6">
        <div className="flex-1">
          <DarkInput label="Search by MSN" value={searchMsn} onChange={setSearchMsn} placeholder="e.g. 73041" />
        </div>
        <div className="flex items-end">
          <button onClick={handleSearch} disabled={searchStatus === 'loading'}
            className="flex items-center gap-2 px-5 py-2.5 border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] text-[10px] tracking-[0.15em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-150 disabled:opacity-50"
            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
            <Search className="w-3.5 h-3.5" />
            {searchStatus === 'loading' ? 'Searching…' : 'Search'}
          </button>
        </div>
      </div>

      {searchStatus === 'notfound' && (
        <div className="p-5 border border-[hsl(var(--gold)/0.15)] bg-[hsl(var(--navy)/0.2)] text-center mb-6" style={{ borderRadius: '2px' }}>
          <p className="text-sm text-[hsl(var(--ivory)/0.5)] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>No passport found for MSN "{searchMsn}"</p>
          <button onClick={() => setCreateMode(true)}
            className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--gold))] hover:text-[hsl(var(--gold)/0.7)] transition-colors"
            style={{ fontFamily: 'var(--font-sans)' }}>
            Create a new passport for this aircraft →
          </button>
        </div>
      )}

      {/* Passport result */}
      {searchStatus === 'found' && p && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 border border-[hsl(var(--gold)/0.25)] bg-[hsl(var(--navy)/0.3)]" style={{ borderRadius: '2px' }}>
          {/* Header */}
          <div className="p-5 border-b border-[hsl(var(--gold)/0.1)]">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Digital Aircraft Passport</p>
                <h3 className="text-xl font-normal text-[hsl(var(--ivory)/0.9)]" style={{ fontFamily: 'var(--font-heading)' }}>
                  {String(p.manufacturer)} {String(p.model)} {p.variant ? `(${String(p.variant)})` : ''}
                </h3>
                <p className="text-sm text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  MSN {String(p.msn)}{p.registration ? ` · ${String(p.registration)}` : ''}
                </p>
              </div>
              <div className="flex flex-col gap-1 items-end">
                {p.is_for_sale ? (
                  <span className="text-[8px] tracking-[0.1em] uppercase border border-[hsl(var(--success)/0.4)] text-[hsl(var(--success))] bg-[hsl(var(--success)/0.06)] px-2 py-0.5" style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>For sale</span>
                ) : null}
                {p.is_public ? (
                  <span className="text-[8px] tracking-[0.1em] uppercase border border-[hsl(var(--info)/0.4)] text-[hsl(var(--info))] bg-[hsl(var(--info)/0.06)] px-2 py-0.5" style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>Public passport</span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Specs grid */}
          <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-4 border-b border-[hsl(var(--gold)/0.1)]">
            <StatCell label="Year" value={p.year_of_manufacture ? String(p.year_of_manufacture) : '—'} />
            <StatCell label="Delivery date" value={p.delivery_date ? String(p.delivery_date).slice(0, 10) : '—'} />
            <StatCell label="Engines" value={p.engines ? String(p.engines) : '—'} />
            <StatCell label="Max pax" value={p.max_pax ? String(p.max_pax) : '—'} />
            <StatCell label="Range (nm)" value={p.range_nm ? fmtN(Number(p.range_nm)) : '—'} sub="published" />
            <StatCell label="MTOW (lbs)" value={p.mtow_lbs ? fmtN(Number(p.mtow_lbs)) : '—'} sub="published" />
          </div>

          {/* Seller-supplied data */}
          <div className="p-5 border-b border-[hsl(var(--gold)/0.1)]">
            <div className="flex items-center gap-2 mb-3">
              <SourceBadge source="seller_supplied" />
              <p className="text-[9px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>Seller-supplied — not independently verified</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCell label="Airframe hours" value={p.seller_airframe_hours ? String(p.seller_airframe_hours) : '—'} />
              <StatCell label="Landings" value={p.seller_landings ? fmtN(Number(p.seller_landings)) : '—'} />
              <StatCell label="Engine 1 hours" value={p.seller_engine1_hours ? String(p.seller_engine1_hours) : '—'} />
              <StatCell label="Engine 2 hours" value={p.seller_engine2_hours ? String(p.seller_engine2_hours) : '—'} />
              <StatCell label="Interior" value={p.seller_interior_condition ? String(p.seller_interior_condition) : '—'} />
              <StatCell label="Engine program" value={p.engine_program_enrolled ? (p.engine_program_name ? String(p.engine_program_name) : 'Enrolled') : 'Not enrolled'} />
              <StatCell label="Airframe program" value={p.airframe_program_enrolled ? (p.airframe_program_name ? String(p.airframe_program_name) : 'Enrolled') : 'Not enrolled'} />
              <StatCell label="Asking price" value={p.seller_asking_price ? `${fmtM(Number(p.seller_asking_price))} ${String(p.seller_asking_price_currency ?? 'USD')}` : '—'} sub="seller-supplied" />
            </div>
          </div>

          {/* Verified data (if any) */}
          {p.verified_airframe_hours && (
            <div className="p-5 border-b border-[hsl(var(--gold)/0.1)]">
              <div className="flex items-center gap-2 mb-3">
                <SourceBadge source="independently_verified" />
                <p className="text-[9px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Verified by {p.verified_by ? String(p.verified_by) : 'independent party'}
                  {p.verified_at ? ` on ${String(p.verified_at).slice(0, 10)}` : ''}
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCell label="Verified airframe hours" value={String(p.verified_airframe_hours)} />
                <StatCell label="Verified landings" value={p.verified_landings ? fmtN(Number(p.verified_landings)) : '—'} />
                <StatCell label="Verified interior" value={p.verified_interior_condition ? String(p.verified_interior_condition) : '—'} />
              </div>
            </div>
          )}

          {/* Records */}
          {records.length > 0 && (
            <div className="p-5">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                Passport records ({records.length})
              </p>
              <div className="flex flex-col gap-1.5">
                {records.map((rec, i) => (
                  <div key={i} className="border border-[hsl(var(--gold)/0.1)] bg-[hsl(var(--navy)/0.2)]" style={{ borderRadius: '1px' }}>
                    <button
                      onClick={() => setExpandedRecord(expandedRecord === i ? null : i)}
                      className="w-full flex items-center gap-3 p-3 text-left hover:bg-[hsl(var(--gold)/0.03)] transition-colors"
                    >
                      <span className="text-[8px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.35)] w-20 flex-shrink-0" style={{ fontFamily: 'var(--font-sans)' }}>
                        {RECORD_TYPE_LABELS[String(rec.record_type)] ?? String(rec.record_type)}
                      </span>
                      <span className="text-xs text-[hsl(var(--ivory)/0.7)] flex-1" style={{ fontFamily: 'var(--font-sans)' }}>{String(rec.title)}</span>
                      <SourceBadge source={String(rec.data_source)} />
                      <span className="text-[9px] text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {rec.record_date ? String(rec.record_date).slice(0, 10) : '—'}
                      </span>
                      {expandedRecord === i ? <ChevronUp className="w-3 h-3 text-[hsl(var(--ivory)/0.3)]" /> : <ChevronDown className="w-3 h-3 text-[hsl(var(--ivory)/0.3)]" />}
                    </button>
                    <AnimatePresence>
                      {expandedRecord === i && rec.description && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <div className="px-3 pb-3 border-t border-[hsl(var(--gold)/0.08)]">
                            <p className="text-[10px] text-[hsl(var(--ivory)/0.45)] leading-relaxed pt-2" style={{ fontFamily: 'var(--font-sans)' }}>{String(rec.description)}</p>
                            {rec.facility && <p className="text-[9px] text-[hsl(var(--ivory)/0.3)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>Facility: {String(rec.facility)}</p>}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Disclaimer */}
          <div className="p-4 border-t border-[hsl(var(--gold)/0.1)] bg-[hsl(var(--navy)/0.2)]">
            <p className="text-[9px] text-[hsl(var(--ivory)/0.3)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{passport?.disclaimer}</p>
          </div>
        </motion.div>
      )}

      {/* Create passport form */}
      <div>
        <button onClick={() => setCreateMode((v) => !v)}
          className="flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.7)] hover:text-[hsl(var(--gold))] transition-colors mb-4"
          style={{ fontFamily: 'var(--font-sans)' }}>
          {createMode ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {createMode ? 'Hide' : 'Create a new Digital Aircraft Passport'}
        </button>

        <AnimatePresence>
          {createMode && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              {createStatus === 'success' ? (
                <div className="flex flex-col items-center py-10 text-center border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy)/0.3)]" style={{ borderRadius: '2px' }}>
                  <CheckCircle className="w-10 h-10 text-[hsl(var(--success))] mb-3" />
                  <p className="text-base font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Passport created</p>
                  <p className="text-xs text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>Search by MSN to view the passport and add records.</p>
                </div>
              ) : (
                <form onSubmit={handleCreateSubmit} className="border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy)/0.3)] p-5" style={{ borderRadius: '2px' }}>
                  <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>Aircraft identity</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                    <DarkInput label="MSN" value={createForm.msn} onChange={(v) => setCreate({ msn: v })} required />
                    <DarkInput label="Registration" value={createForm.registration} onChange={(v) => setCreate({ registration: v })} placeholder="e.g. N123AB" />
                    <DarkInput label="Manufacturer" value={createForm.manufacturer} onChange={(v) => setCreate({ manufacturer: v })} required />
                    <DarkInput label="Model" value={createForm.model} onChange={(v) => setCreate({ model: v })} required />
                    <DarkInput label="Variant" value={createForm.variant} onChange={(v) => setCreate({ variant: v })} />
                    <DarkInput label="Year of manufacture" type="number" value={createForm.yearOfManufacture} onChange={(v) => setCreate({ yearOfManufacture: v })} />
                  </div>

                  <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>Seller-supplied data (unverified)</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <DarkInput label="Airframe hours" type="number" value={createForm.sellerAirframeHours} onChange={(v) => setCreate({ sellerAirframeHours: v })} />
                    <DarkInput label="Landings" type="number" value={createForm.sellerLandings} onChange={(v) => setCreate({ sellerLandings: v })} />
                    <DarkInput label="Engine 1 hours" type="number" value={createForm.sellerEngine1Hours} onChange={(v) => setCreate({ sellerEngine1Hours: v })} />
                    <DarkInput label="Engine 2 hours" type="number" value={createForm.sellerEngine2Hours} onChange={(v) => setCreate({ sellerEngine2Hours: v })} />
                    <DarkSelect label="Interior condition" value={createForm.sellerInteriorCondition} onChange={(v) => setCreate({ sellerInteriorCondition: v })}
                      options={[{ value: 'excellent', label: 'Excellent' }, { value: 'good', label: 'Good' }, { value: 'fair', label: 'Fair' }, { value: 'poor', label: 'Poor' }]} />
                    <DarkInput label="Asking price (USD)" type="number" value={createForm.sellerAskingPrice} onChange={(v) => setCreate({ sellerAskingPrice: v })} />
                    <div className="flex flex-col gap-2 md:col-span-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={createForm.engineProgramEnrolled} onChange={(e) => setCreate({ engineProgramEnrolled: e.target.checked })} className="w-3.5 h-3.5 accent-[hsl(var(--gold))]" />
                        <span className="text-xs text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Engine program enrolled</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={createForm.isPublic} onChange={(e) => setCreate({ isPublic: e.target.checked })} className="w-3.5 h-3.5 accent-[hsl(var(--gold))]" />
                        <span className="text-xs text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Make passport publicly searchable</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={createForm.isForSale} onChange={(e) => setCreate({ isForSale: e.target.checked })} className="w-3.5 h-3.5 accent-[hsl(var(--gold))]" />
                        <span className="text-xs text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>Aircraft is for sale</span>
                      </label>
                    </div>
                  </div>

                  {createStatus === 'error' && <p className="text-xs text-[hsl(var(--destructive))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>{createError}</p>}

                  <button type="submit" disabled={createStatus === 'submitting'}
                    className="py-3 px-8 border border-[hsl(var(--gold))] text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
                    style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
                    {createStatus === 'submitting' ? 'Creating…' : 'Create passport'}
                  </button>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Subscriptions tab ─────────────────────────────────────────────────────────
function SubscriptionsTab() {
  const tiers = market_intelligence.subscriptionTiers;
  const [selectedTier, setSelectedTier] = useState('');
  const [form, setFormState] = useState({
    firstName: '', lastName: '', email: '', phone: '', company: '',
    subscriberType: '', useCase: '',
  });
  const setForm = (p: Partial<typeof form>) => setFormState((f) => ({ ...f, ...p }));
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTier) { setErrorMsg('Please select a subscription tier.'); return; }
    setStatus('submitting');
    try {
      const res = await fetch('/api/market-intelligence/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: selectedTier, ...form }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const TIER_ICONS: Record<string, React.ReactNode> = {
    observer: <Eye className="w-5 h-5" />,
    analyst: <BarChart3 className="w-5 h-5" />,
    professional: <Building2 className="w-5 h-5" />,
    institutional: <Star className="w-5 h-5" />,
  };

  return (
    <div>
      {/* Tier cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {tiers.map((tier) => (
          <button
            key={tier.id}
            onClick={() => setSelectedTier(tier.id)}
            className={[
              'text-left p-5 border transition-all duration-150 flex flex-col',
              selectedTier === tier.id
                ? 'border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.08)]'
                : 'border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy)/0.2)] hover:border-[hsl(var(--gold)/0.4)]',
            ].join(' ')}
            style={{ borderRadius: '2px' }}
          >
            <div className={`w-9 h-9 flex items-center justify-center mb-3 ${selectedTier === tier.id ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--ivory)/0.4)]'}`}
              style={{ background: 'hsl(var(--navy)/0.4)', borderRadius: '2px' }}>
              {TIER_ICONS[tier.id]}
            </div>
            <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{tier.name}</p>
            <p className="text-sm font-normal text-[hsl(var(--ivory)/0.85)] mb-1.5 leading-snug" style={{ fontFamily: 'var(--font-heading)' }}>{tier.tagline}</p>
            <p className="text-[9px] text-[hsl(var(--ivory)/0.4)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>{tier.targetAudience}</p>
            <div className="flex flex-col gap-1 flex-1">
              {tier.features.slice(0, 4).map((f) => (
                <div key={f} className="flex items-start gap-1.5">
                  <CheckCircle className="w-3 h-3 text-[hsl(var(--success)/0.7)] flex-shrink-0 mt-0.5" />
                  <p className="text-[9px] text-[hsl(var(--ivory)/0.5)] leading-snug" style={{ fontFamily: 'var(--font-sans)' }}>{f}</p>
                </div>
              ))}
              {tier.features.length > 4 && (
                <p className="text-[9px] text-[hsl(var(--gold)/0.5)] mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>+{tier.features.length - 4} more features</p>
              )}
            </div>
            <div className="mt-3 pt-3 border-t border-[hsl(var(--gold)/0.1)]">
              <p className="text-[9px] text-[hsl(var(--ivory)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>{tier.pricingNote}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Selected tier detail */}
      <AnimatePresence>
        {selectedTier && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-8">
            {tiers.filter((t) => t.id === selectedTier).map((tier) => (
              <div key={tier.id} className="border border-[hsl(var(--gold)/0.25)] bg-[hsl(var(--navy)/0.2)] p-5" style={{ borderRadius: '2px' }}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--success)/0.7)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>Included</p>
                    <div className="flex flex-col gap-1.5">
                      {tier.features.map((f) => (
                        <div key={f} className="flex items-start gap-2">
                          <CheckCircle className="w-3 h-3 text-[hsl(var(--success)/0.7)] flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-[hsl(var(--ivory)/0.6)] leading-snug" style={{ fontFamily: 'var(--font-sans)' }}>{f}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  {tier.notIncluded.length > 0 && (
                    <div>
                      <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--destructive)/0.6)] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>Not included</p>
                      <div className="flex flex-col gap-1.5">
                        {tier.notIncluded.map((f) => (
                          <div key={f} className="flex items-start gap-2">
                            <Minus className="w-3 h-3 text-[hsl(var(--destructive)/0.5)] flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-[hsl(var(--ivory)/0.4)] leading-snug" style={{ fontFamily: 'var(--font-sans)' }}>{f}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inquiry form */}
      {status === 'success' ? (
        <div className="flex flex-col items-center py-12 text-center border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy)/0.2)]" style={{ borderRadius: '2px' }}>
          <CheckCircle className="w-10 h-10 text-[hsl(var(--success))] mb-3" />
          <p className="text-lg font-normal text-[hsl(var(--ivory))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Subscription inquiry received</p>
          <p className="text-sm text-[hsl(var(--ivory)/0.5)] max-w-md" style={{ fontFamily: 'var(--font-sans)' }}>
            Altivelor Market Intelligence will respond within two business days to discuss access, pricing, and data availability.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy)/0.2)] p-5" style={{ borderRadius: '2px' }}>
          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
            Subscription inquiry {selectedTier ? `— ${tiers.find((t) => t.id === selectedTier)?.name ?? ''}` : ''}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <DarkInput label="First name" value={form.firstName} onChange={(v) => setForm({ firstName: v })} required />
            <DarkInput label="Last name" value={form.lastName} onChange={(v) => setForm({ lastName: v })} required />
            <DarkInput label="Email" type="email" value={form.email} onChange={(v) => setForm({ email: v })} required />
            <DarkInput label="Phone" type="tel" value={form.phone} onChange={(v) => setForm({ phone: v })} />
            <DarkInput label="Company" value={form.company} onChange={(v) => setForm({ company: v })} />
            <DarkSelect label="Subscriber type" value={form.subscriberType} onChange={(v) => setForm({ subscriberType: v })} required
              options={[
                { value: 'owner', label: 'Aircraft owner' },
                { value: 'family_office', label: 'Family office' },
                { value: 'financial_institution', label: 'Financial institution' },
                { value: 'insurer', label: 'Insurer' },
                { value: 'aviation_professional', label: 'Aviation professional' },
                { value: 'other', label: 'Other' },
              ]} />
          </div>
          <DarkTextarea label="Use case" value={form.useCase} onChange={(v) => setForm({ useCase: v })} placeholder="Describe how you would use Altivelor Market Intelligence" rows={3} className="mb-3" />

          {status === 'error' && <p className="text-xs text-[hsl(var(--destructive))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>{errorMsg}</p>}

          <button type="submit" disabled={status === 'submitting'}
            className="py-3 px-8 border border-[hsl(var(--gold))] text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}>
            {status === 'submitting' ? 'Submitting…' : 'Submit inquiry'}
          </button>
        </form>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function MarketIntelligencePage() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'overview',       label: 'Market overview',    icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'estimator',      label: 'Value estimator',    icon: <Calculator className="w-4 h-4" /> },
    { id: 'passport',       label: 'Aircraft passport',  icon: <BookOpen className="w-4 h-4" /> },
    { id: 'subscriptions',  label: 'Subscriptions',      icon: <Star className="w-4 h-4" /> },
  ];

  return (
    <>
      <Helmet>
        <title>Altivelor Market Intelligence — Private Aviation Data Terminal</title>
        <meta name="description" content="Institutional-grade private aviation market data, aircraft valuation tools, and permanent digital aircraft records for owners, family offices, financial institutions, and aviation professionals." />
        <meta property="og:title" content="Altivelor Market Intelligence" />
        <meta property="og:description" content="The private aviation intelligence terminal — market data, value estimator, digital aircraft passports, and premium subscriptions." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* ── Hero ──────────────────────────────────────────────────────────── */}
        <section className="bg-[hsl(var(--navy))] pt-24 pb-0 relative overflow-hidden">
          {/* Terminal grid texture */}
          <div className="absolute inset-0 opacity-[0.025]" style={{
            backgroundImage: 'linear-gradient(hsl(var(--gold)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--gold)) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }} />
          {/* Horizontal scan line */}
          <div className="absolute left-0 right-0 top-1/3 h-px bg-[hsl(var(--gold)/0.04)]" />

          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 relative pb-8">
            <motion.div initial="hidden" animate="visible" variants={FADE_UP} className="max-w-3xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-[hsl(var(--success))]" />
                  <p className="text-[9px] tracking-[0.3em] uppercase text-[hsl(var(--success)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>{isAcademicDemo() ? 'Demo data' : 'Live'}</p>
                </div>
                <div className="h-3 w-px bg-[hsl(var(--gold)/0.2)]" />
                <p className="text-[9px] tracking-[0.3em] uppercase text-[hsl(var(--gold)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  {market_intelligence.eyebrow}
                </p>
              </div>
              <h1 className="text-5xl md:text-6xl font-normal text-[hsl(var(--ivory))] mb-4 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                {market_intelligence.heading}
              </h1>
              <div className="h-px w-24 bg-[hsl(var(--gold))] mb-5" />
              <p className="text-base font-light text-[hsl(var(--ivory)/0.6)] leading-relaxed max-w-2xl" style={{ fontFamily: 'var(--font-sans)' }}>
                {market_intelligence.subheading}
              </p>
            </motion.div>

            {/* Data integrity statement */}
            <motion.div initial="hidden" animate="visible" variants={{ ...FADE_UP, visible: { ...FADE_UP.visible, transition: { duration: 0.4, delay: 0.15, ease: 'easeOut' as const } } }}
              className="mt-6 flex items-start gap-3 p-4 border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy)/0.5)] max-w-3xl" style={{ borderRadius: '2px' }}>
              <Shield className="w-4 h-4 text-[hsl(var(--gold)/0.6)] flex-shrink-0 mt-0.5" />
              <p className="text-[10px] text-[hsl(var(--ivory)/0.45)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                <span className="text-[hsl(var(--gold)/0.7)] font-medium">Data integrity commitment: </span>
                {market_intelligence.dataIntegrityStatement}
              </p>
            </motion.div>
          </div>

          {/* Tab bar — attached to hero bottom */}
          <div className="border-t border-[hsl(var(--gold)/0.15)] bg-[hsl(var(--navy)/0.8)] backdrop-blur-sm">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
              <div className="flex overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={[
                      'flex items-center gap-2 px-5 py-4 text-[10px] tracking-[0.15em] uppercase border-b-2 transition-all duration-150 whitespace-nowrap',
                      activeTab === tab.id
                        ? 'border-[hsl(var(--gold))] text-[hsl(var(--gold))]'
                        : 'border-transparent text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
                    ].join(' ')}
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Tab content ───────────────────────────────────────────────────── */}
        <section className="bg-[hsl(var(--navy)/0.97)] min-h-[60vh] py-8">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
              >
                {activeTab === 'overview'      && <MarketOverviewTab />}
                {activeTab === 'estimator'     && <ValueEstimatorTab />}
                {activeTab === 'passport'      && <PassportTab />}
                {activeTab === 'subscriptions' && <SubscriptionsTab />}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* ── Full disclaimer ───────────────────────────────────────────────── */}
        <section className="bg-[hsl(var(--navy))] py-8 border-t border-[hsl(var(--gold)/0.1)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-[hsl(var(--ivory)/0.2)] flex-shrink-0 mt-0.5" />
              <p className="text-[9px] text-[hsl(var(--ivory)/0.25)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                {market_intelligence.disclaimerFull}
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
