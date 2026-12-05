import { useState } from 'react';
import AircraftExteriorIllustration from '@/components/AircraftExteriorIllustration';
import DemoPhotoCredit from '@/components/DemoPhotoCredit';
import { resolveAircraftMediaUrl } from '@/lib/aircraft-media-resolver';
import type { ShowroomAircraft } from '@/lib/showroom-data';

interface Props {
  aircraft: ShowroomAircraft;
  className?: string;
  loading?: 'lazy' | 'eager';
  width?: number;
  height?: number;
}

/**
 * Exterior image that fills its positioned parent: an approved or demo-licensed photograph when one
 * resolves and loads, otherwise the labelled original exterior illustration.
 */
export default function AircraftExteriorMedia({ aircraft, className = 'w-full h-full object-cover', loading = 'lazy', width = 640, height = 360 }: Props) {
  const photo = resolveAircraftMediaUrl(aircraft, 'Exterior');
  const [failed, setFailed] = useState<string | null>(null);
  if (photo && failed !== photo) {
    return (
      <>
        <img src={photo} alt={`${aircraft.fullName} exterior`} className={className} loading={loading} width={width} height={height} onError={() => setFailed(photo)} />
        <DemoPhotoCredit src={photo} />
      </>
    );
  }
  return <AircraftExteriorIllustration aircraft={aircraft} variant="bare" />;
}
