import { useEffect, useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { metricsAwaitingSources, readinessMetrics, type CommercialSnapshot } from '@/lib/commercial-readiness';

type Report =
  | { status: 'loading' | 'signed-out' | 'denied' | 'unavailable' }
  | { status: 'ready'; snapshot: CommercialSnapshot };

const counts = new Intl.NumberFormat('en-US');
const timestamps = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC',
});

export default function CommercialReadiness() {
  const [attempt, setAttempt] = useState(0);
  const [report, setReport] = useState<Report>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/admin/commercial-readiness', {
          cache: 'no-store', signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) return setReport({ status: 'signed-out' });
        if (response.status === 403) return setReport({ status: 'denied' });
        if (!response.ok) return setReport({ status: 'unavailable' });
        const snapshot: CommercialSnapshot = await response.json();
        if (!controller.signal.aborted) setReport({ status: 'ready', snapshot });
      } catch {
        if (!controller.signal.aborted) setReport({ status: 'unavailable' });
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  return (
    <main className="min-h-screen bg-[hsl(var(--navy))] px-5 py-12 text-[hsl(var(--ivory))] sm:px-8 lg:py-16">
      <Helmet>
        <title>Commercial readiness · Altivelor</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="mx-auto max-w-5xl">
        <header className="border-b border-white/20 pb-6">
          <h1 className="font-heading text-4xl sm:text-5xl">Commercial readiness</h1>
          <p className="mt-3 max-w-2xl text-sm text-white/75">Exchange verification and intake, with the evidence needed to measure commercial performance.</p>
        </header>
        <div aria-live="polite" className="mt-6 text-sm text-white/80">
          {report.status === 'loading' && <p>Loading the exchange snapshot…</p>}
          {report.status === 'signed-out' && <p><Link className="underline" to="/client-login">Sign in</Link> with an administrator account to view the snapshot.</p>}
          {report.status === 'denied' && <p>Administrator access is required.</p>}
          {report.status === 'unavailable' && <p>The exchange snapshot is temporarily unavailable.</p>}
          {report.status === 'ready' && <p>Observed {timestamps.format(new Date(report.snapshot.observedAt))} UTC. Administrative record counts may include test data.</p>}
        </div>
        {(report.status === 'ready' || report.status === 'unavailable') && (
          <button type="button" className="mt-4 min-h-11 border border-white/40 px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4" onClick={() => {
            setReport({ status: 'loading' });
            setAttempt((current) => current + 1);
          }}>
            {report.status === 'ready' ? 'Refresh snapshot' : 'Retry'}
          </button>
        )}
        {report.status === 'ready' && (
          <>
            <section aria-labelledby="exchange-metrics" className="mt-8">
              <h2 id="exchange-metrics" className="font-heading text-2xl">Exchange snapshot</h2>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {readinessMetrics.map(({ label, key, definition }) => (
                  <div key={key} className="border border-white/20 p-4">
                    <dt className="text-sm font-medium">{label}</dt>
                    <dd className="my-2 font-heading text-4xl tabular-nums">{counts.format(report.snapshot[key])}</dd>
                    <dd className="text-sm text-white/75">{definition}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section aria-labelledby="source-gaps" className="mt-8">
              <h2 id="source-gaps" className="font-heading text-2xl">Commercial metrics awaiting sources</h2>
              <dl className="mt-3 divide-y divide-white/15 border-y border-white/20 text-sm">
                {metricsAwaitingSources.map(([label, source]) => (
                  <div key={label} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr]">
                    <dt className="font-medium">{label}</dt>
                    <dd className="text-white/75">{source}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
