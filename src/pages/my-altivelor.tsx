import { my_altivelor } from 'virtual:content';
/**
 * My Altivelor — Authenticated owner dashboard entry point.
 *
 * This page was present before the project rollback. It provides the
 * authenticated client portal for aircraft owners, buyers, and advisors.
 *
 * Authentication: BetterAuth v1.6.15 email/password.
 * The BetterAuth tables must be confirmed present in the production DB
 * before real sign-in is enabled (see known issues in project memory).
 *
 * This page shows a sign-in prompt when unauthenticated and the dashboard
 * overview when authenticated. Full dashboard sections are accessible
 * after sign-in.
 */

import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import MemberPreferencesPanel from '@/components/MemberPreferencesPanel';
import { useSession } from '@/lib/auth/auth-client';
import {
  Plane, BarChart2, FileText, Users, Shield,
  ArrowRight, Lock, ChevronRight,
} from 'lucide-react';

// ─── Dashboard section definitions ───────────────────────────────────────────

const DASHBOARD_SECTIONSMeta = [
  {
    icon: Plane
  },
  {
    icon: BarChart2
  },
  {
    icon: FileText
  },
  {
    icon: Users
  },
  {
    icon: Shield
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function MyAltivelorPage() {
  const { user, isAuthenticated, isPending } = useSession();

  return (
    <>
      <Helmet>
        <title>My Altivelor — Private Client Portal | Altivelor</title>
        <meta
          name="description"
          content="Altivelor private client portal. Manage your aircraft portfolio, fleet analytics, documents, and team access."
        />
        <meta name="robots" content="noindex, nofollow" />
        <meta property="og:title" content="My Altivelor — Private Client Portal" />
        <meta property="og:type" content="website" />
      </Helmet>
      <main>
        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="bg-[hsl(var(--navy))] text-white py-16 md:py-20">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center gap-2 mb-4">
              <Lock className="w-4 h-4 text-[hsl(var(--gold))]" />
              <span className="text-xs text-[hsl(var(--gold))] tracking-widest uppercase">Private Client Portal</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-normal mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
              My Altivelor
            </h1>
            <p className="text-white/60 text-sm max-w-xl">
              Your private workspace for aircraft ownership management, fleet analytics, and confidential transaction support.
            </p>
          </div>
        </section>

        {/* ── Authentication notice ─────────────────────────────────────── */}
        <section className="py-10 bg-[hsl(var(--ivory))]">
          <div className="max-w-5xl mx-auto px-6">

            {isPending ? (
              <div role="status" className="py-12 text-sm text-[hsl(var(--muted-foreground))]">Checking your private account session…</div>
            ) : isAuthenticated && user ? (
              <>
                {import.meta.env.VITE_PRIVATE_VIEWING_STAGE === 'true' && (
                  <section aria-labelledby="reserve-benefits" className="mb-8 border border-[hsl(var(--gold)/0.4)] bg-white p-5">
                    <h2 id="reserve-benefits" className="text-xl text-[hsl(var(--navy))]">Altivelor One · Reserve introductions</h2>
                    <p className="mt-2 text-sm text-[hsl(var(--navy)/0.75)]">Explore the sandbox introduction for the prospective THIRDHOME relationship.</p>
                    <Link to="/partner-alliance?from=altivelor-one#member-benefits" className="mt-3 inline-block text-sm text-[hsl(var(--navy))] underline">Explore Reserve introductions</Link>
                  </section>
                )}
                <MemberPreferencesPanel displayName={user.name || 'Member'} />
              </>
            ) : <>

            {/* Sign-in prompt */}
            <div className="bg-white border border-[hsl(var(--border))] rounded-lg p-8 mb-8 max-w-md">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[hsl(var(--navy))] flex items-center justify-center">
                  <Lock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-semibold text-[hsl(var(--navy))]">Sign in required</h2>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">Access your private client portal</p>
                </div>
              </div>
              <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6">
                My Altivelor is available to registered clients. Sign in with your Altivelor credentials to access your portfolio, documents, and team settings.
              </p>
              <div className="flex flex-col gap-3">
                <Link
                  to="/client-login"
                  className="flex items-center justify-center gap-2 px-5 py-3 bg-[hsl(var(--navy))] text-white rounded text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Sign in to My Altivelor
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/signup"
                  className="flex items-center justify-center gap-2 px-5 py-3 border border-[hsl(var(--border))] text-[hsl(var(--navy))] rounded text-sm hover:border-[hsl(var(--navy))] transition-colors"
                >
                  Request client access
                </Link>
              </div>
            </div>

            {/* Dashboard preview — what's available after sign-in */}
            <div>
              <h2 className="text-lg font-normal text-[hsl(var(--navy))] mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
                Available after sign-in
              </h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))] mb-5">
                Your private client portal includes the following sections.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {my_altivelor.DASHBOARD_SECTIONS.map((section, _airoIdx) => {
                  const Icon = DASHBOARD_SECTIONSMeta[_airoIdx].icon;
                  return (
                    <div
                      key={section.id}
                      className="bg-white border border-[hsl(var(--border))] rounded p-5 opacity-60"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 rounded bg-[hsl(var(--muted))] flex items-center justify-center">
                          <Icon className="w-4 h-4 text-[hsl(var(--navy))]" />
                        </div>
                        <span className="font-medium text-sm text-[hsl(var(--navy))]">{section.label}</span>
                      </div>
                      <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                        {section.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick links to public tools */}
            <div className="mt-10 pt-8 border-t border-[hsl(var(--border))]">
              <h3 className="text-sm font-medium text-[hsl(var(--navy))] mb-4">
                Public tools available without sign-in
              </h3>
              <div className="flex flex-wrap gap-3">
                {[
                  { label: 'Mission Studio', href: '/mission-studio' },
                  { label: 'Virtual Showroom', href: '/virtual-showroom' },
                  { label: 'Ownership Calculator', href: '/ownership-intelligence' },
                  { label: 'Charter Revenue Model', href: '/charter-network' },
                  { label: 'Aircraft Exchange', href: '/aircraft-exchange' },
                ].map(({ label, href }) => (
                  <Link
                    key={href}
                    to={href}
                    className="flex items-center gap-1.5 px-3 py-2 border border-[hsl(var(--border))] text-[hsl(var(--navy))] text-xs rounded hover:border-[hsl(var(--navy))] transition-colors"
                  >
                    {label}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                ))}
              </div>
            </div>
            </>}
          </div>
        </section>
      </main>
    </>
  );
}
