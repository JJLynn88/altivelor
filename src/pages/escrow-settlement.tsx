import { useState, useEffect } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion } from 'motion/react';
import {
  Shield, Lock, AlertTriangle, CheckCircle, Clock,
  FileText, Users, Scale, Eye, ChevronDown, ChevronUp,
} from 'lucide-react';
import { escrow } from 'virtual:content';
import EscrowStatusBadge from '@/components/escrow/EscrowStatusBadge';
import TransactionProgressTracker from '@/components/escrow/TransactionProgressTracker';
import ExchangeFormField from '@/components/exchange/ExchangeFormField';

const FADE_UP = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' as const } },
};

interface TxnData {
  txn_ref: string;
  status: string;
  aircraft_description: string;
  aircraft_year: number;
  aircraft_msn: string;
  purchase_price_display: string;
  initial_deposit_display: string;
  remaining_balance_display: string;
  commission_display: string;
  escrow_fee_display: string;
  closing_date: string;
  buyer_verification_status: string;
  seller_verification_status: string;
  purchase_agreement_status: string;
  title_lien_status: string;
  inspection_status: string;
  closing_conditions_met: number;
  closing_conditions_notes: string;
  settlement_instructions_status: string;
  demo_mode: number;
}

interface TxnEvent {
  event_type: string;
  actor_role: string;
  description: string;
  created_at: string;
}

const ROLE_OPTIONS = [
  { value: 'buyer', label: 'Buyer' },
  { value: 'seller', label: 'Seller' },
  { value: 'broker', label: 'Broker' },
  { value: 'legal_rep', label: 'Legal representative' },
  { value: 'other', label: 'Other' },
];

const ACTOR_LABELS: Record<string, string> = {
  buyer: 'Buyer',
  seller: 'Seller',
  escrow_officer: 'Escrow Officer',
  legal_rep: 'Legal Representative',
  administrator: 'Administrator',
  system: 'System',
};

const SECTION_ICONS: Record<string, React.ReactNode> = {
  'Segregated customer funds': <Lock className="w-5 h-5 text-[hsl(var(--gold))]" />,
  'Dual-authorization disbursements': <Users className="w-5 h-5 text-[hsl(var(--gold))]" />,
  'Independently verified wire instructions': <Shield className="w-5 h-5 text-[hsl(var(--gold))]" />,
  'Transaction audit log': <Eye className="w-5 h-5 text-[hsl(var(--gold))]" />,
  'Secure document storage': <FileText className="w-5 h-5 text-[hsl(var(--gold))]" />,
  'Conflict-of-interest separation': <Scale className="w-5 h-5 text-[hsl(var(--gold))]" />,
};

type ConsultStatus = 'idle' | 'submitting' | 'success' | 'error';

interface ConsultForm {
  firstName: string; lastName: string; email: string; phone: string;
  company: string; role: string; aircraftDescription: string;
  estimatedTransactionValue: string; anticipatedClosingDate: string; notes: string;
}

const EMPTY_CONSULT: ConsultForm = {
  firstName: '', lastName: '', email: '', phone: '',
  company: '', role: '', aircraftDescription: '',
  estimatedTransactionValue: '', anticipatedClosingDate: '', notes: '',
};

