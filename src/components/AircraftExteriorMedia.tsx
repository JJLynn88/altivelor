import { useState } from 'react';
import AircraftExteriorIllustration from '@/components/AircraftExteriorIllustration';
import DemoPhotoCredit from '@/components/DemoPhotoCredit';
import { resolveAircraftMedia, resolveConceptRender, resolveIllustrativeCabinMedia } from '@/lib/aircraft-media-resolver';
import type { ShowroomAircraft } from '@/lib/showroom-data';

interface Props {
  aircraft: ShowroomAircraft;
  className?: string;
  loading?: 'lazy' | 'eager';
  width?: number;
  height?: number;
  /** Marketing surfaces prefer the original concept rendering over documentary photography. */
  preferRender?: boolean;
}

const LABEL = 'absolute bottom-1.5 left-1.5 z-10 bg-black/65 px-1.5 py-0.5 text-[9px] leading-tight text-white';

/**
 * Marketing image that fills its positioned parent. Order of preference: approved or demo-licensed
 * photograph, original concept rendering, labelled model cabin illustration. The technical
 * side-profile drawing is a last resort only; comparison tools use it deliberately.
 */
export default function AircraftExteriorMedia({ aircraft, className = 'w-full h-full object-cover', loading = 'lazy', width = 640, height = 360, preferRender = false }: Props) {
  const exterior = (preferRender ? resolveConceptRender(aircraft) : null) ?? resolveAircraftMedia(aircraft, 'Exterior');
  const cabin = resolveIllustrativeCabinMedia(aircraft);
  const [failed, setFailed] = useState<string | null>(null);

  if (exterior && failed !== exterior.url) {
    const concept = exterior.label === 'ai-generated';
    return (
      <>
        <img src={exterior.url} alt={`${aircraft.fullName} ${concept ? 'concept rendering' : 'exterior'}`} className={className} loading={loading} width={width} height={height} onError={() => setFailed(exterior.url)} />
        {concept ? <span className={LABEL} style={{ fontFamily: 'var(--font-sans)' }}>Altivelor concept rendering · not photography</span> : <DemoPhotoCredit src={exterior.url} />}
      </>
    );
  }
  if (cabin && failed !== cabin.url) {
    return (
      <>
        <img src={cabin.url} alt={`${aircraft.fullName} illustrative cabin concept`} className={className} loading={loading} width={width} height={height} data-showroom-illustration="true" onError={() => setFailed(cabin.url)} />
        <span className={LABEL} style={{ fontFamily: 'var(--font-sans)' }}>Illustrative cabin · not aircraft photography</span>
      </>
    );
  }
  return <AircraftExteriorIllustration aircraft={aircraft} variant="bare" />;
}
