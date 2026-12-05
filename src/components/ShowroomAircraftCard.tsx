import { useState } from 'react';
import { Check, X, ChevronRight } from 'lucide-react';
import {
  type ShowroomAircraft,
  inchesToFtIn,
} from '@/lib/showroom-data';
import { resolveAircraftMediaUrl, resolveIllustrativeCabinMedia } from '@/lib/aircraft-media-resolver';
import DemoPhotoCredit from '@/components/DemoPhotoCredit';

interface Props {
  aircraft: ShowroomAircraft;
  personHeightIn: number;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onViewDetail: (id: string) => void;
}

export default function ShowroomAircraftCard({
  aircraft,
  personHeightIn,
  isSelected,
  onToggleSelect,
  onViewDetail,
}: Props) {
  const [showExterior, setShowExterior] = useState(false);
  const [extError, setExtError] = useState(false);
  const [cabinError, setCabinError] = useState(false);

  // D019 P0: use universal resolver — no inline .available/.slot construction
  const cabinSrc = resolveAircraftMediaUrl(aircraft, 'Cabin');
  const extSrc   = resolveAircraftMediaUrl(aircraft, 'Exterior');
  const cabinIllustration = resolveIllustrativeCabinMedia(aircraft);
  const useIllustration = !cabinSrc || cabinError;
  const cabinDisplaySrc = useIllustration ? cabinIllustration?.url ?? null : cabinSrc;

  const fits = personHeightIn <= aircraft.cabinHeightIn;
  const clearanceIn = aircraft.cabinHeightIn - personHeightIn;

  const fitLabel = fits
    ? `${inchesToFtIn(clearanceIn)} standing clearance`
    : `Seated cabin — ${inchesToFtIn(-clearanceIn)} below your height`;

  return (
    <article
      className={[
        'bg-[hsl(var(--navy-deep))] border transition-all duration-200 flex flex-col overflow-hidden',
        isSelected
          ? 'border-[hsl(var(--gold))]'
          : 'border-[hsl(var(--gold)/0.2)] hover:border-[hsl(var(--gold)/0.5)]',
      ].join(' ')}
      style={{ borderRadius: '3px' }}
    >
      {/* Identity — above the photo, matching reference design */}
      <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
            {aircraft.cabinClass}
          </p>
          <h3 className="text-lg font-normal text-[hsl(var(--ivory))] leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
            {aircraft.manufacturer}
          </h3>
          <p className="text-xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
            {aircraft.model}
          </p>
        </div>
        {/* Compare checkbox */}
        <button
          onClick={() => onToggleSelect(aircraft.id)}
          className={[
            'flex-shrink-0 w-6 h-6 border-2 flex items-center justify-center transition-all duration-150 mt-1',
            isSelected
              ? 'bg-[hsl(var(--gold))] border-[hsl(var(--gold))]'
              : 'border-[hsl(var(--ivory)/0.2)] hover:border-[hsl(var(--gold))]',
          ].join(' ')}
          aria-label={isSelected ? `Remove ${aircraft.fullName} from comparison` : `Add ${aircraft.fullName} to comparison`}
          style={{ borderRadius: '1px' }}
        >
          {isSelected && <Check className="w-3.5 h-3.5 text-[hsl(var(--navy))]" />}
        </button>
      </div>

      {/* Photo area — cabin primary, exterior secondary */}
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: '4/3' }}>
        {/* Cabin photo (primary) */}
        {cabinDisplaySrc ? (
          <img
            src={cabinDisplaySrc}
            alt={useIllustration
              ? `${aircraft.fullName} illustrative cabin concept, not aircraft photography`
              : `${aircraft.fullName} verified cabin photography`}
            data-showroom-illustration={useIllustration ? 'true' : undefined}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${showExterior ? 'opacity-0' : 'opacity-100'}`}
            loading="lazy"
            width={480}
            height={360}
            onError={() => setCabinError(true)}
          />
        ) : (
          <div className={`absolute inset-0 flex items-center justify-center bg-[hsl(var(--navy))] transition-opacity duration-300 ${showExterior ? 'opacity-0' : 'opacity-100'}`}>
            <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
              Photography pending
            </p>
          </div>
        )}
        {useIllustration && cabinDisplaySrc && (
          <div className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] border border-[hsl(var(--gold)/0.55)] bg-[hsl(var(--navy-deep)/0.92)] px-2.5 py-1.5 text-[7px] leading-4 tracking-[0.1em] uppercase text-[hsl(var(--ivory))]" style={{ borderRadius: '1px' }}>
            <span className="block">Illustrative cabin</span>
            <span className="block text-[hsl(var(--ivory)/0.55)]">Not verified photography</span>
          </div>
        )}

        {/* Exterior photo (secondary) */}
        {extSrc && !extError ? (
          <img
            src={extSrc}
            alt={`${aircraft.fullName} exterior`}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${showExterior ? 'opacity-100' : 'opacity-0'}`}
            loading="lazy"
            width={480}
            height={360}
            onError={() => setExtError(true)}
          />
        ) : null}

        {showExterior && !extError && <DemoPhotoCredit src={extSrc} className="!bottom-8" />}
        {showExterior && !extError && extSrc?.startsWith('/media/renders/') && (
          <span className="absolute bottom-8 right-1.5 z-10 bg-black/65 px-1.5 py-0.5 text-[9px] leading-tight text-white" style={{ fontFamily: 'var(--font-sans)' }}>
            Altivelor concept rendering · not photography
          </span>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />

        {/* Cabin / Exterior toggle — offered only when an exterior photograph or rendering resolves */}
        {extSrc && !extError && <div className="absolute bottom-3 left-3 flex gap-1">
          <button
            onClick={() => setShowExterior(false)}
            className={`text-[8px] tracking-[0.15em] uppercase px-2 py-1 transition-colors ${!showExterior ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))]' : 'bg-black/50 text-white/60 hover:text-white'}`}
            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
          >
            Cabin
          </button>
          <button
            onClick={() => setShowExterior(true)}
            className={`text-[8px] tracking-[0.15em] uppercase px-2 py-1 transition-colors ${showExterior ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))]' : 'bg-black/50 text-white/60 hover:text-white'}`}
            style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
          >
            Exterior
          </button>
        </div>}
      </div>

      {/* Fit indicator */}
      <div className="px-4 pt-3 pb-1">
        <div
          className={[
            'inline-flex items-center gap-1.5 px-2 py-1 text-[8px] tracking-[0.1em] uppercase',
            fits
              ? 'bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))]'
              : 'bg-[hsl(var(--ivory)/0.06)] text-[hsl(var(--ivory)/0.4)]',
          ].join(' ')}
          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
        >
          {fits ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 opacity-40" />}
          {fitLabel}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-auto border-t border-[hsl(var(--gold)/0.15)] px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => onViewDetail(aircraft.id)}
          className="flex items-center gap-1 text-[10px] tracking-[0.1em] uppercase text-[hsl(var(--gold))] hover:text-[hsl(var(--ivory))] transition-colors"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          Explore aircraft <ChevronRight className="w-3 h-3" />
        </button>
        <button
          onClick={() => onToggleSelect(aircraft.id)}
          className={`text-[10px] tracking-[0.1em] uppercase transition-colors ${isSelected ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--ivory)/0.35)] hover:text-[hsl(var(--ivory)/0.65)]'}`}
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {isSelected ? '✓ Compare' : 'Compare'}
        </button>
      </div>
    </article>
  );
}
