import { useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';

type SpecificationStatus = 'verified' | 'pending' | 'disputed' | 'rejected' | 'missing';

interface DashboardData {
  summary: Record<SpecificationStatus, number> & {
    totalRequiredFields: number;
    completionRate: number;
  };
  variants: Array<{
    manufacturer: string;
    model: string;
    variant: string;
    fields: Array<{ fieldKey: string; status: SpecificationStatus }>;
  }>;
}

const STATUS_LABELS: Record<SpecificationStatus, string> = {
  verified: 'Verified',
  pending: 'Pending review',
  disputed: 'Disputed',
  rejected: 'Rejected',
  missing: 'Missing',
};

const STATUS_STYLES: Record<SpecificationStatus, string> = {
  verified: 'text-[hsl(var(--success))]',
  pending: 'text-[hsl(var(--warning))]',
  disputed: 'text-[hsl(var(--destructive))]',
  rejected: 'text-[hsl(var(--destructive))]',
  missing: 'text-[hsl(var(--ivory)/0.55)]',
};

export default function AviationCompletenessPage() {
  const [adminKey, setAdminKey] = useState('');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/aviation/completeness', {
        headers: { 'X-Admin-Key': adminKey },
      });
      if (!response.ok) {
        throw new Error(`Request failed (${response.status}).`);
      }
      setDashboard(await response.json() as DashboardData);
    } catch (loadError) {
      setDashboard(null);
      setError(loadError instanceof Error ? loadError.message : 'Dashboard request failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Aircraft Data Completeness — Altivelor Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="min-h-screen bg-[hsl(var(--navy))] px-6 py-10 text-[hsl(var(--ivory))] lg:px-12">
        <div className="mx-auto max-w-6xl">
          <p className="mb-2 text-[9px] uppercase tracking-[0.25em] text-[hsl(var(--gold)/0.7)]">
            Altivelor · Internal intelligence
          </p>
          <h1 className="text-3xl font-normal" style={{ fontFamily: 'var(--font-heading)' }}>
            Aircraft Data Completeness
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[hsl(var(--ivory)/0.6)]">
            Field-level coverage for catalog requirements. Only source-backed technical specifications appear here.
          </p>

          <form
            className="mt-8 flex flex-wrap items-end gap-3 border-y border-[hsl(var(--gold)/0.2)] py-5"
            onSubmit={(event) => {
              event.preventDefault();
              void loadDashboard();
            }}
          >
            <label className="grid gap-2 text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--ivory)/0.6)]">
              Admin API key
              <input
                type="password"
                autoComplete="new-password"
                value={adminKey}
                onChange={(event) => setAdminKey(event.target.value)}
                className="w-80 max-w-full border border-[hsl(var(--gold)/0.25)] bg-white/5 px-3 py-2 text-sm normal-case tracking-normal text-[hsl(var(--ivory))]"
                required
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="border border-[hsl(var(--gold)/0.5)] px-5 py-2 text-xs uppercase tracking-[0.15em] text-[hsl(var(--gold))] transition-colors hover:bg-[hsl(var(--gold)/0.1)] disabled:opacity-50"
            >
              {loading ? 'Loading…' : 'Load report'}
            </button>
          </form>

          {error && <p role="alert" className="mt-5 text-sm text-[hsl(var(--destructive))]">{error}</p>}

          {dashboard && (
            <section aria-live="polite" className="mt-8">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                {(['verified', 'pending', 'disputed', 'rejected', 'missing'] as const).map((status) => (
                  <article key={status} className="border border-[hsl(var(--gold)/0.18)] p-4">
                    <p className="text-[9px] uppercase tracking-[0.12em] text-[hsl(var(--ivory)/0.5)]">
                      {STATUS_LABELS[status]}
                    </p>
                    <p className={`mt-2 text-3xl font-light ${STATUS_STYLES[status]}`}>
                      {dashboard.summary[status]}
                    </p>
                  </article>
                ))}
                <article className="border border-[hsl(var(--gold)/0.18)] p-4">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-[hsl(var(--ivory)/0.5)]">
                    Verified coverage
                  </p>
                  <p className="mt-2 text-3xl font-light text-[hsl(var(--gold))]">
                    {dashboard.summary.completionRate}%
                  </p>
                  <p className="mt-1 text-[10px] text-[hsl(var(--ivory)/0.4)]">
                    of {dashboard.summary.totalRequiredFields} required fields
                  </p>
                </article>
              </div>

              <div className="mt-8 overflow-x-auto border border-[hsl(var(--gold)/0.18)]">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                  <thead className="border-b border-[hsl(var(--gold)/0.18)] text-[9px] uppercase tracking-[0.12em] text-[hsl(var(--ivory)/0.5)]">
                    <tr>
                      <th className="px-4 py-3">Manufacturer / model</th>
                      <th className="px-4 py-3">Required field</th>
                      <th className="px-4 py-3">Source status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.variants.flatMap((variant) => variant.fields.map((field) => (
                      <tr
                        key={`${variant.manufacturer}-${variant.model}-${variant.variant}-${field.fieldKey}`}
                        className="border-b border-[hsl(var(--gold)/0.08)] last:border-0"
                      >
                        <td className="px-4 py-3">
                          {variant.manufacturer} {variant.model} <span className="text-[hsl(var(--ivory)/0.5)]">{variant.variant}</span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[10px]">{field.fieldKey}</td>
                        <td className={`px-4 py-3 ${STATUS_STYLES[field.status]}`}>
                          {STATUS_LABELS[field.status]}
                        </td>
                      </tr>
                    )))}
                    {dashboard.variants.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-[hsl(var(--ivory)/0.5)]">
                          No required specification fields are configured. Import a sourced catalog batch to begin tracking.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
