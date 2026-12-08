import { useEffect, useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import PrivateListingReview from './private-listing-review';

interface ViewingRequest {
  request_id: string;
  aircraft_id: string;
  submitted_by: string;
  contact_name: string;
  email: string;
  preferred_date: string | null;
  received_at: string;
}

type Inbox = { status: 'loading' | 'denied' | 'failed' } |
  { status: 'ready'; requests: ViewingRequest[] };

const aircraftNames = new Map(SHOWROOM_AIRCRAFT.map(({ id, fullName }) => [id, fullName]));
const receivedDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });

export default function PrivateViewingInbox() {
  const [attempt, setAttempt] = useState(0);
  const [inbox, setInbox] = useState<Inbox>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/private-viewings', { signal: controller.signal, cache: 'no-store' }).then(async (response) => {
      if (controller.signal.aborted) return;
      if (response.status === 401 || response.status === 403) {
        setInbox({ status: 'denied' });
        return;
      }
      if (!response.ok) throw new Error('Inbox unavailable');
      const { requests } = await response.json() as { requests: ViewingRequest[] };
      if (!controller.signal.aborted) setInbox({ status: 'ready', requests });
    }).catch(() => {
      if (!controller.signal.aborted) setInbox({ status: 'failed' });
    });
    return () => controller.abort();
  }, [attempt]);

  function refresh() {
    setInbox({ status: 'loading' });
    setAttempt((previous) => previous + 1);
  }

  return (
    <main className="min-h-screen bg-[hsl(var(--navy-deep))] px-6 py-28 text-[hsl(var(--ivory))]">
      <Helmet>
        <title>Private viewing requests | Altivelor</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[hsl(var(--gold)/0.3)] pb-5">
          <h1 className="font-heading text-3xl sm:text-4xl">Private viewing requests</h1>
          {inbox.status !== 'denied' && (
            <button type="button" disabled={inbox.status === 'loading'} onClick={refresh}
              className="border border-[hsl(var(--gold))] px-4 py-2 text-sm text-[hsl(var(--gold))] disabled:opacity-45">
              {inbox.status === 'failed' ? 'Retry' : 'Refresh'}
            </button>
          )}
        </div>
        <div aria-live="polite">
          {inbox.status === 'loading' && <p>Loading viewing requests…</p>}
          {inbox.status === 'denied' && <p>Sign in as an authorized staging reviewer to see these requests.</p>}
          {inbox.status === 'failed' && <p>The inbox is temporarily unavailable.</p>}
          {inbox.status === 'ready' && inbox.requests.length === 0 && <p>No viewing requests have been received.</p>}
        </div>
        {inbox.status === 'ready' && inbox.requests.length > 0 && (
          <ul aria-label="Received requests" className="grid gap-4 md:grid-cols-2">
            {inbox.requests.map((request) => (
              <li key={`${request.submitted_by}:${request.request_id}`} className="min-w-0 border border-white/15 p-5">
                <h2 className="font-heading text-xl">{aircraftNames.get(request.aircraft_id) ?? request.aircraft_id}</h2>
                <dl className="mt-4 grid gap-3 text-sm">
                  {[
                    ['Contact', request.contact_name],
                    ['Email', request.email],
                    ['Preferred date', request.preferred_date?.slice(0, 10) ?? 'Flexible'],
                    ['Received (UTC)', receivedDate.format(new Date(request.received_at))],
                    ['Reference', request.request_id],
                  ].map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
                      <dt className="text-white/65">{label}</dt>
                      <dd className="break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
        {inbox.status === 'ready' && <PrivateListingReview />}
      </div>
    </main>
  );
}
