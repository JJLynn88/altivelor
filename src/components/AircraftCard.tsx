import AircraftPhoto from '@/components/AircraftPhoto';
import { Link } from 'react-router';
import { CheckCircle, MapPin, Clock } from 'lucide-react';
import { type Aircraft, formatPrice } from '@/lib/aircraft-types';

import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import { resolveIllustrativeCabinMedia } from '@/lib/aircraft-media-resolver';

/** Only exact model identities qualify for reference imagery and showroom links. */
function findShowroomModel(manufacturer: string, model: string) {
  const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();
  return SHOWROOM_AIRCRAFT.find((entry) =>
    normalize(entry.manufacturer) === normalize(manufacturer) &&
    normalize(entry.model) === normalize(model)
  );
}

interface Props {
  aircraft: Aircraft;
  compareIds: number[];
  onToggleCompare: (id: number) => void;
}

export default function AircraftCard({ aircraft, compareIds, onToggleCompare }: Props) {
  const inCompare = compareIds.includes(aircraft.id);
  const compareDisabled = !inCompare && compareIds.length >= 4;
  const showroom = findShowroomModel(aircraft.manufacturer, aircraft.model);
  const showroomId = showroom?.id;
  const illustration = showroom ? resolveIllustrativeCabinMedia(showroom) : null;

  return (
    <article className="bg-white border border-[hsl(var(--gold)/0.4)] group" style={{ borderRadius: '2px' }}>
      {/* Image */}
      <div className="relative overflow-hidden aspect-video">
        <AircraftPhoto
          src={illustration?.url}
          alt={illustration ? `${aircraft.manufacturer} ${aircraft.model} illustrative cabin concept` : ''}
          pendingLabel="Individual aircraft photography unavailable"
          className="w-full h-full object-cover"
          loading="lazy"
          width={640}
          height={360}
        />
        {illustration && (
          <span className="absolute bottom-3 left-3 right-3 w-fit bg-[hsl(var(--navy))] px-2 py-1 text-[10px] text-white">
            Model illustration · Not listing photography
          </span>
        )}
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {aircraft.altivelorVerified && (
            <span className="flex items-center gap-1 px-2 py-1 text-[8px] tracking-[0.15em] uppercase bg-[hsl(var(--gold))] text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>
              <CheckCircle className="w-2.5 h-2.5" />
              Altivelor Verified
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <span className="px-2 py-1 text-[8px] tracking-[0.15em] uppercase bg-[hsl(var(--navy))] text-[hsl(var(--gold))]" style={{ fontFamily: 'var(--font-sans)' }}>
            {aircraft.cabinClass}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="text-lg font-normal text-[hsl(var(--navy))] leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
              {aircraft.manufacturer} {aircraft.model}
            </h3>
            <p className="text-xs text-[hsl(var(--navy)/0.5)] mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
              {aircraft.year}
            </p>
          </div>
          <p className="text-base font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
            {formatPrice(aircraft)}
          </p>
        </div>

        {/* Quick specs */}
        <div className="grid grid-cols-3 gap-2 mb-4 pt-3 border-t border-[hsl(var(--gold)/0.25)]">
          <div>
            <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Range</p>
            <p className="text-xs font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
              {aircraft.maxRangeNm ? `${aircraft.maxRangeNm.toLocaleString()} nm` : '—'}
            </p>
          </div>
          <div>
            <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Pax</p>
            <p className="text-xs font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
              {aircraft.passengerCapacity ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.4)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>Cruise</p>
            <p className="text-xs font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
              {aircraft.maxCruiseSpeedKtas ? `${aircraft.maxCruiseSpeedKtas} KTAS` : '—'}
            </p>
          </div>
        </div>

        {/* Location */}
        <div className="flex items-center gap-1.5 mb-4">
          <MapPin className="w-3 h-3 text-[hsl(var(--gold))]" />
          <p className="text-xs text-[hsl(var(--navy)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>
            {[aircraft.locationCity, aircraft.locationCountry].filter(Boolean).join(', ')}
          </p>
        </div>

        {/* Economics preview */}
        {aircraft.estimatedNetAnnualCost && (
          <div className="bg-[hsl(var(--ivory))] px-3 py-2.5 mb-4" style={{ borderRadius: '1px' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[hsl(var(--navy)/0.4)]" />
                <p className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  Est. Net Annual Cost
                </p>
              </div>
              <p className="text-sm font-medium text-[hsl(var(--navy))] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>
                ${parseFloat(aircraft.estimatedNetAnnualCost).toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Link
            to={`/aircraft-exchange/${aircraft.id}`}
            className="flex-1 text-center py-2.5 text-[10px] tracking-[0.2em] uppercase font-medium bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            View Listing
          </Link>
          {showroomId && (
            <Link
              to={`/virtual-showroom/${showroomId}`}
              className="px-3 py-2.5 text-[10px] tracking-[0.15em] uppercase border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              title="View in Virtual Showroom"
            >
              Showroom
            </Link>
          )}
          <button
            onClick={() => onToggleCompare(aircraft.id)}
            disabled={compareDisabled}
            className={[
              'px-3 py-2.5 text-[10px] tracking-[0.15em] uppercase border transition-all duration-200',
              inCompare
                ? 'border-[hsl(var(--gold))] bg-[hsl(var(--gold))] text-[hsl(var(--navy))]'
                : compareDisabled
                  ? 'border-[hsl(var(--navy)/0.2)] text-[hsl(var(--navy)/0.3)] cursor-not-allowed'
                  : 'border-[hsl(var(--navy)/0.3)] text-[hsl(var(--navy)/0.6)] hover:border-[hsl(var(--navy))] hover:text-[hsl(var(--navy))]',
            ].join(' ')}
            style={{ fontFamily: 'var(--font-sans)' }}
            title={compareDisabled ? 'Maximum 4 aircraft in comparison' : inCompare ? 'Remove from comparison' : 'Add to comparison'}
          >
            {inCompare ? '✓' : '+'}
          </button>
        </div>
      </div>
    </article>
  );
}
