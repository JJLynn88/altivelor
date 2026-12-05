import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { DEMO_DATA_NOTICE, isAcademicDemo } from '@/lib/demo-mode';

export default function DemoBanner() {
  if (!isAcademicDemo()) return null;
  return (
    <>
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div
        role="note"
        data-academic-demo-banner
        className="fixed bottom-3 left-3 z-40 max-w-[calc(100vw-1.5rem)] border border-[hsl(var(--gold)/0.6)] bg-[hsl(var(--navy-deep))] px-3 py-1.5 text-[10px] leading-snug text-[hsl(var(--ivory))] shadow-lg sm:max-w-md"
        style={{ fontFamily: 'var(--font-sans)', borderRadius: '2px' }}
      >
        <span className="font-medium uppercase tracking-[0.14em] text-[hsl(var(--gold))]">Academic demonstration</span>
        <span className="hidden sm:inline"> · {DEMO_DATA_NOTICE}</span>
        <span className="sm:hidden"> · synthetic data, private.</span>{' '}
        <Link to="/demo-credits" className="underline">Media credits</Link>
      </div>
    </>
  );
}
