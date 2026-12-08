import { useState, useRef } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion } from 'motion/react';
import { CheckCircle, AlertTriangle, Shield, Lock, Upload, X, Image } from 'lucide-react';
import { exchange_seller } from 'virtual:content';
import ExchangeFormField from '@/components/exchange/ExchangeFormField';
import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import { checkListingReadiness } from '@/server/lib/listing-readiness';

const HERO_AIRCRAFT = SHOWROOM_AIRCRAFT.find((aircraft) => aircraft.id === 'g500');

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

interface DraftListing {
  sellerId: number;
  sessionToken: string;
  listingId: number;
  photosSaved: boolean;
}

type Status = 'idle' | 'submitting' | 'success' | 'error';

interface PhotoFile {
  id: string;
  filename: string;
  mimeType: string;
  data: string; // base64
  previewUrl: string;
  sizeBytes: number;
}

const SELLER_ROLES = [
  { value: 'owner', label: 'Registered owner' },
  { value: 'authorized_rep', label: 'Authorized representative' },
  { value: 'broker', label: 'Authorized broker' },
  { value: 'trustee', label: 'Trustee' },
  { value: 'estate_rep', label: 'Estate representative' },
];

interface FormState {
  // Seller identity
  firstName: string; lastName: string; email: string; phone: string;
  company: string; country: string; sellerRole: string;
  authorityDocumentDescription: string;
  // Aircraft
  manufacturer: string; model: string; year: string; serialNumber: string;
  registrationNumber: string; registrationCountry: string;
  askingPrice: string; priceOnRequest: boolean; currency: string;
  totalAirframeHours: string; totalLandings: string;
  engineProgram: string; apuProgram: string;
  locationCity: string; locationCountry: string; preferredDeliveryLocation: string;
  damageHistory: boolean; damageHistoryNotes: string;
  previousOwners: string;
  maintenanceRecordsDescription: string; logbooksAvailable: boolean;
  titleClearDescription: string; sellerNotes: string;
  // Broker
  representedByBroker: boolean; brokerName: string; brokerFirm: string;
  brokerEmail: string; brokerCompensationDisclosed: boolean; brokerCompensationTerms: string;
  attestAuthority: boolean;
}

const MODEL_DRAFT_KEY = 'altivelor.seller.model-draft.v1';

const EMPTY: FormState = {
  firstName: '', lastName: '', email: '', phone: '',
  company: '', country: '', sellerRole: '', authorityDocumentDescription: '',
  manufacturer: '', model: '', year: '', serialNumber: '',
  registrationNumber: '', registrationCountry: '',
  askingPrice: '', priceOnRequest: false, currency: 'USD',
  totalAirframeHours: '', totalLandings: '',
  engineProgram: '', apuProgram: '',
  locationCity: '', locationCountry: '', preferredDeliveryLocation: '',
  damageHistory: false, damageHistoryNotes: '',
  previousOwners: '',
  maintenanceRecordsDescription: '', logbooksAvailable: false,
  titleClearDescription: '', sellerNotes: '',
  representedByBroker: false, brokerName: '', brokerFirm: '',
  brokerEmail: '', brokerCompensationDisclosed: false, brokerCompensationTerms: '',
  attestAuthority: false,
};

