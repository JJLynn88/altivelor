import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { aircraftPath } from '@/lib/aircraft-assets';
import { listDemoMedia } from '@/lib/demo-media';
import { DEMO_DATA_NOTICE, isAcademicDemo } from '@/lib/demo-mode';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';

const nameFor = (id: string) => SHOWROOM_AIRCRAFT.find((aircraft) => aircraft.id === id)?.fullName ?? id;

export default function DemoCreditsPage() {
  const media = listDemoMedia();
  const withoutPhoto = SHOWROOM_AIRCRAFT.filter((aircraft) => !media.some((item) => item.aircraftId === aircraft.id));
  return (
    <main className="bg-[hsl(var(--ivory))] pt-32 pb-20">
      <Helmet>
        <title>Media credits — Altivelor academic demonstration</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="mx-auto max-w-[1100px] px-6 lg:px-12" style={{ fontFamily: 'var(--font-sans)' }}>
        <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[hsl(var(--gold))]">Academic demonstration</p>
        <h1 className="mb-4 text-4xl text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Media credits</h1>
        <div className="mb-6 h-px w-24 bg-[hsl(var(--gold))]" />
        {!isAcademicDemo() ? (
          <p className="text-sm text-[hsl(var(--navy)/0.7)]">Demonstration media is not enabled in this build.</p>
        ) : (
          <>
            <p className="mb-3 max-w-2xl text-sm leading-relaxed text-[hsl(var(--navy)/0.75)]">{DEMO_DATA_NOTICE}</p>
            <p className="mb-8 max-w-2xl text-sm leading-relaxed text-[hsl(var(--navy)/0.75)]">
              Exterior photographs are openly licensed images from Wikimedia Commons, resized only. Cabin images and exterior
              illustrations without a photograph below are original Altivelor illustrations and are labelled as such. No image implies
              manufacturer endorsement, and none depicts an aircraft offered for sale on this site.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[hsl(var(--gold)/0.5)] text-[10px] uppercase tracking-[0.12em] text-[hsl(var(--navy)/0.6)]">
                    <th className="py-2 pr-4">Aircraft</th><th className="py-2 pr-4">Depicts</th><th className="py-2 pr-4">Creator</th>
                    <th className="py-2 pr-4">Licence</th><th className="py-2">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {media.map(({ aircraftId, entry }) => (
                    <tr key={aircraftId} className="border-b border-[hsl(var(--navy)/0.1)] align-top text-[hsl(var(--navy))]">
                      <td className="py-2 pr-4"><Link to={aircraftPath(aircraftId)} className="underline">{nameFor(aircraftId)}</Link></td>
                      <td className="py-2 pr-4">{entry.depicts}</td>
                      <td className="py-2 pr-4">{entry.creator}</td>
                      <td className="py-2 pr-4">{entry.licenseUrl ? <a href={entry.licenseUrl} className="underline" target="_blank" rel="noopener noreferrer">{entry.license}</a> : entry.license}</td>
                      <td className="py-2"><a href={entry.sourceUrl} className="underline" target="_blank" rel="noopener noreferrer">Commons page</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {withoutPhoto.length > 0 && (
              <p className="mt-6 text-xs text-[hsl(var(--navy)/0.65)]">
                Original illustration only (no open photograph used): {withoutPhoto.map((aircraft) => aircraft.fullName).join(', ')}.
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
