import { useMemo, useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, Download, ShieldCheck, Trash2, Undo2 } from 'lucide-react';
import {
  CONSENT_FIELD_LABELS, DEMO_PARTNERS, THIRDHOME_INTERESTS, THIRDHOME_SANDBOX, AllianceError, createStore, deleteOwnerData, exportOwnerData, ownerView, partnerView,
  referralSource, submitReferral, transitionReferral, type AllianceStore, type ConsentField, type Partner, type ReferralState,
} from '@/lib/partner-alliance';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';

const OWNER_ID = 'demo-owner';
const privateStage = import.meta.env.VITE_PRIVATE_VIEWING_STAGE === 'true';
const partners = privateStage ? [THIRDHOME_SANDBOX, ...DEMO_PARTNERS] : DEMO_PARTNERS;
const SOURCE_LABEL = { 'altivelor-one': 'Altivelor One', reserve: 'Altivelor Reserve', 'partner-alliance': 'Partner Alliance' };
const STATE_LABEL: Record<ReferralState, string> = { draft: 'Draft', submitted: 'Submitted', acknowledged: 'Acknowledged', fulfilled: 'Fulfilled', declined: 'Declined', withdrawn: 'Withdrawn' };
const FIELD_ORDER: ConsentField[] = ['name', 'email', 'phone', 'aircraftModel', 'tripDetails', 'notes', 'interest'];
const inputClass = 'w-full border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-sm text-[hsl(var(--navy))]';

