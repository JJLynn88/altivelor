import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Helmet } from '@dr.pogodin/react-helmet';
import QRCode from 'qrcode';

type GrantStatus = 'active' | 'expired' | 'revoked';

interface VerificationEntry {
  dimension: string;
  status: GrantStatus;
  scope: string;
  criteriaVersion: string;
  issuedAt: string;
  expiresAt: string;
}

interface StatusResponse {
  subject: string;
  verifications: VerificationEntry[];
  approval: { approved: boolean; criteriaVersion: string | null; missing: string[] };
  disclaimer: string;
}

const DIMENSION_LABELS: Record<string, string> = {
  identity: 'Identity verified',
  authority: 'Authority to represent verified',
  aircraft_identity: 'Aircraft identity verified',
  records_reviewed: 'Records reviewed',
};

const STATUS_LABELS: Record<GrantStatus, string> = {
  active: 'Active',
  expired: 'Expired',
  revoked: 'Revoked',
};

const PUBLIC_ID = /^[A-Za-z0-9_-]{8,40}$/;

export default function VerifyPage() {
  const { subjectId = '' } = useParams();
  const [data, setData] = useState<StatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const validId = PUBLIC_ID.test(subjectId);

  useEffect(() => {
    setError(null);
    setQr(null);
    if (!validId) return;
    let cancelled = false;
    fetch(`/api/verification/status/${encodeURIComponent(subjectId)}`, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Verification status is temporarily unavailable.');
        return await response.json() as StatusResponse;
      })
      .then((body) => { if (!cancelled) setData(body); })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Verification lookup failed.');
      });
    QRCode.toDataURL(`${window.location.origin}/verify/${encodeURIComponent(subjectId)}`, { margin: 1, width: 192 })
      .then((url) => { if (!cancelled) setQr(url); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [subjectId, validId]);

  const current = data?.subject === subjectId ? data : null;
  const entries = current?.verifications ?? [];
  const approved = current?.approval?.approved === true;
  const embed = `<a href="https://altivelor.com/verify/${subjectId}">Altivelor verification status</a>`;

  return (
    <>
      <Helmet>
        <title>Verification Status — Altivelor</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="min-h-screen bg-[hsl(var(--navy))] px-6 py-16 text-[hsl(var(--ivory))]">
        <div className="mx-auto max-w-2xl">
          <p className="mb-2 text-[9px] uppercase tracking-[0.25em] text-[hsl(var(--gold)/0.7)]">Altivelor Approved</p>
          <h1 className="text-3xl font-normal" style={{ fontFamily: 'var(--font-heading)' }}>Verification status</h1>

          {!validId && <p role="alert" className="mt-6 text-sm">This verification link is not valid.</p>}
          {error && <p role="alert" className="mt-6 text-sm text-[hsl(var(--destructive))]">{error}</p>}

          {validId && current && (
            <section aria-live="polite" className="mt-8">
              <p className="border border-[hsl(var(--gold)/0.4)] px-4 py-3 text-sm uppercase tracking-[0.15em]">
                {approved ? 'Altivelor Approved — current' : 'Not currently Altivelor Approved'}
              </p>
              {entries.length === 0 ? (
                <p className="mt-6 text-sm text-[hsl(var(--ivory)/0.7)]">No verification is on record for this identifier.</p>
              ) : (
                <ul className="mt-6 divide-y divide-[hsl(var(--gold)/0.2)] border-y border-[hsl(var(--gold)/0.2)]">
                  {entries.map((entry) => (
                    <li key={`${entry.dimension}-${entry.issuedAt}`} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                      <div>
                        <p>{DIMENSION_LABELS[entry.dimension] ?? entry.dimension}</p>
                        <p className="text-xs text-[hsl(var(--ivory)/0.75)]">Scope: {entry.scope} · reviewed {entry.issuedAt.slice(0, 10)}</p>
                      </div>
                      <span className="text-[hsl(var(--ivory)/0.7)]">
                        {STATUS_LABELS[entry.status]} · criteria {entry.criteriaVersion} · expires {entry.expiresAt.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {current.approval?.missing.length > 0 && (
                <p className="mt-6 text-sm">Required current checks: {current.approval.missing.map(dimension => DIMENSION_LABELS[dimension] ?? dimension).join(', ')}. Approval uses a single criteria version.</p>
              )}
              <p className="mt-6 text-xs text-[hsl(var(--ivory)/0.75)]">{current.disclaimer}</p>

              <div className="mt-8 flex flex-wrap items-start gap-6">
                {qr && <img src={qr} alt="QR code linking to this live verification page" width={96} height={96} className="bg-white p-1" />}
                <label className="grid flex-1 gap-2 text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--ivory)/0.6)]">
                  Embeddable link
                  <input readOnly value={embed} className="border border-[hsl(var(--gold)/0.25)] bg-white/5 px-3 py-2 text-xs normal-case tracking-normal" />
                </label>
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
