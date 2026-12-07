import { useEffect, useState, type FormEvent } from 'react';

const endpoint = '/api/private-review/listings';
const actionLabels = {
  evidence_requested: 'Evidence requested',
  scope_reviewed: 'Scope reviewed',
};

interface Listing {
  id: number;
  manufacturer: string;
  model: string;
  seller_role: string;
  review_action: keyof typeof actionLabels | null;
  review_note: string | null;
}

function ListingReview({ listing }: { listing: Listing }) {
  const [latest, setLatest] = useState({ action: listing.review_action, note: listing.review_note });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const action = fields.get('action') as keyof typeof actionLabels;
    const note = String(fields.get('note') ?? '').trim();
    setSaving(true);
    setStatus('');
    try {
      const response = await fetch(`${endpoint}/${listing.id}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, note }),
      });
      if (response.status !== 201) throw new Error('Review unavailable');
      setLatest({ action, note });
      form.reset();
      setStatus('Review recorded.');
    } catch {
      setStatus('Could not confirm the save. Reload the page to check the latest review.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="min-w-0 border border-white/15 p-5">
      <h3 className="font-heading text-xl">{listing.manufacturer} {listing.model}</h3>
      <p className="mt-1 text-sm capitalize text-white/65">ALT-L-{listing.id} · {listing.seller_role}</p>
      {latest.action && <p data-testid="latest-listing-review" className="mt-4 break-words text-sm">{actionLabels[latest.action]} · {latest.note}</p>}
      <form onSubmit={save} className="mt-4 grid gap-3 text-sm">
        <label className="grid gap-1">
          Review action
          <select name="action" className="border border-white/25 bg-[hsl(var(--navy-deep))] p-2">
            <option value="evidence_requested">Request evidence</option>
            <option value="scope_reviewed">Record scope reviewed</option>
          </select>
        </label>
        <label className="grid gap-1">
          Private review note
          <textarea name="note" required maxLength={1000} rows={3}
            className="border border-white/25 bg-[hsl(var(--navy-deep))] p-2" />
        </label>
        <button disabled={saving} type="submit"
          className="justify-self-start border border-[hsl(var(--gold))] px-4 py-2 text-[hsl(var(--gold))] disabled:opacity-45">
          {saving ? 'Saving…' : 'Save review'}
        </button>
        <p role="status">{status}</p>
      </form>
    </li>
  );
}

export default function PrivateListingReview() {
  const [listings, setListings] = useState<Listing[]>();
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Queue unavailable');
        const data = await response.json() as { listings: Listing[] };
        if (!controller.signal.aborted) setListings(data.listings);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="mt-12 border-t border-white/15 pt-6" aria-labelledby="listing-review-title">
      <h2 id="listing-review-title" className="font-heading text-3xl">Aircraft listing review</h2>
      <p className="mb-5 mt-2 text-sm text-white/65">Actions stay in the private review log. Listings stay pending.</p>
      {!listings && <p role="status">{error ? 'The listing queue is temporarily unavailable.' : 'Loading listings…'}</p>}
      {listings?.length === 0 && <p>No listings are pending review.</p>}
      {listings && listings.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {listings.map((listing) => <ListingReview key={listing.id} listing={listing} />)}
        </ul>
      )}
    </section>
  );
}
