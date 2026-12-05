import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import AircraftPhoto from '@/components/AircraftPhoto';
import type { Aircraft } from '@/lib/aircraft-types';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();

/** Only exact manufacturer + model identities qualify for catalog reference imagery. */
function findExactModel(aircraft: Aircraft) {
  return SHOWROOM_AIRCRAFT.find((entry) =>
    normalize(entry.manufacturer) === normalize(aircraft.manufacturer) &&
    normalize(entry.model) === normalize(aircraft.model)
  );
}

const BADGE = 'absolute left-2 top-2 z-10 bg-[hsl(var(--navy-deep)/0.92)] px-2 py-1 text-[8px] uppercase tracking-[0.14em] text-[hsl(var(--gold))]';

/**
 * Listing image that fills its positioned parent. Synthetic demonstration listings and exact-model
 * matches show catalog model imagery, always labelled as not being photography of the listed aircraft.
 */
export default function ListingMedia({ aircraft, loading = 'lazy' }: { aircraft: Aircraft; loading?: 'lazy' | 'eager' }) {
  const synthetic = Boolean(aircraft.syntheticDemo && aircraft.showroomId);
  const model = synthetic
    ? SHOWROOM_AIRCRAFT.find((entry) => entry.id === aircraft.showroomId)
    : findExactModel(aircraft);
  if (!model) return <AircraftPhoto alt="" pendingLabel="Listing photography pending" />;
  return (
    <>
      <AircraftExteriorMedia aircraft={model} loading={loading} />
      <span className={BADGE} style={{ fontFamily: 'var(--font-sans)' }} {...(synthetic ? { 'data-synthetic-listing': true } : { 'data-model-reference': true })}>
        {synthetic ? 'Synthetic demo listing' : 'Model reference · Not listing photography'}
      </span>
    </>
  );
}