export default function PartnerAlliancePage() {
  const [params] = useSearchParams();
  const source = referralSource(params.get('from'));
  const [store, setStore] = useState<AllianceStore>(createStore);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [values, setValues] = useState<Partial<Record<ConsentField, string>>>({});
  const [consent, setConsent] = useState<ConsentField[]>([]);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [partnerSeat, setPartnerSeat] = useState<string>(partners[0].id);
  const [exported, setExported] = useState<string | null>(null);
  // One random key per opened form, so a double submit is idempotent without deriving the key from personal data.
  const [formKey, setFormKey] = useState('');

  const mine = useMemo(() => ownerView(store, OWNER_ID), [store]);
  const partnerReferrals = useMemo(() => partnerView(store, partnerSeat), [store, partnerSeat]);

  // The store is a mutable domain object; copy it so React re-renders after each operation.
  const refresh = () => setStore({ referrals: store.referrals.map((r) => ({ ...r })), audit: [...store.audit] });
  const run = (action: () => string) => {
    try {
      setMessage({ kind: 'ok', text: action() });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof AllianceError ? error.message : 'Something went wrong.' });
    }
    refresh();
  };

  const choose = (next: Partner) => {
    setPartner(next);
    setFormKey(crypto.randomUUID());
    setConsent(next.agreementStatus === 'prospective-onboarding' ? [] : next.requiredFields);
    setValues({});
    setMessage(null);
    document.getElementById('referral-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!partner) return;
    run(() => {
      const referral = submitReferral(store, { ownerId: OWNER_ID, partnerId: partner.id, idempotencyKey: formKey, values, consent, source });
      setPartner(null);
      return `Sandbox introduction recorded for ${partner.name} through ${SOURCE_LABEL[referral.source]}.`;
    });
  };

  return (
    <main className="bg-[hsl(var(--ivory))] pt-32 pb-20" style={{ fontFamily: 'var(--font-sans)' }}>
      <Helmet>
        <title>Partner Alliance — Altivelor</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="mx-auto max-w-[1200px] px-6 lg:px-12">
        <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[hsl(var(--gold))]">Altivelor Reserve · Partner Alliance</p>
        <h1 className="mb-4 text-4xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Ownership, extended beyond the aircraft.</h1>
        <div className="mb-6 h-px w-24 bg-[hsl(var(--gold))]" />
        <p className="max-w-2xl text-sm leading-relaxed text-[hsl(var(--navy)/0.75)]">
          Discover partners, choose exactly what to share, and request an introduction. Qualified providers keep operational control of
          anything they deliver.
        </p>
        <div role="note" className="mt-6 border border-[hsl(var(--gold)/0.6)] bg-white p-4 text-xs leading-relaxed text-[hsl(var(--navy)/0.8)]">
          <strong className="text-[hsl(var(--navy))]">Sandbox introductions.</strong> Requests stay in the browser tab. Demo providers are fictional. Prospective relationships are awaiting onboarding and agreements. Use synthetic information for rehearsals.
        </div>

        <section id="member-benefits" aria-labelledby="directory" className="mt-12">
          <h2 id="directory" className="mb-6 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>1 · Discover</h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {partners.map((entry) => (
              <article key={entry.id} className="flex flex-col border border-[hsl(var(--gold)/0.4)] bg-white p-5" data-partner={entry.id}>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]">{entry.category.replace('-', ' ')} · {entry.agreementStatus === 'prospective-onboarding' ? 'onboarding pending' : 'demo'}</p>
                <h3 className="mt-2 text-xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>{entry.name}</h3>
                <p className="mt-2 flex-1 text-sm text-[hsl(var(--navy)/0.7)]">{entry.summary}</p>
                <p className="mt-3 text-xs text-[hsl(var(--navy)/0.6)]">{entry.benefit}</p>
                <button type="button" onClick={() => choose(entry)} className="mt-4 inline-flex items-center gap-2 self-start text-xs uppercase tracking-widest text-[hsl(var(--navy))] underline-offset-4 hover:underline">
                  {entry.agreementStatus === 'prospective-onboarding' ? 'Rehearse THIRDHOME introduction' : 'Request an introduction'} <ArrowRight size={14} aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section id="referral-form" aria-labelledby="consent" className="mt-14 scroll-mt-28">
          <h2 id="consent" className="mb-6 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>2 · Consent and request</h2>
          {!partner ? (
            <p className="text-sm text-[hsl(var(--navy)/0.65)]">Choose a partner above to begin.</p>
          ) : (
            <form onSubmit={submit} className="max-w-2xl border border-[hsl(var(--gold)/0.4)] bg-white p-6">
              <p className="mb-1 text-sm font-medium text-[hsl(var(--navy))]">Introduction to {partner.name}</p>
              <p className="mb-5 text-xs text-[hsl(var(--navy)/0.65)]">Choose which fields the partner preview can display. Required fields are marked. Withdrawal erases the shared details.</p>
              <div className="space-y-4">
                {FIELD_ORDER.filter((field) => partner.allowedFields.includes(field)).map((field) => {
                  const required = partner.requiredFields.includes(field);
                  const shared = consent.includes(field);
                  return (
                    <div key={field}>
                      <div className="mb-1 flex items-center justify-between">
                        <label htmlFor={`field-${field}`} className="text-xs uppercase tracking-[0.12em] text-[hsl(var(--navy)/0.7)]">{CONSENT_FIELD_LABELS[field]}{required && ' *'}</label>
                        <label className="flex items-center gap-2 text-xs text-[hsl(var(--navy)/0.7)]">
                          <input type="checkbox" checked={shared} disabled={required && field !== 'interest'} onChange={(e) => setConsent((current) => e.target.checked ? [...current, field] : current.filter((item) => item !== field))} />
                          Show in partner preview
                        </label>
                      </div>
                      {field === 'interest' ? (
                        <select id="field-interest" className={inputClass} required value={values.interest ?? ''} onChange={(e) => setValues({ ...values, interest: e.target.value })}>
                          <option value="">Select an interest</option>
                          {THIRDHOME_INTERESTS.map((interest) => <option key={interest}>{interest}</option>)}
                        </select>
                      ) : field === 'aircraftModel' ? (
                        <select id={`field-${field}`} className={inputClass} value={values[field] ?? ''} onChange={(e) => setValues({ ...values, [field]: e.target.value })}>
                          <option value="">Select a model</option>
                          {SHOWROOM_AIRCRAFT.map((aircraft) => <option key={aircraft.id} value={aircraft.fullName}>{aircraft.fullName}</option>)}
                        </select>
                      ) : field === 'notes' || field === 'tripDetails' ? (
                        <textarea id={`field-${field}`} rows={3} className={inputClass} value={values[field] ?? ''} onChange={(e) => setValues({ ...values, [field]: e.target.value })} />
                      ) : (
                        <input id={`field-${field}`} className={inputClass} value={values[field] ?? ''} onChange={(e) => setValues({ ...values, [field]: e.target.value })} />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="submit" className="inline-flex items-center gap-2 bg-[hsl(var(--navy))] px-6 py-3 text-xs uppercase tracking-widest text-white"><ShieldCheck size={14} aria-hidden="true" /> Submit introduction</button>
                <button type="button" onClick={() => setPartner(null)} className="border border-[hsl(var(--navy))] px-6 py-3 text-xs uppercase tracking-widest text-[hsl(var(--navy))]">Cancel</button>
              </div>
            </form>
          )}
          {message && (
            <p role={message.kind === 'error' ? 'alert' : 'status'} className={`mt-4 text-sm ${message.kind === 'error' ? 'text-red-700' : 'text-emerald-800'}`}>{message.text}</p>
          )}
        </section>

        <section aria-labelledby="mine" className="mt-14">
          <h2 id="mine" className="mb-6 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>3 · Your introductions</h2>
          {mine.length === 0 ? (
            <p className="text-sm text-[hsl(var(--navy)/0.65)]">No introductions yet.</p>
          ) : (
            <ul className="space-y-3">
              {mine.map((referral) => {
                const name = partners.find((entry) => entry.id === referral.partnerId)?.name;
                return (
                  <li key={referral.id} data-referral={referral.id} className="flex flex-wrap items-center justify-between gap-3 border border-[hsl(var(--gold)/0.4)] bg-white p-4 text-sm">
                    <div>
                      <p className="font-medium text-[hsl(var(--navy))]">{name}</p>
                      <p className="text-xs text-[hsl(var(--navy)/0.65)]">{STATE_LABEL[referral.state]} · {SOURCE_LABEL[referral.source]} · shared: {referral.consentedFields.map((f) => CONSENT_FIELD_LABELS[f]).join(', ') || 'nothing'}</p>
                    </div>
                    {['submitted', 'acknowledged'].includes(referral.state) && (
                      <button type="button" onClick={() => run(() => { transitionReferral(store, referral.id, { role: 'owner', ownerId: OWNER_ID }, 'withdrawn'); return 'Consent withdrawn. Shared details were erased.'; })} className="inline-flex items-center gap-2 border border-[hsl(var(--navy))] px-4 py-2 text-xs uppercase tracking-widest text-[hsl(var(--navy))]"><Undo2 size={14} aria-hidden="true" /> Withdraw consent</button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => setExported(JSON.stringify(exportOwnerData(store, OWNER_ID), null, 2))} className="inline-flex items-center gap-2 border border-[hsl(var(--navy))] px-4 py-2 text-xs uppercase tracking-widest text-[hsl(var(--navy))]"><Download size={14} aria-hidden="true" /> Export my data</button>
            <button type="button" onClick={() => run(() => { const count = deleteOwnerData(store, OWNER_ID); setExported(null); return `Deleted ${count} introduction${count === 1 ? '' : 's'}.`; })} className="inline-flex items-center gap-2 border border-[hsl(var(--navy))] px-4 py-2 text-xs uppercase tracking-widest text-[hsl(var(--navy))]"><Trash2 size={14} aria-hidden="true" /> Delete my data</button>
          </div>
          {exported && <pre aria-label="Exported data" className="mt-4 max-h-64 overflow-auto bg-[hsl(var(--navy))] p-4 text-xs text-[hsl(var(--ivory))]">{exported}</pre>}
        </section>

        <section aria-labelledby="partner-console" className="mt-14">
          <h2 id="partner-console" className="mb-2 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Partner console preview</h2>
          <p className="mb-5 max-w-2xl text-sm text-[hsl(var(--navy)/0.7)]">What a partner sees. Each partner sees only its own introductions and only the fields you consented to share.</p>
          <label htmlFor="partner-seat" className="mr-3 text-xs uppercase tracking-[0.12em] text-[hsl(var(--navy)/0.7)]">View as</label>
          <select id="partner-seat" className="border border-[hsl(var(--gold)/0.4)] bg-white px-3 py-2 text-sm" value={partnerSeat} onChange={(e) => setPartnerSeat(e.target.value)}>
            {partners.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
          </select>
          <ul className="mt-4 space-y-3" data-partner-console>
            {partnerReferrals.length === 0 && <li className="text-sm text-[hsl(var(--navy)/0.65)]">No introductions for this partner.</li>}
            {partnerReferrals.map((referral) => (
              <li key={referral.id} className="border border-[hsl(var(--gold)/0.4)] bg-white p-4 text-sm">
                <p className="text-xs uppercase tracking-[0.12em] text-[hsl(var(--gold))]">{STATE_LABEL[referral.state]} · {SOURCE_LABEL[referral.source]}</p>
                {Object.keys(referral.fields).length === 0 ? (
                  <p className="mt-1 text-xs text-[hsl(var(--navy)/0.6)]">No details available{referral.state === 'withdrawn' ? ' — the member withdrew consent.' : '.'}</p>
                ) : (
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
                    {Object.entries(referral.fields).map(([field, value]) => (<div key={field} className="contents"><dt className="text-[hsl(var(--navy)/0.6)]">{CONSENT_FIELD_LABELS[field as ConsentField]}</dt><dd className="text-[hsl(var(--navy))]">{value}</dd></div>))}
                  </dl>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {referral.state === 'submitted' && <button type="button" onClick={() => run(() => { transitionReferral(store, referral.id, { role: 'partner', partnerId: partnerSeat }, 'acknowledged'); return 'Acknowledged.'; })} className="border border-[hsl(var(--navy))] px-3 py-1.5 text-xs uppercase tracking-widest">Acknowledge</button>}
                  {referral.state === 'acknowledged' && <button type="button" onClick={() => run(() => { transitionReferral(store, referral.id, { role: 'partner', partnerId: partnerSeat }, 'fulfilled'); return 'Marked fulfilled.'; })} className="border border-[hsl(var(--navy))] px-3 py-1.5 text-xs uppercase tracking-widest">Mark fulfilled</button>}
                  {['submitted', 'acknowledged'].includes(referral.state) && <button type="button" onClick={() => run(() => { transitionReferral(store, referral.id, { role: 'partner', partnerId: partnerSeat }, 'declined'); return 'Declined.'; })} className="border border-[hsl(var(--navy)/0.4)] px-3 py-1.5 text-xs uppercase tracking-widest text-[hsl(var(--navy)/0.7)]">Decline</button>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 border-t border-[hsl(var(--gold)/0.4)] pt-8">
          <h2 className="mb-3 text-2xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Plan the journey</h2>
          <p className="mb-4 max-w-2xl text-sm text-[hsl(var(--navy)/0.7)]">Start from a destination and let Mission Studio find the aircraft and airports that fit. Mission Studio does not confirm charter availability.</p>
          <Link to="/mission-studio" className="inline-flex items-center gap-2 bg-[hsl(var(--gold))] px-6 py-3 text-xs uppercase tracking-widest text-[hsl(var(--navy))]">Open Mission Studio <ArrowRight size={14} aria-hidden="true" /></Link>
        </section>
      </div>
    </main>
  );
}
