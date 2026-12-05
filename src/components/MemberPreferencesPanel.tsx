import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Check, LoaderCircle, Plane, Route } from 'lucide-react';

type Preferences = {
  homeAirportIata: string | null;
  distanceUnits: 'imperial' | 'metric';
  serviceUpdatesEnabled: boolean;
  monthlyDigestEnabled: boolean;
  lifecycleRemindersEnabled: boolean;
};

const DEFAULT_PREFERENCES: Preferences = {
  homeAirportIata: null,
  distanceUnits: 'imperial',
  serviceUpdatesEnabled: false,
  monthlyDigestEnabled: false,
  lifecycleRemindersEnabled: false,
};

export default function MemberPreferencesPanel({ displayName }: { displayName: string }) {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/member/preferences', {
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Member settings could not be loaded.');
        const body = await response.json() as { preferences: Preferences };
        setPreferences({ ...DEFAULT_PREFERENCES, ...body.preferences });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'Member settings could not be loaded.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const response = await fetch('/api/member/preferences', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      });
      const body = await response.json() as { preferences?: Preferences; error?: string };
      if (!response.ok || !body.preferences) throw new Error(body.error ?? 'Member settings could not be saved.');
      setPreferences({ ...DEFAULT_PREFERENCES, ...body.preferences });
      setMessage('Your preferences are saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Member settings could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function exportMemberData() {
    setExporting(true);
    setError('');
    try {
      const response = await fetch('/api/member/preferences', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!response.ok) throw new Error('Your member data could not be exported.');
      const data = await response.json();
      const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(file);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'altivelor-member-data.json';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your member data could not be exported.');
    } finally {
      setExporting(false);
    }
  }

  async function deleteMemberData() {
    if (!window.confirm('Delete your saved member preferences and consent history? This does not delete your sign-in account.')) return;
    setDeleting(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/member/preferences', {
        method: 'DELETE',
        credentials: 'include',
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error ?? 'Member data could not be deleted.');
      setPreferences(DEFAULT_PREFERENCES);
      setMessage('Saved member preferences and consent history were deleted.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Member data could not be deleted.');
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <div className="flex items-center gap-3 py-12 text-sm text-[hsl(var(--muted-foreground))]" role="status">
      <LoaderCircle className="h-4 w-4 animate-spin" /> Loading your private workspace
    </div>;
  }

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-2 border-b border-[hsl(var(--border))] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--gold))]">Member workspace</p>
          <h2 className="text-2xl font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>
            Welcome, {displayName}
          </h2>
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">Your settings are private to this signed-in account.</p>
        </div>
        <Link to="/mission-studio" className="inline-flex items-center gap-2 text-sm text-[hsl(var(--navy))] hover:text-[hsl(var(--gold))]">
          Plan a mission <Route className="h-4 w-4" />
        </Link>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
        <form onSubmit={savePreferences} className="space-y-7">
          <section aria-labelledby="member-profile-heading">
            <h3 id="member-profile-heading" className="mb-4 text-lg text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Travel preferences</h3>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="member-home-airport" className="mb-2 block text-xs font-medium text-[hsl(var(--navy))]">Home airport (IATA)</label>
                <input
                  id="member-home-airport"
                  value={preferences.homeAirportIata ?? ''}
                  onChange={(event) => setPreferences((current) => ({ ...current, homeAirportIata: event.target.value || null }))}
                  maxLength={3}
                  autoCapitalize="characters"
                  placeholder="e.g. JFK"
                  className="h-11 w-full border border-[hsl(var(--border))] bg-white px-3 text-sm uppercase text-[hsl(var(--navy))] outline-none focus:border-[hsl(var(--gold))]"
                />
                <p className="mt-1.5 text-xs text-[hsl(var(--muted-foreground))]">Saved privately as a preference. It does not select an airport or change mission calculations.</p>
              </div>
              <div>
                <label htmlFor="member-distance-units" className="mb-2 block text-xs font-medium text-[hsl(var(--navy))]">Distance units</label>
                <select
                  id="member-distance-units"
                  value={preferences.distanceUnits}
                  onChange={(event) => setPreferences((current) => ({ ...current, distanceUnits: event.target.value as Preferences['distanceUnits'] }))}
                  className="h-11 w-full border border-[hsl(var(--border))] bg-white px-3 text-sm text-[hsl(var(--navy))] outline-none focus:border-[hsl(var(--gold))]"
                >
                  <option value="imperial">Nautical miles and feet</option>
                  <option value="metric">Kilometres and metres</option>
                </select>
              </div>
            </div>
          </section>

          <section aria-labelledby="member-consent-heading" className="border-t border-[hsl(var(--border))] pt-6">
            <h3 id="member-consent-heading" className="mb-1 text-lg text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Optional communications</h3>
            <p className="mb-4 text-xs leading-relaxed text-[hsl(var(--muted-foreground))]">All choices start off. You can change them here at any time; every change is recorded for your consent history.</p>
            <div className="space-y-3">
              {([
                ['serviceUpdatesEnabled', 'Service request updates', 'Updates about a service request you initiate.'],
                ['lifecycleRemindersEnabled', 'Lifecycle reminders', 'Reminders for dates you enter. No maintenance schedule is inferred.'],
                ['monthlyDigestEnabled', 'Monthly owner digest', 'A monthly summary of your saved workspace activity.'],
              ] as const).map(([field, label, description]) => (
                <label key={field} className="flex cursor-pointer items-start gap-3 border border-[hsl(var(--border))] bg-white p-3.5">
                  <input
                    type="checkbox"
                    checked={preferences[field]}
                    onChange={(event) => setPreferences((current) => ({ ...current, [field]: event.target.checked }))}
                    className="mt-0.5 h-4 w-4 accent-[hsl(var(--navy))]"
                  />
                  <span>
                    <span className="block text-sm font-medium text-[hsl(var(--navy))]">{label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-[hsl(var(--muted-foreground))]">{description}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="flex items-center gap-2 text-sm text-green-800"><Check className="h-4 w-4" />{message}</p>}
          <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center bg-[hsl(var(--navy))] px-5 text-sm font-medium text-white transition-colors hover:bg-[hsl(var(--navy)/0.88)] disabled:cursor-wait disabled:opacity-60">
            {saving ? 'Saving preferences…' : 'Save preferences'}
          </button>
          <div className="flex flex-wrap gap-4 border-t border-[hsl(var(--border))] pt-5">
            <button type="button" disabled={exporting || deleting} onClick={exportMemberData} className="min-h-10 text-xs font-medium text-[hsl(var(--navy))] underline decoration-[hsl(var(--gold))] underline-offset-4 disabled:opacity-50">
              {exporting ? 'Preparing export…' : 'Export my member data'}
            </button>
            <button type="button" disabled={exporting || deleting} onClick={deleteMemberData} className="min-h-10 text-xs text-red-800 underline underline-offset-4 disabled:opacity-50">
              {deleting ? 'Deleting…' : 'Delete saved preferences'}
            </button>
          </div>
        </form>

        <aside className="space-y-4" aria-label="Workspace status">
          <div className="border border-[hsl(var(--border))] bg-white p-5">
            <div className="mb-3 flex items-center gap-3 text-[hsl(var(--navy))]"><Plane className="h-4 w-4 text-[hsl(var(--gold))]" /><h3 className="text-sm font-medium">Aircraft portfolio</h3></div>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">No aircraft are linked to this account.</p>
            <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">Aircraft ownership is never inferred from browsing or mission activity.</p>
          </div>
          <div className="border border-[hsl(var(--border))] bg-white p-5">
            <div className="mb-3 flex items-center gap-3 text-[hsl(var(--navy))]"><Route className="h-4 w-4 text-[hsl(var(--gold))]" /><h3 className="text-sm font-medium">Saved missions</h3></div>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">No mission profiles are saved to this account.</p>
            <Link to="/mission-studio" className="mt-3 inline-flex text-xs font-medium text-[hsl(var(--navy))] underline decoration-[hsl(var(--gold))] underline-offset-4">Open Mission Studio</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