export default function EscrowSettlementPage() {
  const [txn, setTxn] = useState<TxnData | null>(null);
  const [events, setEvents] = useState<TxnEvent[]>([]);
  const [txnLoading, setTxnLoading] = useState(true);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [showRoles, setShowRoles] = useState(false);
  const [, setShowConsult] = useState(false);
  const [consultForm, setConsultForm] = useState<ConsultForm>(EMPTY_CONSULT);
  const [consultStatus, setConsultStatus] = useState<ConsultStatus>('idle');
  const [consultError, setConsultError] = useState('');

  const setC = (patch: Partial<ConsultForm>) => setConsultForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    fetch('/api/escrow/demo-transaction')
      .then((r) => r.json())
      .then((d: { transaction?: TxnData; events?: TxnEvent[] }) => {
        if (d.transaction) setTxn(d.transaction);
        if (d.events) setEvents(d.events);
        setTxnLoading(false);
      })
      .catch(() => setTxnLoading(false));
  }, []);

  const handleConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    setConsultStatus('submitting');
    setConsultError('');
    try {
      const res = await fetch('/api/escrow/consultation', {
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

  const formatDate = (d: string) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); }
    catch { return d; }
  };

  return (
    <>
      <Helmet>
        <title>Altivelor Escrow & Settlement — Demonstration</title>
        <meta name="description" content="Altivelor Escrow & Settlement is designed to protect buyers and sellers during high-value aircraft transactions through segregated funds, dual-authorization disbursements, and independently verified wire instructions. Currently in demonstration mode." />
        <meta property="og:title" content="Altivelor Escrow & Settlement" />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-[hsl(var(--navy))] pt-24 pb-14 relative overflow-hidden">
          <div className="absolute inset-0 opacity-[0.025]" style={{
            backgroundImage: 'linear-gradient(hsl(var(--gold)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--gold)) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }} />
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 relative">
            <motion.div initial="hidden" animate="visible" variants={FADE_UP}>
              {/* Demo banner — prominent */}
              <div className="mb-8 flex items-start gap-3 p-4 border border-[hsl(var(--warning)/0.5)] bg-[hsl(var(--warning)/0.07)]" style={{ borderRadius: '2px' }}>
                <AlertTriangle className="w-4 h-4 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--warning))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                    Demonstration mode — no live services
                  </p>
                  <p className="text-xs text-[hsl(var(--ivory)/0.65)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    {escrow.demoNotice}
                  </p>
                </div>
              </div>

              <p className="text-[10px] tracking-[0.35em] uppercase text-[hsl(var(--gold))] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                {escrow.eyebrow}
              </p>
              <h1 className="text-5xl md:text-6xl font-normal text-[hsl(var(--ivory))] mb-4 leading-tight max-w-3xl" style={{ fontFamily: 'var(--font-heading)' }}>
                {escrow.heading}
              </h1>
              <div className="h-px w-24 bg-[hsl(var(--gold))] mb-6" />
              <p className="text-base font-light text-[hsl(var(--ivory)/0.65)] max-w-2xl leading-relaxed mb-8" style={{ fontFamily: 'var(--font-sans)' }}>
                {escrow.subheading}
              </p>

              {/* CTA */}
              <button
                onClick={() => { setShowConsult(true); setTimeout(() => document.getElementById('consultation-form')?.scrollIntoView({ behavior: 'smooth' }), 100); }}
                className="flex items-center gap-2 px-7 py-3.5 border border-[hsl(var(--gold))] text-[hsl(var(--gold))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                {escrow.consultationCta}
              </button>
            </motion.div>
          </div>
        </section>

        {/* Regulatory notice */}
        <section className="bg-[hsl(var(--navy)/0.97)] border-b border-[hsl(var(--gold)/0.15)] py-6">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="flex items-start gap-3">
              <Scale className="w-4 h-4 text-[hsl(var(--gold)/0.6)] flex-shrink-0 mt-0.5" />
              <p className="text-[10px] text-[hsl(var(--ivory)/0.45)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                {escrow.regulatoryNotice}
              </p>
            </div>
          </div>
        </section>

        {/* Service pillars */}
        <section className="bg-[hsl(var(--ivory))] py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={FADE_UP} className="mb-10">
              <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                Service architecture
              </p>
              <h2 className="text-3xl font-normal text-[hsl(var(--navy))] mb-3 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                Designed for the protection of all parties
              </h2>
              <div className="h-px w-16 bg-[hsl(var(--gold))]" />
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {escrow.pillars.map((p, i) => (
                <motion.div
                  key={p.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4, delay: i * 0.06 } } }}
                  className="bg-white border border-[hsl(var(--gold)/0.3)] p-6"
                  style={{ borderRadius: '2px' }}
                >
                  <div className="w-10 h-10 bg-[hsl(var(--navy)/0.05)] flex items-center justify-center mb-4" style={{ borderRadius: '2px' }}>
                    {SECTION_ICONS[p.title] ?? <Shield className="w-5 h-5 text-[hsl(var(--gold))]" />}
                  </div>
                  <h3 className="text-base font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>{p.title}</h3>
                  <p className="text-sm text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{p.description}</p>
                  <div className="mt-4 flex items-center gap-1.5 text-[9px] text-[hsl(var(--warning))]" style={{ fontFamily: 'var(--font-sans)' }}>
                    <Clock className="w-3 h-3" />
                    Pending regulatory authorization
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Demo settlement dashboard */}
        <section className="bg-white py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-3">
                <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Demonstration settlement dashboard
                </p>
                <span className="text-[9px] px-2 py-0.5 bg-[hsl(var(--warning)/0.1)] text-[hsl(var(--warning))] border border-[hsl(var(--warning)/0.35)]" style={{ fontFamily: 'var(--font-sans)', borderRadius: '2px' }}>
                  Demo only — no live funds
                </span>
              </div>
              <h2 className="text-3xl font-normal text-[hsl(var(--navy))] mb-2 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                Transaction ALT-ESC-0001
              </h2>
              <div className="h-px w-16 bg-[hsl(var(--gold))] mb-4" />
              <p className="text-sm text-[hsl(var(--navy)/0.55)] max-w-2xl" style={{ fontFamily: 'var(--font-sans)' }}>
                This dashboard illustrates the intended settlement interface. All figures, statuses, and documents shown are illustrative only. No funds are held and no transactions are live.
              </p>
            </div>

            {txnLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1,2,3,4].map((i) => <div key={i} className="h-24 bg-[hsl(var(--navy)/0.05)] animate-pulse" style={{ borderRadius: '2px' }} />)}
              </div>
            ) : txn ? (
              <div className="flex flex-col gap-8">
                {/* Aircraft identity strip */}
                <div className="flex flex-wrap items-center gap-4 p-4 bg-[hsl(var(--navy))] border border-[hsl(var(--navy)/0.8)]" style={{ borderRadius: '2px' }}>
                  <div>
                    <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.7)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Aircraft</p>
                    <p className="text-base font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
                      {txn.aircraft_year} {txn.aircraft_description}
                    </p>
                  </div>
                  <div className="w-px h-8 bg-[hsl(var(--gold)/0.2)]" />
                  <div>
                    <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.7)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>MSN</p>
                    <p className="text-sm text-[hsl(var(--ivory)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>{txn.aircraft_msn}</p>
                  </div>
                  <div className="w-px h-8 bg-[hsl(var(--gold)/0.2)]" />
                  <div>
                    <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.7)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Closing date</p>
                    <p className="text-sm text-[hsl(var(--ivory)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>{formatDate(txn.closing_date)}</p>
                  </div>
                  <div className="ml-auto">
                    <span className="text-[9px] px-2.5 py-1 bg-[hsl(var(--warning)/0.15)] text-[hsl(var(--warning))] border border-[hsl(var(--warning)/0.4)]" style={{ fontFamily: 'var(--font-sans)', borderRadius: '2px' }}>
                      Demonstration only
                    </span>
                  </div>
                </div>

                {/* Financial summary */}
                <div>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                    Financial summary — illustrative figures only
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {[
                      { label: 'Purchase price', value: txn.purchase_price_display, highlight: true },
                      { label: 'Initial deposit', value: txn.initial_deposit_display },
                      { label: 'Remaining balance', value: txn.remaining_balance_display },
                      { label: 'Commission', value: txn.commission_display },
                      { label: 'Escrow fee', value: txn.escrow_fee_display },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={[
                          'p-4 border',
                          item.highlight
                            ? 'bg-[hsl(var(--navy)/0.04)] border-[hsl(var(--navy)/0.2)]'
                            : 'bg-white border-[hsl(var(--gold)/0.25)]',
                        ].join(' ')}
                        style={{ borderRadius: '2px' }}
                      >
                        <p className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.4)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                          {item.label}
                        </p>
                        <p
                          className={['text-lg font-normal', item.highlight ? 'text-[hsl(var(--navy))]' : 'text-[hsl(var(--navy)/0.75)]'].join(' ')}
                          style={{ fontFamily: 'var(--font-heading)' }}
                        >
                          {item.value}
                        </p>
                        <p className="text-[8px] text-[hsl(var(--warning)/0.8)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>Illustrative</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Verification & condition statuses */}
                <div>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                    Closing conditions & verification status
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { label: 'Buyer verification', status: txn.buyer_verification_status },
                      { label: 'Seller verification', status: txn.seller_verification_status },
                      { label: 'Purchase agreement', status: txn.purchase_agreement_status },
                      { label: 'Title & lien search', status: txn.title_lien_status },
                      { label: 'Pre-purchase inspection', status: txn.inspection_status },
                      { label: 'Settlement instructions', status: txn.settlement_instructions_status },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between px-4 py-3 bg-[hsl(var(--ivory)/0.6)] border border-[hsl(var(--gold)/0.25)]"
                        style={{ borderRadius: '2px' }}
                      >
                        <p className="text-sm text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</p>
                        <EscrowStatusBadge status={row.status} />
                      </div>
                    ))}
                    {/* Closing conditions */}
                    <div className="md:col-span-2 flex items-start justify-between px-4 py-3 bg-[hsl(var(--ivory)/0.6)] border border-[hsl(var(--gold)/0.25)]" style={{ borderRadius: '2px' }}>
                      <div>
                        <p className="text-sm text-[hsl(var(--navy)/0.7)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Closing conditions</p>
                        {txn.closing_conditions_notes && (
                          <p className="text-xs text-[hsl(var(--navy)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                            {txn.closing_conditions_notes}
                          </p>
                        )}
                      </div>
                      <EscrowStatusBadge status={txn.closing_conditions_met ? 'met' : 'pending_conditions'} />
                    </div>
                  </div>
                </div>

                {/* Progress tracker */}
                <div>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                    Transaction progress
                  </p>
                  <TransactionProgressTracker status={txn.status} isDemo={Boolean(txn.demo_mode)} />
                </div>

                {/* Settlement instructions note */}
                <div className="p-5 bg-[hsl(var(--navy)/0.04)] border border-[hsl(var(--navy)/0.12)]" style={{ borderRadius: '2px' }}>
                  <div className="flex items-start gap-3">
                    <Lock className="w-4 h-4 text-[hsl(var(--navy)/0.4)] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-normal text-[hsl(var(--navy))] mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
                        Settlement instructions
                      </p>
                      <p className="text-xs text-[hsl(var(--navy)/0.55)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                        In a live transaction, finalized wire instructions would be displayed here after independent verification through a multi-step confirmation process. Wire instructions are never accepted or transmitted by email alone. No wire instructions are issued in demonstration mode.
                      </p>
                      <div className="mt-3 flex items-center gap-1.5 text-[9px] text-[hsl(var(--warning))]" style={{ fontFamily: 'var(--font-sans)' }}>
                        <AlertTriangle className="w-3 h-3" />
                        Wire instructions not available in demonstration mode
                      </div>
                    </div>
                  </div>
                </div>

                {/* Audit log */}
                <div>
                  <button
                    onClick={() => setShowAuditLog((v) => !v)}
                    className="w-full flex items-center justify-between p-4 bg-[hsl(var(--ivory)/0.5)] border border-[hsl(var(--gold)/0.3)] hover:bg-[hsl(var(--ivory))] transition-colors"
                    style={{ borderRadius: '2px' }}
                  >
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-[hsl(var(--navy)/0.5)]" />
                      <p className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        Transaction audit log — {events.length} entries
                      </p>
                    </div>
                    {showAuditLog ? <ChevronUp className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" /> : <ChevronDown className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />}
                  </button>

                  {showAuditLog && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-t-0 border-[hsl(var(--gold)/0.3)] bg-white"
                      style={{ borderRadius: '0 0 2px 2px' }}
                    >
                      {events.map((ev, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-4 px-5 py-3.5 border-b border-[hsl(var(--gold)/0.15)] last:border-0"
                        >
                          <div className="flex-shrink-0 w-20 text-right">
                            <span
                              className="text-[9px] px-1.5 py-0.5 bg-[hsl(var(--navy)/0.07)] text-[hsl(var(--navy)/0.5)]"
                              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                            >
                              {ACTOR_LABELS[ev.actor_role] ?? ev.actor_role}
                            </span>
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-[hsl(var(--navy)/0.8)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                              {ev.description}
                            </p>
                            <p className="text-[9px] text-[hsl(var(--navy)/0.35)] mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                              {formatDate(ev.created_at)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center border border-[hsl(var(--gold)/0.3)] bg-[hsl(var(--ivory)/0.5)]" style={{ borderRadius: '2px' }}>
                <p className="text-sm text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Demo transaction not available. Run the migration endpoint to seed demo data.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Permissions by role */}
        <section className="bg-[hsl(var(--ivory))] py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <button
              onClick={() => setShowRoles((v) => !v)}
              className="w-full flex items-center justify-between mb-6 text-left"
            >
              <div>
                <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                  Access control
                </p>
                <h2 className="text-3xl font-normal text-[hsl(var(--navy))] leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                  Permissions by role
                </h2>
              </div>
              <div className="flex items-center gap-2 text-[hsl(var(--navy)/0.4)]">
                <span className="text-[10px]" style={{ fontFamily: 'var(--font-sans)' }}>{showRoles ? 'Collapse' : 'Expand'}</span>
                {showRoles ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showRoles && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4"
              >
                {escrow.roles.map((r) => (
                  <div key={r.role} className="bg-white border border-[hsl(var(--gold)/0.3)] p-5" style={{ borderRadius: '2px' }}>
                    <p className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                      {r.role}
                    </p>
                    <div className="flex flex-col gap-2">
                      {r.permissions.map((perm) => (
                        <div key={perm} className="flex items-start gap-2">
                          <CheckCircle className="w-3 h-3 text-[hsl(var(--success))] flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-[hsl(var(--navy)/0.65)] leading-snug" style={{ fontFamily: 'var(--font-sans)' }}>{perm}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        </section>

        {/* Disclosures */}
        <section className="bg-white py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
              Disclosures & governance
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { icon: <Scale className="w-5 h-5 text-[hsl(var(--gold))]" />, title: 'Conflict of interest', body: escrow.conflictDisclosure },
                { icon: <Shield className="w-5 h-5 text-[hsl(var(--gold))]" />, title: 'Independent dispute resolution', body: escrow.disputeResolution },
                { icon: <FileText className="w-5 h-5 text-[hsl(var(--gold))]" />, title: 'Fee transparency', body: escrow.feeDisclosure },
              ].map((d) => (
                <div key={d.title} className="p-6 bg-[hsl(var(--ivory)/0.5)] border border-[hsl(var(--gold)/0.25)]" style={{ borderRadius: '2px' }}>
                  <div className="w-9 h-9 bg-[hsl(var(--navy)/0.05)] flex items-center justify-center mb-4" style={{ borderRadius: '2px' }}>
                    {d.icon}
                  </div>
                  <h3 className="text-base font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>{d.title}</h3>
                  <p className="text-sm text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>{d.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Consultation form */}
        <section id="consultation-form" className="bg-[hsl(var(--navy))] py-14">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_480px] gap-12 items-start">
              <div>
                <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
                  Settlement consultation
                </p>
                <h2 className="text-3xl font-normal text-[hsl(var(--ivory))] mb-3 leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                  {escrow.consultationHeading}
                </h2>
                <div className="h-px w-16 bg-[hsl(var(--gold))] mb-5" />
                <p className="text-sm text-[hsl(var(--ivory)/0.6)] leading-relaxed mb-6 max-w-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                  {escrow.consultationDescription}
                </p>
                <div className="p-4 border border-[hsl(var(--warning)/0.4)] bg-[hsl(var(--warning)/0.06)]" style={{ borderRadius: '1px' }}>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                    <p className="text-[10px] text-[hsl(var(--ivory)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      {escrow.consultationNote}
                    </p>
                  </div>
                </div>
              </div>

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
                      Altivelor will respond when the settlement service is operational. This request does not establish an escrow arrangement or create any obligation.
                    </p>
                  </motion.div>
                ) : (
                  <form
                    onSubmit={handleConsult}
                    className="bg-[hsl(var(--navy)/0.4)] border border-[hsl(var(--gold)/0.25)] p-6"
                    style={{ borderRadius: '2px' }}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <ExchangeFormField label="First name" required value={consultForm.firstName} onChange={(v) => setC({ firstName: v })} />
                      <ExchangeFormField label="Last name" required value={consultForm.lastName} onChange={(v) => setC({ lastName: v })} />
                      <ExchangeFormField label="Email" required type="email" value={consultForm.email} onChange={(v) => setC({ email: v })} className="md:col-span-2" />
                      <ExchangeFormField label="Phone" type="tel" value={consultForm.phone} onChange={(v) => setC({ phone: v })} />
                      <ExchangeFormField label="Company" value={consultForm.company} onChange={(v) => setC({ company: v })} />
                      <ExchangeFormField label="Your role" required type="select" value={consultForm.role} onChange={(v) => setC({ role: v })} options={ROLE_OPTIONS} className="md:col-span-2" />
                      <ExchangeFormField label="Aircraft" value={consultForm.aircraftDescription} onChange={(v) => setC({ aircraftDescription: v })} placeholder="e.g. 2021 Gulfstream G600" className="md:col-span-2" />
                      <ExchangeFormField label="Estimated transaction value" value={consultForm.estimatedTransactionValue} onChange={(v) => setC({ estimatedTransactionValue: v })} placeholder="e.g. $35M – $40M" />
                      <ExchangeFormField label="Anticipated closing date" value={consultForm.anticipatedClosingDate} onChange={(v) => setC({ anticipatedClosingDate: v })} placeholder="e.g. Q1 2027" />
                      <ExchangeFormField label="Notes" type="textarea" value={consultForm.notes} onChange={(v) => setC({ notes: v })} placeholder="Describe your transaction and any specific requirements" rows={3} className="md:col-span-2" />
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
                      {consultStatus === 'submitting' ? 'Submitting…' : escrow.consultationCta}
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
