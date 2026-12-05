import { useState } from 'react';
import { X } from 'lucide-react';
import { type Aircraft } from '@/lib/aircraft-types';

interface Props {
  aircraft: Aircraft;
  inquiryType: 'dossier' | 'viewing' | 'ownership_calc' | 'connect_seller' | 'general';
  onClose: () => void;
}

const INQUIRY_LABELS: Record<Props['inquiryType'], string> = {
  dossier: 'Request Aircraft Dossier',
  viewing: 'Schedule Private Viewing',
  ownership_calc: 'Calculate Ownership Cost',
  connect_seller: 'Connect With Seller',
  general: 'General Enquiry',
};

export default function InquiryModal({ aircraft, inquiryType, onClose }: Props) {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', company: '', message: '', preferredContactMethod: 'email' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    if (aircraft.syntheticDemo) {
      setSubmitted(true);
      setSubmitting(false);
      return;
    }
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, aircraftId: aircraft.id, inquiryType }),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error || 'Submission failed');
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div
        className="relative w-full max-w-lg bg-white max-h-[90vh] overflow-y-auto"
        style={{ borderRadius: '2px' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[hsl(var(--gold)/0.3)]">
          <div>
            <p className="text-[9px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
              {INQUIRY_LABELS[inquiryType]}
            </p>
            <h3 className="text-lg font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>
              {aircraft.manufacturer} {aircraft.model} · {aircraft.year}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-[hsl(var(--navy)/0.4)] hover:text-[hsl(var(--navy))] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="px-6 py-10 text-center">
            <div className="w-12 h-12 rounded-full bg-[hsl(var(--gold)/0.2)] flex items-center justify-center mx-auto mb-4">
              <span className="text-[hsl(var(--gold))] text-xl">✓</span>
            </div>
            <h4 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
              Enquiry Received
            </h4>
            <p className="text-sm text-[hsl(var(--navy)/0.6)] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
              {aircraft.syntheticDemo
                ? 'Demonstration only: this synthetic listing sends nothing and stores nothing. In production, the Altivelor team responds within one business day.'
                : 'A member of the Altivelor team will be in touch within one business day.'}
            </p>
            <button
              onClick={onClose}
              className="px-6 py-2.5 text-xs tracking-[0.2em] uppercase bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 py-5">
            {aircraft.syntheticDemo && (
              <p className="mb-3 border border-[hsl(var(--gold)/0.5)] bg-[hsl(var(--ivory))] px-3 py-2 text-[11px] text-[hsl(var(--navy)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>
                Synthetic demonstration listing. Nothing you enter is sent or stored; please use fictional details.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <FormField label="First Name *" value={form.firstName} onChange={v => set('firstName', v)} required />
              <FormField label="Last Name *" value={form.lastName} onChange={v => set('lastName', v)} required />
            </div>
            <FormField label="Email Address *" type="email" value={form.email} onChange={v => set('email', v)} required className="mb-3" />
            <div className="grid grid-cols-2 gap-3 mb-3">
              <FormField label="Phone" type="tel" value={form.phone} onChange={v => set('phone', v)} />
              <FormField label="Company / Organisation" value={form.company} onChange={v => set('company', v)} />
            </div>
            <div className="mb-3">
              <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                Preferred Contact Method
              </label>
              <select
                value={form.preferredContactMethod}
                onChange={e => set('preferredContactMethod', e.target.value)}
                className="w-full px-3 py-2.5 text-xs border border-[hsl(var(--gold)/0.4)] text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                <option value="email">Email</option>
                <option value="phone">Phone</option>
                <option value="either">Either</option>
              </select>
            </div>
            <div className="mb-4">
              <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                Message
              </label>
              <textarea
                value={form.message}
                onChange={e => set('message', e.target.value)}
                rows={3}
                className="w-full px-3 py-2.5 text-xs border border-[hsl(var(--gold)/0.4)] text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))] resize-none"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                placeholder="Any additional context or requirements..."
              />
            </div>

            {error && (
              <p className="mb-3 text-xs text-red-600" style={{ fontFamily: 'var(--font-sans)' }}>{error}</p>
            )}

            <p className="text-[9px] text-[hsl(var(--navy)/0.4)] mb-4 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              Altivelor is a demonstration platform. Enquiries are collected for platform testing purposes only and do not constitute a real transaction or binding commitment.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 text-xs tracking-[0.2em] uppercase font-medium bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200 disabled:opacity-50"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {submitting ? 'Submitting…' : 'Submit Enquiry'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function FormField({ label, value, onChange, type = 'text', required = false, className = '' }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--navy)/0.5)] mb-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        required={required}
        className="w-full px-3 py-2.5 text-xs border border-[hsl(var(--gold)/0.4)] text-[hsl(var(--navy))] focus:outline-none focus:border-[hsl(var(--navy))]"
        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
      />
    </div>
  );
}