export default function ExchangeSellerPage() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [status, setStatus] = useState<Status>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');
  const [photos, setPhotos] = useState<PhotoFile[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [attestMediaRights, setAttestMediaRights] = useState(false);
  const [readingPhotos, setReadingPhotos] = useState(false);
  const draftListing = useRef<DraftListing | null>(null);
  const [draftFeedback, setDraftFeedback] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError('');
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    if (photos.length + files.length > 10) {
      setPhotoError('Maximum 10 photos allowed.');
      return;
    }
    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (files.some((file) => !allowed.has(file.type))) {
      setPhotoError('Only JPEG, PNG, or WebP images are accepted.');
      return;
    }
    const totalBytes = photos.reduce((total, photo) => total + photo.sizeBytes, 0)
      + files.reduce((total, file) => total + file.size, 0);
    if (totalBytes > MAX_PHOTO_BYTES) {
      setPhotoError('The selected photos exceed the 10 MB combined limit.');
      return;
    }

    setReadingPhotos(true);
    try {
      const selected = await Promise.all(files.map((file) => new Promise<PhotoFile>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const previewUrl = String(reader.result);
          resolve({
            id: crypto.randomUUID(),
            filename: file.name,
            mimeType: file.type,
            data: previewUrl.split(',')[1] ?? '',
            previewUrl,
            sizeBytes: file.size,
          });
        };
        reader.onerror = () => reject(new Error('Photo could not be read.'));
        reader.readAsDataURL(file);
      })));
      setPhotos((previous) => [...previous, ...selected]);
      setAttestMediaRights(false);
    } catch {
      setPhotoError('A selected photo could not be read. Choose the file again.');
    } finally {
      setReadingPhotos(false);
    }
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setPhotoError('');
    setAttestMediaRights(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'submitting' || readingPhotos) return;
    setStatus('submitting');
    setErrorMsg('');
    try {
      const readiness = checkListingReadiness({
        attested: form.attestAuthority,
        sellerRole: form.sellerRole,
        authorityDocumentDescription: form.authorityDocumentDescription,
        listing: {
          ...form,
          year: Number(form.year),
          status: 'draft',
        },
      });
      if (!readiness.ready) throw new Error(readiness.missing.join(' '));
      if (photos.length && !attestMediaRights) {
        throw new Error('Confirm you have permission to share the selected photos for review.');
      }

      if (!draftListing.current) {
        // First register seller
        const sellerRes = await fetch('/api/exchange/sellers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            firstName: form.firstName, lastName: form.lastName,
            email: form.email, phone: form.phone || undefined,
            company: form.company || undefined, country: form.country || undefined,
            sellerRole: form.sellerRole,
            authorityDocumentDescription: form.authorityDocumentDescription || undefined,
            representedByBroker: form.representedByBroker,
            brokerName: form.brokerName || undefined, brokerFirm: form.brokerFirm || undefined,
            brokerEmail: form.brokerEmail || undefined,
            brokerCompensationDisclosed: form.brokerCompensationDisclosed,
            brokerCompensationTerms: form.brokerCompensationTerms || undefined,
          }),
        });
        const sellerData = await sellerRes.json() as { ok?: boolean; id?: number; sessionToken?: string; error?: string };
        if (!sellerRes.ok) throw new Error(sellerData.error ?? 'Seller registration failed');
        if (!sellerData.id || !sellerData.sessionToken) throw new Error('Seller registration did not return credentials.');

        // Then submit listing
        const listingRes = await fetch('/api/exchange/listings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sellerId: sellerData.id,
            sessionToken: sellerData.sessionToken,
            manufacturer: form.manufacturer, model: form.model,
            year: Number(form.year), serialNumber: form.serialNumber,
            registrationNumber: form.registrationNumber || undefined,
            registrationCountry: form.registrationCountry || undefined,
            askingPrice: form.priceOnRequest ? undefined : (form.askingPrice || undefined),
            priceOnRequest: form.priceOnRequest,
            currency: form.currency,
            totalAirframeHours: form.totalAirframeHours || undefined,
            totalLandings: form.totalLandings ? Number(form.totalLandings) : undefined,
            engineProgram: form.engineProgram || undefined,
            apuProgram: form.apuProgram || undefined,
            locationCity: form.locationCity || undefined,
            locationCountry: form.locationCountry || undefined,
            preferredDeliveryLocation: form.preferredDeliveryLocation || undefined,
            damageHistory: form.damageHistory,
            damageHistoryNotes: form.damageHistoryNotes || undefined,
            previousOwners: form.previousOwners ? Number(form.previousOwners) : undefined,
            maintenanceRecordsDescription: form.maintenanceRecordsDescription || undefined,
            logbooksAvailable: form.logbooksAvailable,
            titleClearDescription: form.titleClearDescription || undefined,
            sellerNotes: form.sellerNotes || undefined,
          }),
        });
        const listingData = await listingRes.json() as { ok?: boolean; id?: number; error?: string; message?: string };
        if (!listingRes.ok || !listingData.id) throw new Error(listingData.error ?? 'Listing submission failed');
        draftListing.current = {
          sellerId: sellerData.id,
          sessionToken: sellerData.sessionToken,
          listingId: listingData.id,
          photosSaved: false,
        };

      }

      const draft = draftListing.current;
      if (photos.length && !draft.photosSaved) {
        const photoRes = await fetch('/api/exchange/listings/photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            listingId: draft.listingId,
            sessionToken: draft.sessionToken,
            attestMediaRights,
            photos: photos.map((p) => ({ filename: p.filename, data: p.data, mimeType: p.mimeType })),
          }),
        });
        if (!photoRes.ok) {
          const failure = await photoRes.json().catch(() => null) as { error?: string } | null;
          throw new Error(failure?.error ?? 'The photo upload could not be confirmed. Retry this saved draft.');
        }
        const receipt = await photoRes.json() as { photoCount?: number; demo?: boolean };
        if (!receipt.demo && receipt.photoCount !== photos.length) {
          throw new Error('The photo receipt was incomplete. Retry this saved draft.');
        }
        draft.photosSaved = true;
      }

      const reviewRes = await fetch('/api/exchange/listings/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: draft.sellerId,
          listingId: draft.listingId,
          sessionToken: draft.sessionToken,
          attestAuthority: form.attestAuthority,
        }),
      });
      if (!reviewRes.ok) {
        const review = await reviewRes.json() as { missing?: string[]; error?: string };
        throw new Error(review.missing?.join(' ') ?? review.error ?? 'Listing could not be submitted for review.');
      }

      setSubmittedRef(`ALT-L-${String(draft.listingId).padStart(4, '0')}`);
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'An error occurred. Please try again.');
    }
  };

  return (
    <>
      <Helmet>
        <title>Seller Registration — Altivelor Exchange</title>
        <meta name="description" content="List your aircraft on Altivelor Exchange. Submit specifications, maintenance records, and authority documentation for verification." />
      </Helmet>

      <main>
        <section className="bg-[hsl(var(--navy))] pt-24 pb-10">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 grid items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <div>
            <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
              {exchange_seller.eyebrow}
            </p>
            <h1 className="text-4xl font-normal text-[hsl(var(--ivory))] mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
              {exchange_seller.heading}
            </h1>
            <div className="h-px w-20 bg-[hsl(var(--gold))] mb-4" />
            <p className="text-sm text-[hsl(var(--ivory)/0.6)] max-w-2xl leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              {exchange_seller.subheading}
            </p>
            </div>
            {HERO_AIRCRAFT && (
              <div className="relative aspect-[16/9] overflow-hidden border border-[hsl(var(--gold)/0.25)]" style={{ borderRadius: '2px' }}>
                <AircraftExteriorMedia aircraft={HERO_AIRCRAFT} />
              </div>
            )}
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
                      {exchange_seller.successHeading}
                    </h2>
                    <p className="text-sm text-[hsl(var(--navy)/0.6)] max-w-md leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      {exchange_seller.successMessage}
                    </p>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSubmit} className="bg-white border border-[hsl(var(--gold)/0.3)] p-6 md:p-8" style={{ borderRadius: '2px' }}>

                    {draftListing.current && <p className="mb-4 text-sm" role="status">
                      Draft {draftListing.current.listingId} is saved. Continue submission in this tab. Saved aircraft details are locked.
                    </p>}
                    <fieldset disabled={status === 'submitting' || Boolean(draftListing.current)}>
                    <section className="mb-8 border-b border-[hsl(var(--gold)/0.4)] pb-5" aria-labelledby="seller-model-start">
                      <h2 id="seller-model-start" className="text-lg font-semibold">Identify the aircraft</h2>
                      <label className="mt-3 block text-sm">Fill in manufacturer and model from the showroom
                        <select className="mt-1 block w-full border border-[hsl(var(--gold))] p-2 text-sm" value={
                          SHOWROOM_AIRCRAFT.find(item => item.manufacturer === form.manufacturer && item.model === form.model)?.id ?? ''
                        } onChange={event => {
                          const aircraft = SHOWROOM_AIRCRAFT.find(item => item.id === event.target.value);
                          if (aircraft) set({ manufacturer: aircraft.manufacturer, model: aircraft.model });
                        }}>
                          <option value="">Choose a model or enter it below</option>
                          {SHOWROOM_AIRCRAFT.map(aircraft => <option key={aircraft.id} value={aircraft.id}>{aircraft.fullName}</option>)}
                        </select>
                      </label>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs">
                        <button type="button" className="min-h-11 underline" onClick={() => {
                          try {
                            localStorage.setItem(MODEL_DRAFT_KEY, JSON.stringify({ manufacturer: form.manufacturer, model: form.model, year: form.year }));
                            setDraftFeedback('Aircraft model and year saved in this browser.');
                          } catch { setDraftFeedback('Browser storage is unavailable.'); }
                        }}>Save model and year</button>
                        <button type="button" className="min-h-11 underline" onClick={() => {
                          try {
                            const draft = JSON.parse(localStorage.getItem(MODEL_DRAFT_KEY) ?? 'null');
                            if (!draft || ![draft.manufacturer, draft.model, draft.year].every(value => typeof value === 'string')) {
                              setDraftFeedback('No saved model draft is available.');
                              return;
                            }
                            set({ manufacturer: draft.manufacturer.slice(0, 100), model: draft.model.slice(0, 100), year: draft.year.slice(0, 4) });
                            setDraftFeedback('Aircraft model and year restored.');
                          } catch { setDraftFeedback('The saved model draft could not be read.'); }
                        }}>Restore model and year</button>
                      </div>
                      <p className="text-xs" role="status">{draftFeedback}</p>
                    </section>

                    <h2 className="mb-4 text-lg font-semibold">Add aircraft information and media</h2>
                    {/* Seller identity */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Seller identity
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="First name" required value={form.firstName} onChange={(v) => set({ firstName: v })} placeholder="James" />
                        <ExchangeFormField label="Last name" required value={form.lastName} onChange={(v) => set({ lastName: v })} placeholder="Harrison" />
                        <ExchangeFormField label="Email address" required type="email" value={form.email} onChange={(v) => set({ email: v })} placeholder="james@example.com" className="md:col-span-2" />
                        <ExchangeFormField label="Phone" type="tel" value={form.phone} onChange={(v) => set({ phone: v })} placeholder="+1 (615) 555-0100" />
                        <ExchangeFormField label="Company / entity" value={form.company} onChange={(v) => set({ company: v })} placeholder="Harrison Capital LLC" />
                        <ExchangeFormField label="Country" value={form.country} onChange={(v) => set({ country: v })} placeholder="United States" />
                        <ExchangeFormField label="Seller role" required type="select" value={form.sellerRole} onChange={(v) => set({ sellerRole: v })} options={SELLER_ROLES} />
                        {form.sellerRole && form.sellerRole !== 'owner' && (
                          <div className="md:col-span-2">
                            <ExchangeFormField
                              label="Authority documentation"
                              type="textarea"
                              value={form.authorityDocumentDescription}
                              onChange={(v) => set({ authorityDocumentDescription: v })}
                              placeholder="Describe the documentation establishing your authority to sell (e.g. power of attorney dated…, trustee appointment under trust…)"
                            />
                            <p className="mt-1 text-[10px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                              {exchange_seller.authorityNote}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Aircraft identity */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Aircraft identity
                      </p>
                      <div className="mb-3 p-3 bg-[hsl(var(--info)/0.06)] border border-[hsl(var(--info)/0.3)]" style={{ borderRadius: '1px' }}>
                        <p className="text-[10px] text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{exchange_seller.msnNote}</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="Manufacturer" required value={form.manufacturer} onChange={(v) => set({ manufacturer: v })} placeholder="Gulfstream" />
                        <ExchangeFormField label="Model" required value={form.model} onChange={(v) => set({ model: v })} placeholder="G500" />
                        <ExchangeFormField label="Year of manufacture" required type="number" value={form.year} onChange={(v) => set({ year: v })} placeholder="2021" />
                        <ExchangeFormField label="Manufacturer serial number (MSN)" required value={form.serialNumber} onChange={(v) => set({ serialNumber: v })} placeholder="e.g. 71234" note="Used to prevent duplicate listings" />
                        <ExchangeFormField label="Registration number" value={form.registrationNumber} onChange={(v) => set({ registrationNumber: v })} placeholder="N123AB" />
                        <ExchangeFormField label="Registration country" value={form.registrationCountry} onChange={(v) => set({ registrationCountry: v })} placeholder="United States" />
                      </div>
                    </div>

                    {/* Pricing */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Pricing
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <ExchangeFormField label="Price on request (do not disclose asking price)" type="checkbox" checked={form.priceOnRequest} onChange={(v) => set({ priceOnRequest: v })} />
                        </div>
                        {!form.priceOnRequest && (
                          <ExchangeFormField label="Asking price" type="number" value={form.askingPrice} onChange={(v) => set({ askingPrice: v })} prefix="$" placeholder="32000000" note="USD" />
                        )}
                      </div>
                    </div>

                    {/* Airframe & maintenance */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Airframe & maintenance
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="Total airframe hours" type="number" value={form.totalAirframeHours} onChange={(v) => set({ totalAirframeHours: v })} suffix="hrs" />
                        <ExchangeFormField label="Total landings" type="number" value={form.totalLandings} onChange={(v) => set({ totalLandings: v })} />
                        <ExchangeFormField label="Engine maintenance program" value={form.engineProgram} onChange={(v) => set({ engineProgram: v })} placeholder="e.g. Rolls-Royce CorporateCare Enhanced" />
                        <ExchangeFormField label="APU maintenance program" value={form.apuProgram} onChange={(v) => set({ apuProgram: v })} placeholder="e.g. Honeywell MSP Gold" />
                        <ExchangeFormField label="Previous owners" type="number" value={form.previousOwners} onChange={(v) => set({ previousOwners: v })} />
                        <div className="md:col-span-2">
                          <ExchangeFormField label="Aircraft has damage history" type="checkbox" checked={form.damageHistory} onChange={(v) => set({ damageHistory: v })} />
                        </div>
                        {form.damageHistory && (
                          <ExchangeFormField label="Damage history notes" type="textarea" value={form.damageHistoryNotes} onChange={(v) => set({ damageHistoryNotes: v })} placeholder="Describe the damage history and repairs" className="md:col-span-2" />
                        )}
                        <ExchangeFormField label="Maintenance records description" type="textarea" value={form.maintenanceRecordsDescription} onChange={(v) => set({ maintenanceRecordsDescription: v })} placeholder="Describe available maintenance records, inspection status, and any upcoming scheduled maintenance" className="md:col-span-2" />
                        <div className="md:col-span-2">
                          <ExchangeFormField label="Original logbooks available" type="checkbox" checked={form.logbooksAvailable} onChange={(v) => set({ logbooksAvailable: v })} />
                        </div>
                        <ExchangeFormField label="Title status" type="textarea" value={form.titleClearDescription} onChange={(v) => set({ titleClearDescription: v })} placeholder="Describe title status, any known liens, encumbrances, or title history" className="md:col-span-2" />
                      </div>
                    </div>

                    {/* Location */}
                    <div className="mb-8">
                      <p className="text-[10px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-5" style={{ fontFamily: 'var(--font-sans)' }}>
                        Location & delivery
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ExchangeFormField label="Current location city" value={form.locationCity} onChange={(v) => set({ locationCity: v })} placeholder="Nashville" />
                        <ExchangeFormField label="Current location country" value={form.locationCountry} onChange={(v) => set({ locationCountry: v })} placeholder="United States" />
                        <ExchangeFormField label="Preferred delivery location" value={form.preferredDeliveryLocation} onChange={(v) => set({ preferredDeliveryLocation: v })} placeholder="e.g. KBNA, KTEB, or negotiable" className="md:col-span-2" />
                      </div>
                    </div>

                    {/* Broker */}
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
                            <ExchangeFormField label="Broker name" required value={form.brokerName} onChange={(v) => set({ brokerName: v })} />
                            <ExchangeFormField label="Broker firm" value={form.brokerFirm} onChange={(v) => set({ brokerFirm: v })} />
                            <ExchangeFormField label="Broker email" type="email" value={form.brokerEmail} onChange={(v) => set({ brokerEmail: v })} />
                            <div className="md:col-span-2">
                              <ExchangeFormField label="I confirm that my broker's compensation arrangement will be disclosed to Altivelor and to any prospective buyer prior to introduction" required type="checkbox" checked={form.brokerCompensationDisclosed} onChange={(v) => set({ brokerCompensationDisclosed: v })} />
                            </div>
                            <ExchangeFormField label="Compensation terms" type="textarea" value={form.brokerCompensationTerms} onChange={(v) => set({ brokerCompensationTerms: v })} className="md:col-span-2" />
                          </>
                        )}
                      </div>
                    </div>

                    {/* Seller notes */}
                    <div className="mb-8">
                      <ExchangeFormField label="Additional seller notes" type="textarea" value={form.sellerNotes} onChange={(v) => set({ sellerNotes: v })} placeholder="Any additional information about the aircraft or the transaction" rows={4} />
                    </div>

                    </fieldset>

                    {/* ── Photo Upload ── */}
                    <fieldset disabled={status === 'submitting' || readingPhotos || Boolean(draftListing.current?.photosSaved)} className="mb-8">
                      <h3
                        className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        Aircraft Photos
                      </h3>
                      <p className="text-[11px] text-[hsl(var(--navy)/0.55)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                        Add up to 10 JPEG, PNG, or WebP aircraft photos, with a 10 MB combined limit. Use images you have permission to share and keep private records in the transaction room.
                      </p>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={photos.length >= 10}
                        className="w-full flex flex-col items-center justify-center gap-2 py-8 border border-dashed border-[hsl(var(--gold)/0.5)] bg-[hsl(var(--ivory-dim)/0.4)] hover:bg-[hsl(var(--ivory-dim)/0.7)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        style={{ borderRadius: '2px' }}
                      >
                        <Upload className="w-5 h-5 text-[hsl(var(--gold))]" />
                        <span className="text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>
                          {photos.length >= 10 ? 'Maximum photos reached' : 'Click to select photos'}
                        </span>
                        <span className="text-[10px] text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                          {photos.length}/10 selected
                        </span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        aria-label="Select aircraft photos"
                        className="hidden"
                        onChange={(event) => { void handlePhotoSelect(event); }}
                      />

                      {photoError && (
                        <p className="mt-2 text-[11px] text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>
                          {photoError}
                        </p>
                      )}

                      {photos.length > 0 && (
                        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                          {photos.map((photo) => (
                            <div key={photo.id} className="relative group aspect-square bg-[hsl(var(--muted))]" style={{ borderRadius: '2px', overflow: 'hidden' }}>
                              <img
                                src={photo.previewUrl}
                                alt={photo.filename}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors pointer-events-none" />
                              <button
                                type="button"
                                onClick={() => removePhoto(photo.id)}
                                className="absolute top-1 right-1 w-5 h-5 bg-black/60 hover:bg-black/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                style={{ borderRadius: '50%' }}
                                aria-label={`Remove ${photo.filename}`}
                              >
                                <X className="w-3 h-3 text-white" />
                              </button>
                              <div className="absolute bottom-0 left-0 right-0 px-1.5 py-1 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                <p className="text-[9px] text-white truncate" style={{ fontFamily: 'var(--font-sans)' }}>
                                  {Math.max(1, Math.round(photo.sizeBytes / 1024))} KB
                                </p>
                              </div>
                            </div>
                          ))}
                          {photos.length < 10 && (
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="aspect-square flex flex-col items-center justify-center gap-1 border border-dashed border-[hsl(var(--gold)/0.4)] bg-[hsl(var(--ivory-dim)/0.3)] hover:bg-[hsl(var(--ivory-dim)/0.6)] transition-colors"
                              style={{ borderRadius: '2px' }}
                            >
                              <Image className="w-4 h-4 text-[hsl(var(--gold)/0.6)]" />
                              <span className="text-[9px] text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>Add more</span>
                            </button>
                          )}
                        </div>
                      )}
                      {photos.length > 0 && (
                        <label className="mt-4 flex items-start gap-2 text-sm">
                          <input type="checkbox" required checked={attestMediaRights}
                            onChange={(event) => setAttestMediaRights(event.target.checked)} />
                          I have permission to share these aircraft photos for review.
                        </label>
                      )}
                    </fieldset>

                    <section className="mb-4 border-t border-[hsl(var(--gold)/0.4)] pt-4" aria-label="Review listing">
                      <h2 className="text-lg font-semibold">Review and submit</h2>
                      <p className="mt-2 text-sm break-words">{[form.year, form.manufacturer, form.model].filter(Boolean).join(' ') || 'Aircraft identification pending'} · {photos.length} photo{photos.length === 1 ? '' : 's'}</p>
                      <p className="text-xs">Submission sends the listing to private review.</p>
                    </section>
                    {/* Disclaimer */}
                    <div className="mb-4 flex items-start gap-3">
                      <input
                        id="attest-authority"
                        type="checkbox"
                        required
                        checked={form.attestAuthority}
                        onChange={(e) => set({ attestAuthority: e.target.checked })}
                        className="mt-0.5 h-4 w-4 accent-[hsl(var(--navy))]"
                      />
                      <label htmlFor="attest-authority" className="text-xs leading-relaxed text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        I attest that I am the registered owner or hold written authority to offer this aircraft for sale, and I can provide evidence of that authority for review. The listing stays private and unverified until Altivelor confirms aircraft identity and authority.
                      </label>
                    </div>

                    <div className="mb-6 p-4 bg-[hsl(var(--warning)/0.06)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
                        <p className="text-[10px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                          {exchange_seller.verificationNote}
                        </p>
                      </div>
                    </div>

                    {status === 'error' && (
                      <div role="alert" className="mb-4 p-3 bg-[hsl(var(--destructive)/0.08)] border border-[hsl(var(--destructive)/0.3)]" style={{ borderRadius: '1px' }}>
                        <p className="text-xs text-[hsl(var(--destructive))]" style={{ fontFamily: 'var(--font-sans)' }}>{errorMsg}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={status === 'submitting' || readingPhotos}
                      className="w-full py-3.5 bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] text-[10px] tracking-[0.2em] uppercase hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
                      style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                    >
                      {status === 'submitting' ? 'Submitting…' : exchange_seller.submitLabel}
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
                      Seller verification
                    </p>
                  </div>
                  {[
                    'Identity documentation review',
                    'Authority to sell verification',
                    'Aircraft information verification',
                    'No buyer introductions before approval',
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2 py-2 border-b border-[hsl(var(--gold)/0.1)] last:border-0">
                      <div className="w-1 h-1 bg-[hsl(var(--gold))] rounded-full mt-1.5 flex-shrink-0" />
                      <p className="text-xs text-[hsl(var(--ivory)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{item}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-[hsl(var(--gold)/0.3)] p-5" style={{ borderRadius: '2px' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <Lock className="w-4 h-4 text-[hsl(var(--navy)/0.4)]" />
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                      Seller controls
                    </p>
                  </div>
                  {[
                    'You approve every buyer introduction',
                    'Buyer identity reviewed before approval',
                    'You control access to aircraft documentation',
                    'You may withdraw the listing at any time',
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2 py-2 border-b border-[hsl(var(--gold)/0.15)] last:border-0">
                      <div className="w-1 h-1 bg-[hsl(var(--navy)/0.3)] rounded-full mt-1.5 flex-shrink-0" />
                      <p className="text-xs text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{item}</p>
                    </div>
                  ))}
                </div>

                <div className="p-4 bg-[hsl(var(--warning)/0.06)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
                  <p className="text-[10px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                    {exchange_seller.brokerDisclosureNote}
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
