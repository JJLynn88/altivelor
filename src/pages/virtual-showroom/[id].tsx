import { useState, useEffect, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useParams, useNavigate } from 'react-router';
import {
  ArrowLeft, Check, Minus, X, BarChart2,
  Bookmark, BookmarkCheck, Maximize2, Minimize2, ExternalLink,
  ChevronLeft, ChevronRight, Calculator, FileText, Eye, Plane, MapPin,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  SHOWROOM_AIRCRAFT,
  type CabinFeatures,
  FEATURE_LABELS,
  formatDimension,
  inchesToFtIn,
  formatUsdM,
  formatUsd,
} from '@/lib/showroom-data';
import AltivelorCabinExperience from '@/components/AltivelorCabinExperience';
import AircraftGallery from '@/components/AircraftGallery';
import FloorPlanViewer from '@/components/FloorPlanViewer';
import { resolveAircraftMediaUrl } from '@/lib/aircraft-media-resolver';
import AircraftRangeMap from '@/components/AircraftRangeMap';
import RangeIntelligencePanel from '@/components/RangeIntelligencePanel';
import { showroom_detail } from 'virtual:content';

const DEFAULT_HEIGHT_IN = 70;

type TabId =
  | 'overview'
  | 'exterior'
  | 'walkthrough'
  | 'floorplans'
  | 'passenger'
  | 'dimensions'
  | 'performance'
  | 'range'
  | 'economics'
  | 'compare'
  | 'documentation';

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'exterior', label: 'Exterior' },
  { id: 'walkthrough', label: 'Cabin Walkthrough' },
  { id: 'floorplans', label: 'Floor Plans' },
  { id: 'passenger', label: 'Passenger Experience' },
  { id: 'dimensions', label: 'Cabin Dimensions' },
  { id: 'performance', label: 'Performance' },
  { id: 'range', label: 'Range Map' },
  { id: 'economics', label: 'Ownership Economics' },
  { id: 'compare', label: 'Compare' },
  { id: 'documentation', label: 'Documentation' },
];

const FEATURE_LEVEL_ICON: Record<string, React.ReactNode> = {
  standard: <Check className="w-3.5 h-3.5 text-[hsl(var(--success))]" />,
  available: <Minus className="w-3.5 h-3.5 text-[hsl(var(--gold))]" />,
  'not-available': <X className="w-3.5 h-3.5 text-[hsl(var(--navy)/0.3)]" />,
};

const FEATURE_LEVEL_LABEL = (level: string): string => {
  if (level === 'standard') return showroom_detail.featureLevelStandard;
  if (level === 'available') return showroom_detail.featureLevelAvailable;
  return showroom_detail.featureLevelNotAvailable;
};

const SHORTLIST_KEY = 'altivelor_showroom_shortlist';

function getShortlist(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SHORTLIST_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
}

function toggleShortlist(id: string): boolean {
  const list = getShortlist();
  const idx = list.indexOf(id);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(id);
  }
  localStorage.setItem(SHORTLIST_KEY, JSON.stringify(list));
  return idx < 0; // true = now saved
}

/** Placeholder image shown when a media zone has no real image yet */
function MediaPlaceholder({ zone, description }: { zone: string; description: string }) {
  return (
    <div className="w-full aspect-video bg-[hsl(var(--navy))] flex flex-col items-center justify-center gap-3 border border-[hsl(var(--gold)/0.15)]" style={{ borderRadius: '2px' }}>
      <Eye className="w-6 h-6 text-[hsl(var(--gold)/0.4)]" />
      <div className="text-center px-6">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{zone}</p>
        <p className="text-[9px] text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>{description}</p>
        <p className="text-[8px] text-[hsl(var(--ivory)/0.2)] mt-2 italic" style={{ fontFamily: 'var(--font-sans)' }}>Manufacturer-authorized photography pending</p>
      </div>
    </div>
  );
}

/** Compact resource block — replaces large empty panels when no approved media exists (D017) */
function ManufacturerResourceBlock({ aircraft }: { aircraft: { fullName: string; manufacturerDocs: { label: string; url: string; type: string }[] } }) {
  const rangeDocs = aircraft.manufacturerDocs.filter((d) => d.type === 'range-map');
  const otherDocs = aircraft.manufacturerDocs.filter((d) => d.type !== 'range-map').slice(0, 3);
  return (
    <div className="border border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--navy-deep)/0.4)] px-6 py-5" style={{ borderRadius: '2px' }}>
      <div className="flex items-start gap-3">
        <ExternalLink className="w-4 h-4 text-[hsl(var(--gold)/0.6)] flex-shrink-0 mt-0.5" />
        <div className="min-w-0 w-full">
          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
            Manufacturer resources — {aircraft.fullName}
          </p>
          <p className="text-[9px] text-[hsl(var(--ivory)/0.4)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
            Photography pending manufacturer authorization. View official resources below.
          </p>
          {rangeDocs.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {rangeDocs.map((doc) => (
                <a
                  key={doc.url}
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[8px] tracking-[0.1em] uppercase bg-[hsl(var(--gold)/0.12)] border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] hover:bg-[hsl(var(--gold)/0.2)] transition-colors"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  <MapPin className="w-2.5 h-2.5" />
                  {doc.label}
                </a>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {otherDocs.map((doc) => (
              <a
                key={doc.url}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[8px] tracking-[0.1em] uppercase border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--gold)/0.8)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-colors"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                <ExternalLink className="w-2.5 h-2.5" />
                {doc.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ShowroomDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const personHeightIn = DEFAULT_HEIGHT_IN;
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [shortlisted, setShortlisted] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);

  const aircraft = SHOWROOM_AIRCRAFT.find((a) => a.id === id);

  useEffect(() => {
    if (aircraft) {
      setShortlisted(getShortlist().includes(aircraft.id));
    }
  }, [aircraft]);

  // Keyboard navigation for presentation mode
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' && presentationMode) {
      setPresentationMode(false);
    }
    if (presentationMode) {
      const idx2 = SHOWROOM_AIRCRAFT.findIndex((a) => a.id === id);
      if (e.key === 'ArrowRight' && idx2 < SHOWROOM_AIRCRAFT.length - 1) {
        navigate(`/virtual-showroom/${SHOWROOM_AIRCRAFT[idx2 + 1].id}`);
      }
      if (e.key === 'ArrowLeft' && idx2 > 0) {
        navigate(`/virtual-showroom/${SHOWROOM_AIRCRAFT[idx2 - 1].id}`);
      }
    }
  }, [presentationMode, id, navigate]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!aircraft) {
    return (
      <main className="bg-[hsl(var(--ivory))] min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-normal text-[hsl(var(--navy)/0.5)] mb-4" style={{ fontFamily: 'var(--font-heading)' }}>
            {showroom_detail.notFoundText}
          </p>
          <Link to="/virtual-showroom" className="text-xs tracking-[0.15em] uppercase text-[hsl(var(--gold))] border-b border-[hsl(var(--gold)/0.4)] pb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
            {showroom_detail.notFoundLink}
          </Link>
        </div>
      </main>
    );
  }

  const idx = SHOWROOM_AIRCRAFT.findIndex((a) => a.id === id);
  const prev = idx > 0 ? SHOWROOM_AIRCRAFT[idx - 1] : null;
  const next = idx < SHOWROOM_AIRCRAFT.length - 1 ? SHOWROOM_AIRCRAFT[idx + 1] : null;

  const handleShortlist = () => {
    const nowSaved = toggleShortlist(aircraft.id);
    setShortlisted(nowSaved);
  };

  const costs = aircraft.indicativeCosts;

  // ── Presentation Mode ──────────────────────────────────────────────────────
  if (presentationMode) {
    return (
      <div className="fixed inset-0 z-50 bg-[hsl(var(--navy))] flex flex-col" role="dialog" aria-modal="true" aria-label="Presentation mode">
        {/* Minimal nav bar */}
        <div className="flex items-center justify-between px-8 py-4 border-b border-[hsl(var(--gold)/0.15)]">
          <div className="flex items-center gap-6">
            {prev && (
              <button onClick={() => navigate(`/virtual-showroom/${prev.id}`)} className="flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))] transition-colors" style={{ fontFamily: 'var(--font-sans)' }}>
                <ChevronLeft className="w-4 h-4" /> {prev.model}
              </button>
            )}
          </div>
          <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
            Altivelor Virtual Showroom — Presentation Mode
          </p>
          <div className="flex items-center gap-6">
            {next && (
              <button onClick={() => navigate(`/virtual-showroom/${next.id}`)} className="flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))] transition-colors" style={{ fontFamily: 'var(--font-sans)' }}>
                {next.model} <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button onClick={() => setPresentationMode(false)} className="flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--destructive))] transition-colors" style={{ fontFamily: 'var(--font-sans)' }}>
              <Minimize2 className="w-4 h-4" /> Exit
            </button>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-auto">
          <div className="max-w-[1600px] mx-auto px-8 py-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              {/* Left: large image — use exterior media zone if available */}
              <div>
                {(() => {
                  const extSrc = resolveAircraftMediaUrl(aircraft, 'Exterior');
                  return extSrc ? (
                    <div className="aspect-video bg-[hsl(var(--navy-deep))] border border-[hsl(var(--gold)/0.15)] overflow-hidden" style={{ borderRadius: '2px' }}>
                      <img
                        src={extSrc}
                        alt={aircraft.fullName + ' exterior'}
                        className="w-full h-full object-cover"
                        loading="eager"
                        width={800}
                        height={450}
                      />
                    </div>
                  ) : (
                    <ManufacturerResourceBlock aircraft={aircraft} />
                  );
                })()}
              </div>

              {/* Right: large specs */}
              <div>
                <p className="text-[10px] tracking-[0.3em] uppercase text-[hsl(var(--gold))] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>{aircraft.cabinClass}</p>
                <h1 className="text-6xl font-normal text-[hsl(var(--ivory))] leading-none mb-1" style={{ fontFamily: 'var(--font-heading)' }}>{aircraft.manufacturer}</h1>
                <p className="text-7xl font-normal text-[hsl(var(--ivory))] leading-none mb-4" style={{ fontFamily: 'var(--font-heading)' }}>{aircraft.model}</p>
                <div className="h-px w-32 bg-[hsl(var(--gold))] mb-6" />
                <p className="text-xl italic text-[hsl(var(--gold))] mb-8 leading-relaxed" style={{ fontFamily: 'var(--font-heading)' }}>{aircraft.tagline}</p>

                <div className="grid grid-cols-2 gap-3 mb-8">
                  {[
                    { label: 'Cabin Height', value: inchesToFtIn(aircraft.cabinHeightIn) },
                    { label: 'Cabin Width', value: inchesToFtIn(aircraft.cabinWidthIn) },
                    { label: 'Max Range', value: `${aircraft.maxRangeNm.toLocaleString()} nm` },
                    { label: 'Passengers', value: `Up to ${aircraft.maxSeats}` },
                    { label: 'Sleeping', value: aircraft.sleepingBerths ? `${aircraft.sleepingBerths} berths` : 'Not available' },
                    { label: 'Cruise Speed', value: `${aircraft.maxCruiseSpeedKtas} KTAS` },
                  ].map((s) => (
                    <div key={s.label} className="bg-white/5 px-5 py-4" style={{ borderRadius: '1px' }}>
                      <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--ivory)/0.4)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{s.label}</p>
                      <p className="text-xl font-medium text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-sans)' }}>{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-[hsl(var(--ivory)/0.04)] border border-[hsl(var(--gold)/0.15)] p-5" style={{ borderRadius: '2px' }}>
                  <AltivelorCabinExperience aircraft={aircraft} initialHeightIn={personHeightIn} />
                </div>
              </div>
            </div>

            {/* Spec table */}
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {aircraft.cabinHighlights.map((h) => (
                <div key={h} className="flex items-start gap-3 bg-white/5 px-5 py-4" style={{ borderRadius: '1px' }}>
                  <div className="w-1 h-1 rounded-full bg-[hsl(var(--gold))] mt-2.5 flex-shrink-0" />
                  <span className="text-base text-[hsl(var(--ivory)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>{h}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[8px] text-[hsl(var(--ivory)/0.2)] py-2" style={{ fontFamily: 'var(--font-sans)' }}>
          Use ← → arrow keys to navigate aircraft · Esc to exit presentation mode
        </p>
      </div>
    );
  }

  // ── Normal page ────────────────────────────────────────────────────────────
  return (
    <>
      <Helmet>
        <title>{aircraft.fullName} — Altivelor Virtual Showroom</title>
        <meta
          name="description"
          content={`${aircraft.fullName} cabin specifications: ${inchesToFtIn(aircraft.cabinHeightIn)} height, ${inchesToFtIn(aircraft.cabinWidthIn)} width, ${aircraft.maxRangeNm.toLocaleString()} nm range. ${aircraft.tagline}`}
        />
        <meta property="og:title" content={`${aircraft.fullName} — Altivelor Virtual Showroom`} />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Top nav bar */}
        <div className="bg-[hsl(var(--navy))] pt-20 pb-0">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-4 flex items-center justify-between flex-wrap gap-3">
            <Link
              to="/virtual-showroom"
              className="inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--gold))] transition-colors"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              <ArrowLeft className="w-3 h-3" />
              {showroom_detail.breadcrumb}
            </Link>
            <div className="flex items-center gap-4 flex-wrap">
              {prev && (
                <Link to={`/virtual-showroom/${prev.id}`} className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))] transition-colors" style={{ fontFamily: 'var(--font-sans)' }}>
                  ← {prev.model}
                </Link>
              )}
              {next && (
                <Link to={`/virtual-showroom/${next.id}`} className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))] transition-colors" style={{ fontFamily: 'var(--font-sans)' }}>
                  {next.model} →
                </Link>
              )}
              <button
                onClick={handleShortlist}
                className={['flex items-center gap-1.5 text-[9px] tracking-[0.1em] uppercase transition-colors', shortlisted ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))]'].join(' ')}
                style={{ fontFamily: 'var(--font-sans)' }}
                aria-label={shortlisted ? 'Remove from shortlist' : 'Save to shortlist'}
              >
                {shortlisted ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                {shortlisted ? 'Saved' : 'Save'}
              </button>
              <button
                onClick={() => setPresentationMode(true)}
                className="flex items-center gap-1.5 text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))] transition-colors"
                style={{ fontFamily: 'var(--font-sans)' }}
                aria-label="Enter presentation mode"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Present
              </button>
            </div>
          </div>
        </div>

        {/* Hero section */}
        <section className="bg-[hsl(var(--navy-deep))]">
          {/* Full-width exterior hero */}
          <div className="relative w-full" style={{ aspectRatio: '16/7' }}>
            {(() => {
              const heroSrc = resolveAircraftMediaUrl(aircraft, 'Exterior');
              return heroSrc ? (
                <img
                  src={heroSrc}
                  alt={`${aircraft.fullName} exterior`}
                  className="w-full h-full object-cover"
                  loading="eager"
                  fetchPriority="high"
                  width={1440}
                  height={630}
                />
              ) : (
                <div className="w-full h-full bg-[hsl(var(--navy))] flex items-center justify-center">
                  <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
                    Exterior photography pending
                  </p>
                </div>
              );
            })()}
            <div className="absolute inset-0 bg-gradient-to-t from-[hsl(var(--navy-deep))] via-black/20 to-transparent pointer-events-none" />
            {/* Branding overlay */}
            <div className="absolute top-6 left-0 right-0 flex items-center justify-between px-8 lg:px-12 pointer-events-none">
              <p className="text-[9px] tracking-[0.3em] uppercase text-[hsl(var(--ivory)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>
                Altivelor
              </p>
              <p className="text-[9px] tracking-[0.3em] uppercase text-[hsl(var(--gold)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>
                Virtual Showroom
              </p>
            </div>
            {/* Shortlist + presentation controls */}
            <div className="absolute top-5 right-5 flex items-center gap-2 pointer-events-auto">
              <button
                onClick={handleShortlist}
                className="flex items-center gap-1.5 px-3 py-2 bg-black/40 border border-[hsl(var(--ivory)/0.2)] text-[hsl(var(--ivory)/0.7)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-all duration-200 backdrop-blur-sm"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                aria-label={shortlisted ? 'Remove from shortlist' : 'Add to shortlist'}
              >
                {shortlisted ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setPresentationMode(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-black/40 border border-[hsl(var(--ivory)/0.2)] text-[hsl(var(--ivory)/0.7)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-all duration-200 backdrop-blur-sm"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                aria-label="Enter presentation mode"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Aircraft identity + subtitle */}
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-8 pb-4">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div>
                <p className="text-[9px] tracking-[0.25em] uppercase text-[hsl(var(--gold))] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                  {aircraft.cabinClass}
                </p>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-normal text-[hsl(var(--ivory))] leading-none mb-1" style={{ fontFamily: 'var(--font-heading)' }}>
                  {aircraft.manufacturer} {aircraft.model}
                </h1>
                <p className="text-base italic text-[hsl(var(--gold)/0.8)] mt-3 leading-relaxed" style={{ fontFamily: 'var(--font-heading)' }}>
                  {aircraft.tagline}
                </p>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <Link
                  to={`/ownership-intelligence?aircraft=${aircraft.id}`}
                  className="flex items-center gap-2 px-5 py-3 text-[10px] tracking-[0.15em] uppercase border border-[hsl(var(--ivory)/0.25)] text-[hsl(var(--ivory)/0.7)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  Ownership Costs
                </Link>
                <Link
                  to="/aircraft-exchange"
                  className="flex items-center gap-2 px-5 py-3 text-[10px] tracking-[0.15em] uppercase bg-[hsl(var(--gold))] text-[hsl(var(--navy))] hover:bg-[hsl(var(--ivory))] transition-all duration-200"
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  {showroom_detail.viewAvailableAircraft}
                </Link>
              </div>
            </div>
          </div>

          {/* 2×2 media preview grid */}
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 pb-10">
            {(() => {
              const walkthroughZone = aircraft.mediaZones.find((z) => z.zone === 'Cabin' || z.zone === 'Forward Cabin' || z.zone === 'Main Cabin' || z.zone === 'Aft Cabin');
              const cockpitZone = aircraft.mediaZones.find((z) => z.zone === 'Flight Deck' || z.zone === 'Cockpit');
              const passengerZone = aircraft.mediaZones.find((z) => z.zone === 'Passenger Experience' || z.zone === 'Cabin');
              const floorPlanConfig = aircraft.floorPlanConfigs[0];

              const panels: { label: string; slot: string | null; available: boolean; description: string; onClick: () => void }[] = [
                {
                  label: 'Cabin walkthrough',
                  slot: walkthroughZone?.slot ?? null,
                  available: walkthroughZone?.available ?? false,
                  description: walkthroughZone?.description ?? `${aircraft.fullName} cabin interior`,
                  onClick: () => setActiveTab('walkthrough'),
                },
                {
                  label: 'Flight deck',
                  slot: cockpitZone?.slot ?? null,
                  available: cockpitZone?.available ?? false,
                  description: cockpitZone?.description ?? `${aircraft.fullName} flight deck`,
                  onClick: () => setActiveTab('walkthrough'),
                },
                {
                  label: 'Passenger experience',
                  slot: passengerZone?.slot ?? null,
                  available: passengerZone?.available ?? false,
                  description: passengerZone?.description ?? `${aircraft.fullName} passenger experience`,
                  onClick: () => setActiveTab('passenger'),
                },
                {
                  label: 'Cabin configurations',
                  slot: null,
                  available: aircraft.floorPlanConfigs.length > 0,
                  description: floorPlanConfig ? floorPlanConfig.label : `${aircraft.fullName} floor plans`,
                  onClick: () => setActiveTab('floorplans'),
                },
              ];

              // D017: only render the grid when at least one panel has approved media.
              // When all panels are unavailable, show a compact manufacturer resource block instead.
              const anyPanelAvailable = panels.some((p) => p.available && p.slot);

              if (!anyPanelAvailable) {
                return <ManufacturerResourceBlock aircraft={aircraft} />;
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {panels.map((panel) => (
                    <button
                      key={panel.label}
                      onClick={panel.onClick}
                      className="relative group overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--gold))]"
                      style={{ borderRadius: '4px', aspectRatio: '16/9' }}
                      aria-label={`View ${panel.label}`}
                    >
                      {panel.available && panel.slot ? (
                        <img
                          src={`/airo-assets/images/${panel.slot}`}
                          alt={panel.description}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                          width={700}
                          height={394}
                        />
                      ) : (
                        <div className="w-full h-full bg-[hsl(var(--navy))] border border-[hsl(var(--gold)/0.15)] flex items-center justify-center">
                          <Eye className="w-8 h-8 text-[hsl(var(--gold)/0.3)]" />
                        </div>
                      )}
                      {/* Dark gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />
                      {/* Label */}
                      <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 pointer-events-none">
                        <p className="text-sm font-normal text-[hsl(var(--gold))] leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                          {panel.label}
                        </p>
                      </div>
                      {/* Hover ring */}
                      <div className="absolute inset-0 border-2 border-transparent group-hover:border-[hsl(var(--gold)/0.5)] transition-all duration-200 pointer-events-none" style={{ borderRadius: '4px' }} />
                    </button>
                  ))}
                </div>
              );
            })()}
            {/* Disclaimer */}
            <p className="mt-3 text-[8px] text-[hsl(var(--ivory)/0.3)] text-center" style={{ fontFamily: 'var(--font-sans)' }}>
              {showroom_detail.heroImageDisclaimer}
            </p>
          </div>

          {/* Altivelor Cabin Experience — Directive 012B */}
          <div className="border-t border-[hsl(var(--gold)/0.1)] bg-[hsl(var(--navy))]">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-8">
              <div className="flex items-baseline gap-3 mb-6">
                <h2 className="text-lg font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
                  Altivelor Cabin Experience
                </h2>
                <span className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  {aircraft.fullName}
                </span>
              </div>
              <AltivelorCabinExperience aircraft={aircraft} initialHeightIn={personHeightIn} />
            </div>
          </div>
        </section>
        {/* 10-tab detail section */}
        <section className="bg-[hsl(var(--ivory))] py-12">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            {/* Tab nav — scrollable on mobile */}
            <div className="overflow-x-auto -mx-6 px-6 lg:mx-0 lg:px-0">
              <div className="flex gap-0 border-b border-[hsl(var(--gold)/0.4)] mb-8 min-w-max lg:min-w-0">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={[
                      'px-4 py-3 text-[9px] tracking-[0.15em] uppercase transition-all duration-200 border-b-2 -mb-px whitespace-nowrap',
                      activeTab === tab.id
                        ? 'border-[hsl(var(--navy))] text-[hsl(var(--navy))]'
                        : 'border-transparent text-[hsl(var(--navy)/0.4)] hover:text-[hsl(var(--navy)/0.7)]',
                    ].join(' ')}
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
              >

                {/* ── OVERVIEW ── */}
                {activeTab === 'overview' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    <div>
                      <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-4" style={{ fontFamily: 'var(--font-heading)' }}>Cabin Highlights</h2>
                      <ul className="space-y-0">
                        {aircraft.cabinHighlights.map((h) => (
                          <li key={h} className="flex items-start gap-3 py-3 border-b border-[hsl(var(--gold)/0.2)]">
                            <Check className="w-4 h-4 text-[hsl(var(--gold))] flex-shrink-0 mt-0.5" />
                            <span className="text-sm text-[hsl(var(--navy)/0.8)]" style={{ fontFamily: 'var(--font-sans)' }}>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-4" style={{ fontFamily: 'var(--font-heading)' }}>About This Aircraft</h2>
                      <p className="text-sm text-[hsl(var(--navy)/0.7)] leading-relaxed mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                        {aircraft.description}
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Introduced</p>
                          <p className="text-2xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{aircraft.introduced}</p>
                        </div>
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Category</p>
                          <p className="text-sm font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{aircraft.cabinClass}</p>
                        </div>
                        {costs.newListPriceUsdM && (
                          <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                            <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                              New List Price{costs.listPriceSourceNote == null ? ' †' : ''}
                            </p>
                            <p className="text-xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{formatUsdM(costs.newListPriceUsdM)}</p>
                            {costs.listPriceSourceNote == null && (
                              <p className="text-[8px] text-[hsl(var(--ivory)/0.35)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>† Indicative — no dated manufacturer source on file</p>
                            )}
                          </div>
                        )}
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Max Range</p>
                          <p className="text-xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{aircraft.maxRangeNm.toLocaleString()} nm</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── EXTERIOR ── */}
                {activeTab === 'exterior' && (
                  <div>
                    <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Exterior Photography</h2>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                      Manufacturer-authorized exterior photography. Images shown are representative of the model; actual aircraft may vary by configuration and livery.
                    </p>
                    {(() => {
                      const exteriorZones = aircraft.mediaZones.filter((z) => z.zone.toLowerCase().includes('exterior'));
                      if (exteriorZones.length === 0) {
                        return <MediaPlaceholder zone="Exterior" description={`${aircraft.fullName} exterior photography — pending manufacturer authorization`} />;
                      }
                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {exteriorZones.map((zone) => (
                            <div key={zone.slot}>
                              <MediaPlaceholder zone={zone.zone} description={zone.description} />
                              <p className="mt-1 text-[8px] text-[hsl(var(--navy)/0.4)] italic" style={{ fontFamily: 'var(--font-sans)' }}>{zone.sourceNote}</p>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* ── CABIN WALKTHROUGH ── */}
                {activeTab === 'walkthrough' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-xl font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Cabin Walkthrough</h2>
                      {aircraft.has360Tour && aircraft.tourNote && (
                        <a
                          href={`https://www.gulfstream.com/en/aircraft/gulfstream-${aircraft.id}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.5)] hover:text-[hsl(var(--navy))] transition-colors border-b border-[hsl(var(--navy)/0.2)] pb-px"
                          style={{ fontFamily: 'var(--font-sans)' }}
                        >
                          Virtual tour on manufacturer site <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                      Navigate through each documented cabin zone. Use thumbnails, arrow keys, or the fullscreen viewer.
                    </p>
                    <AircraftGallery aircraft={aircraft} />
                  </div>
                )}

                {/* ── FLOOR PLANS ── */}
                {activeTab === 'floorplans' && (
                  <div>
                    <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Cabin Configurations</h2>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                      Documented cabin configurations for the {aircraft.fullName}. Select a layout to view. Use Compare to view two configurations side by side.
                    </p>
                    <FloorPlanViewer aircraft={aircraft} />
                  </div>
                )}

                {/* ── PASSENGER EXPERIENCE ── */}
                {activeTab === 'passenger' && (
                  <div>
                    <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Passenger Experience</h2>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      Passenger imagery is illustrative. Realistic passenger imagery supplements accurate dimensional comparisons — it does not replace them.
                    </p>

                    {/* Lifestyle photography grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                      <div className="relative overflow-hidden" style={{ borderRadius: '2px', aspectRatio: '4/3' }}>
                        <img
                          src="/airo-assets/images/showroom/passenger-lifestyle-1"
                          alt="Passenger relaxing in private jet cabin"
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                        <p className="absolute bottom-3 left-3 text-white/80 text-[10px]" style={{ fontFamily: 'var(--font-sans)' }}>
                          Cabin comfort — illustrative
                        </p>
                      </div>
                      <div className="grid grid-rows-2 gap-4">
                        <div className="relative overflow-hidden" style={{ borderRadius: '2px' }}>
                          <img
                            src="/airo-assets/images/showroom/passenger-lifestyle-2"
                            alt="Passenger dining and working in private jet"
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                          <p className="absolute bottom-2 left-2 text-white/80 text-[10px]" style={{ fontFamily: 'var(--font-sans)' }}>
                            Dining service — illustrative
                          </p>
                        </div>
                        <div className="relative overflow-hidden" style={{ borderRadius: '2px' }}>
                          <img
                            src="/airo-assets/images/showroom/passenger-lifestyle-3"
                            alt="Passengers in private jet stateroom"
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                          <p className="absolute bottom-2 left-2 text-white/80 text-[10px]" style={{ fontFamily: 'var(--font-sans)' }}>
                            Stateroom — illustrative
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Dimensional cross-section — no cartoon figure */}
                    <div className="bg-[hsl(var(--navy))] p-6" style={{ borderRadius: '2px' }}>
                      <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
                        Cabin Cross-Section — Dimensional Reference
                      </p>
                      <AltivelorCabinExperience aircraft={aircraft} initialHeightIn={personHeightIn} />
                    </div>

                    {/* Seating data */}
                    <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { label: 'Typical Seating', value: `${aircraft.typicalSeats}` },
                        { label: 'Maximum Seating', value: `${aircraft.maxSeats}` },
                        { label: 'Sleeping Berths', value: aircraft.sleepingBerths ? `${aircraft.sleepingBerths}` : 'N/A' },
                        { label: 'Cabin Altitude', value: aircraft.cabinAltitudeFt ? `${aircraft.cabinAltitudeFt.toLocaleString()} ft` : 'N/A' },
                      ].map((stat) => (
                        <div key={stat.label} className="bg-white border border-[hsl(var(--gold)/0.2)] p-4 text-center" style={{ borderRadius: '2px' }}>
                          <p className="text-xl font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>{stat.value}</p>
                          <p className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.45)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>{stat.label}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-[9px] italic text-[hsl(var(--navy)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>
                      Photography shown is representative and not aircraft-specific. Exact aircraft identity, configuration and commercial usage rights must be verified before incorporation into Altivelor commercial materials.
                    </p>
                  </div>
                )}

                {/* ── CABIN DIMENSIONS ── */}
                {activeTab === 'dimensions' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    <div>
                      <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-6" style={{ fontFamily: 'var(--font-heading)' }}>Cabin Dimensions</h2>
                      <div className="space-y-0">
                        {[
                          { label: 'Cabin Height', value: formatDimension(aircraft.cabinHeightIn) },
                          { label: 'Cabin Width', value: formatDimension(aircraft.cabinWidthIn) },
                          { label: 'Cabin Length', value: formatDimension(aircraft.cabinLengthIn) },
                          ...(aircraft.aisleHeightIn != null ? [{ label: 'Aisle Height', value: formatDimension(aircraft.aisleHeightIn) }] : []),
                          { label: 'Aisle Width', value: formatDimension(aircraft.aisleWidthIn) },
                          { label: 'Typical Seating', value: `${aircraft.typicalSeats} passengers` },
                          { label: 'Maximum Seating', value: `${aircraft.maxSeats} passengers` },
                          { label: 'Sleeping Berths', value: aircraft.sleepingBerths ? `${aircraft.sleepingBerths} berths` : 'Not available' },
                          { label: 'Baggage Volume', value: `${aircraft.baggageVolumeCuFt} cu ft` },
                          { label: 'In-Flight Baggage', value: aircraft.baggageAccessInFlight ? 'Accessible in flight' : 'Not accessible in flight' },
                          { label: 'Cabin Altitude', value: aircraft.cabinAltitudeFt ? `${aircraft.cabinAltitudeFt.toLocaleString()} ft at max cruise` : 'Not documented' },
                        ].map((row, i) => (
                          <div key={row.label} className={['flex items-center justify-between py-3 px-4', i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'].join(' ')}>
                            <span className="text-xs text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                            <span className="text-xs font-medium text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{row.value}</span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-4 text-[9px] italic text-[hsl(var(--navy)/0.4)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                        {aircraft.dimensionNote}
                      </p>
                    </div>
                    <div>
                      <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-6" style={{ fontFamily: 'var(--font-heading)' }}>Cross-Section View</h2>
                      <div className="bg-[hsl(var(--navy))] p-6" style={{ borderRadius: '2px' }}>
                        <AltivelorCabinExperience aircraft={aircraft} initialHeightIn={personHeightIn} />
                      </div>
                      <p className="mt-3 text-[9px] italic text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                        {aircraft.floorPlanNote}
                      </p>
                    </div>
                  </div>
                )}

                {/* ── PERFORMANCE ── */}
                {activeTab === 'performance' && (
                  <div className="max-w-xl">
                    <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Performance Reference</h2>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      {showroom_detail.performanceDisclaimer}
                    </p>
                    <div className="bg-[hsl(var(--navy))] p-6" style={{ borderRadius: '2px' }}>
                      {[
                        { label: 'Maximum Range', value: `${aircraft.maxRangeNm.toLocaleString()} nm`, note: aircraft.rangeNote ?? showroom_detail.performanceRangeNote },
                        { label: 'Max Cruise Speed', value: `${aircraft.maxCruiseSpeedKtas} KTAS`, note: showroom_detail.performanceSpeedNote },
                        { label: 'Maximum Altitude', value: `${aircraft.maxAltitudeFt.toLocaleString()} ft`, note: showroom_detail.performanceAltitudeNote },
                        { label: 'Cabin Altitude', value: aircraft.cabinAltitudeFt ? `${aircraft.cabinAltitudeFt.toLocaleString()} ft at max cruise` : 'Not documented', note: 'Lower cabin altitude reduces passenger fatigue on long flights.' },
                        ...(aircraft.takeoffFieldLengthFt != null ? [{ label: 'Takeoff Field Length', value: `${aircraft.takeoffFieldLengthFt.toLocaleString()} ft`, note: 'At MTOW, ISA conditions, sea level. Shorter field length enables access to more airports.' }] : []),
                      ].map((row, i, arr) => (
                        <div key={row.label} className={['py-4', i < arr.length - 1 ? 'border-b border-[hsl(var(--gold)/0.15)]' : ''].join(' ')}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-[hsl(var(--ivory)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                            <span className="text-lg font-normal text-[hsl(var(--gold))] tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>{row.value}</span>
                          </div>
                          <p className="text-[9px] text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.note}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── RANGE MAP ── */}
                {activeTab === 'range' && (
                  <div>
                    <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Range Screening</h2>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      Select your home city to visualize which destinations fall within this aircraft's published maximum range. Hover any city dot to see the great-circle distance. Use Mission Studio for detailed multi-leg mission planning.
                    </p>
                    <AircraftRangeMap
                      aircraft={aircraft}
                      compareAircraft={
                        // For King Air variants, auto-compare the family
                        ['king-air-260', 'king-air-360', 'king-air-360er'].includes(aircraft.id)
                          ? SHOWROOM_AIRCRAFT.filter(
                              (a) =>
                                ['king-air-260', 'king-air-360', 'king-air-360er'].includes(a.id) &&
                                a.id !== aircraft.id
                            )
                          : []
                      }
                      className="w-full mb-8"
                    />
                    <RangeIntelligencePanel
                      aircraft={aircraft}
                      compareAircraft={
                        ['king-air-260', 'king-air-360', 'king-air-360er'].includes(aircraft.id)
                          ? SHOWROOM_AIRCRAFT.filter(
                              (a) =>
                                ['king-air-260', 'king-air-360', 'king-air-360er'].includes(a.id) &&
                                a.id !== aircraft.id
                            )
                          : []
                      }
                      initialCityId="nashville-tn"
                      className="w-full"
                    />
                  </div>
                )}

                {/* ── OWNERSHIP ECONOMICS ── */}
                {activeTab === 'economics' && (
                  <div>
                    <div className="flex items-start justify-between mb-2 flex-wrap gap-4">
                      <h2 className="text-xl font-normal text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-heading)' }}>Ownership Economics</h2>
                      <div className="flex gap-2 flex-wrap">
                        <Link
                          to={`/ownership-intelligence?aircraft=${aircraft.id}`}
                          className="flex items-center gap-2 px-4 py-2 text-[9px] tracking-[0.15em] uppercase bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                        >
                          <Calculator className="w-3.5 h-3.5" />
                          Full Ownership Calculator
                        </Link>
                        <Link
                          to={`/charter-network?aircraft=${aircraft.id}`}
                          className="flex items-center gap-2 px-4 py-2 text-[9px] tracking-[0.15em] uppercase border border-[hsl(var(--navy))] text-[hsl(var(--navy))] hover:bg-[hsl(var(--navy))] hover:text-[hsl(var(--ivory))] transition-all duration-200"
                          style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                        >
                          <Plane className="w-3.5 h-3.5" />
                          Charter Analysis
                        </Link>
                      </div>
                    </div>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6 leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                      {costs.costNote}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                      {costs.newListPriceUsdM && (
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
                            New List Price{costs.listPriceSourceNote == null ? ' †' : ''}
                          </p>
                          <p className="text-2xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{formatUsdM(costs.newListPriceUsdM)}</p>
                          <p className="text-[8px] text-[hsl(var(--ivory)/0.3)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>
                            {costs.listPriceSourceNote ?? '† Indicative — no dated manufacturer source on file'}
                          </p>
                        </div>
                      )}
                      {costs.preOwnedRangeUsdM && costs.preOwnedYear && (
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Pre-Owned Range ({costs.preOwnedYear})</p>
                          <p className="text-2xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
                            {formatUsdM(costs.preOwnedRangeUsdM[0])} – {formatUsdM(costs.preOwnedRangeUsdM[1])}
                          </p>
                          <p className="text-[8px] text-[hsl(var(--ivory)/0.3)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>Market range — not an appraisal</p>
                        </div>
                      )}
                      {costs.annualFixedCostUsd && (
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Annual Fixed Costs</p>
                          <p className="text-2xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{formatUsd(costs.annualFixedCostUsd)}</p>
                          <p className="text-[8px] text-[hsl(var(--ivory)/0.3)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>Crew, insurance, hangar, mgmt</p>
                        </div>
                      )}
                      {costs.variableCostPerHourUsd && (
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Variable Cost / Hour</p>
                          <p className="text-2xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{formatUsd(costs.variableCostPerHourUsd)}</p>
                          <p className="text-[8px] text-[hsl(var(--ivory)/0.3)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>Fuel, maintenance, reserves</p>
                        </div>
                      )}
                      {costs.totalCostPerHourAt400Usd && (
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Total Cost / Hour (400 hrs)</p>
                          <p className="text-2xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{formatUsd(costs.totalCostPerHourAt400Usd)}</p>
                          <p className="text-[8px] text-[hsl(var(--ivory)/0.3)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>At 400 flight hours per year</p>
                        </div>
                      )}
                      {costs.charterGrossRatePerHourUsd && (
                        <div className="bg-[hsl(var(--navy))] p-5" style={{ borderRadius: '2px' }}>
                          <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>Charter Gross Rate / Hour</p>
                          <p className="text-2xl font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>{formatUsd(costs.charterGrossRatePerHourUsd)}</p>
                          <p className="text-[8px] text-[hsl(var(--ivory)/0.3)] mt-1" style={{ fontFamily: 'var(--font-sans)' }}>Indicative market rate</p>
                        </div>
                      )}
                    </div>

                    <div className="p-4 bg-[hsl(var(--warning)/0.06)] border border-[hsl(var(--warning)/0.3)]" style={{ borderRadius: '1px' }}>
                      <p className="text-[9px] text-[hsl(var(--navy)/0.6)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                        <strong>Important:</strong> All figures are indicative estimates only. They are not appraisals, offers, operator quotations or financial advice. Actual acquisition costs, operating costs and charter revenues depend on aircraft age, condition, configuration, operator, utilisation and market conditions at the time of transaction. Use the full Ownership Intelligence calculator for detailed modelling.
                      </p>
                    </div>
                  </div>
                )}

                {/* ── COMPARE ── */}
                {activeTab === 'compare' && (
                  <div>
                    <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Compare Aircraft</h2>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                      Add this aircraft to a side-by-side comparison with up to three others.
                    </p>
                    <div className="flex gap-3 flex-wrap mb-8">
                      <button
                        onClick={() => navigate(`/virtual-showroom/compare?ids=${aircraft.id}`)}
                        className="flex items-center gap-2 px-5 py-3 text-[10px] tracking-[0.15em] uppercase bg-[hsl(var(--navy))] text-[hsl(var(--ivory))] hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] transition-all duration-200"
                        style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                      >
                        <BarChart2 className="w-3.5 h-3.5" />
                        Open Comparison Tool
                      </button>
                    </div>

                    {/* Quick comparison with adjacent aircraft */}
                    {(prev || next) && (
                      <div>
                        <h3 className="text-sm font-normal text-[hsl(var(--navy)/0.6)] mb-4" style={{ fontFamily: 'var(--font-heading)' }}>Quick Comparison</h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs" style={{ fontFamily: 'var(--font-sans)' }}>
                            <thead>
                              <tr className="border-b border-[hsl(var(--gold)/0.4)]">
                                <th className="text-left py-3 px-4 text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)] font-normal">Specification</th>
                                <th className="text-right py-3 px-4 text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy))] font-normal bg-[hsl(var(--gold)/0.08)]">{aircraft.model}</th>
                                {prev && <th className="text-right py-3 px-4 text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)] font-normal">{prev.model}</th>}
                                {next && <th className="text-right py-3 px-4 text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.5)] font-normal">{next.model}</th>}
                              </tr>
                            </thead>
                            <tbody>
                              {[
                                { label: 'Cabin Height', fn: (a: typeof aircraft) => inchesToFtIn(a.cabinHeightIn) },
                                { label: 'Cabin Width', fn: (a: typeof aircraft) => inchesToFtIn(a.cabinWidthIn) },
                                { label: 'Max Range', fn: (a: typeof aircraft) => `${a.maxRangeNm.toLocaleString()} nm` },
                                { label: 'Passengers', fn: (a: typeof aircraft) => `Up to ${a.maxSeats}` },
                                { label: 'Sleeping', fn: (a: typeof aircraft) => a.sleepingBerths ? `${a.sleepingBerths} berths` : '—' },
                                { label: 'Cruise Speed', fn: (a: typeof aircraft) => `${a.maxCruiseSpeedKtas} KTAS` },
                              ].map((row, i) => (
                                <tr key={row.label} className={i % 2 === 0 ? 'bg-white' : 'bg-[hsl(var(--ivory))]'}>
                                  <td className="py-3 px-4 text-[hsl(var(--navy)/0.5)]">{row.label}</td>
                                  <td className="py-3 px-4 text-right font-medium text-[hsl(var(--navy))] bg-[hsl(var(--gold)/0.06)]">{row.fn(aircraft)}</td>
                                  {prev && <td className="py-3 px-4 text-right text-[hsl(var(--navy)/0.6)]">{row.fn(prev)}</td>}
                                  {next && <td className="py-3 px-4 text-right text-[hsl(var(--navy)/0.6)]">{row.fn(next)}</td>}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── DOCUMENTATION ── */}
                {activeTab === 'documentation' && (
                  <div>
                    <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>Manufacturer Documentation</h2>
                    <p className="text-xs text-[hsl(var(--navy)/0.5)] mb-6" style={{ fontFamily: 'var(--font-sans)' }}>
                      Links to manufacturer-published brochures, specification sheets and cabin guides. These are external links to manufacturer websites and are provided for reference only.
                    </p>

                    {aircraft.manufacturerDocs.length > 0 ? (
                      <div className="space-y-3 max-w-lg">
                        {aircraft.manufacturerDocs.map((doc) => {
                          const isRangeMap = doc.type === 'range-map';
                          return (
                            <a
                              key={doc.url}
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={[
                                'flex items-center justify-between p-4 border transition-colors group',
                                isRangeMap
                                  ? 'bg-[hsl(var(--navy)/0.04)] border-[hsl(var(--gold)/0.5)] hover:border-[hsl(var(--gold))]'
                                  : 'bg-white border-[hsl(var(--gold)/0.3)] hover:border-[hsl(var(--navy)/0.4)]',
                              ].join(' ')}
                              style={{ borderRadius: '2px' }}
                            >
                              <div className="flex items-center gap-3">
                                {isRangeMap
                                  ? <MapPin className="w-4 h-4 text-[hsl(var(--gold))]" />
                                  : <FileText className="w-4 h-4 text-[hsl(var(--gold))]" />
                                }
                                <div>
                                  <p className="text-sm text-[hsl(var(--navy))] group-hover:text-[hsl(var(--navy))]" style={{ fontFamily: 'var(--font-sans)' }}>{doc.label}</p>
                                  <p className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>
                                    {isRangeMap ? 'Interactive range calculator' : doc.type.replace('-', ' ')}
                                  </p>
                                </div>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-[hsl(var(--navy)/0.3)] group-hover:text-[hsl(var(--gold))] transition-colors" />
                            </a>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-[hsl(var(--navy)/0.4)] italic" style={{ fontFamily: 'var(--font-sans)' }}>
                        No manufacturer documentation links available for this aircraft.
                      </p>
                    )}

                    <div className="mt-8 p-4 bg-[hsl(var(--navy)/0.04)] border border-[hsl(var(--navy)/0.1)]" style={{ borderRadius: '2px' }}>
                      <p className="text-[9px] text-[hsl(var(--navy)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                        Altivelor is an independent marketplace. Links to manufacturer websites are provided for reference only. Altivelor is not affiliated with, endorsed by, or acting as an agent for any aircraft manufacturer. All manufacturer trademarks and content remain the property of their respective owners.
                      </p>
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* Features section (always visible below tabs) */}
        <section className="bg-white py-10 border-t border-[hsl(var(--gold)/0.2)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
            <h2 className="text-xl font-normal text-[hsl(var(--navy))] mb-6" style={{ fontFamily: 'var(--font-heading)' }}>Cabin Features</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-0">
              {(Object.keys(FEATURE_LABELS) as (keyof CabinFeatures)[]).map((key, i) => {
                const level = aircraft.features[key];
                return (
                  <div key={key} className={['flex items-center gap-3 py-4 px-4 border-b border-[hsl(var(--gold)/0.15)]', i % 2 === 0 ? '' : 'bg-[hsl(var(--ivory)/0.5)]'].join(' ')}>
                    {FEATURE_LEVEL_ICON[level]}
                    <div>
                      <p className="text-xs text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>{FEATURE_LABELS[key]}</p>
                      <p className={['text-[9px]', level === 'standard' ? 'text-[hsl(var(--success))]' : level === 'available' ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--navy)/0.3)]'].join(' ')} style={{ fontFamily: 'var(--font-sans)' }}>
                        {FEATURE_LEVEL_LABEL(level)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex gap-5 text-xs text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
              <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[hsl(var(--success))]" /> {showroom_detail.featureLegendStandard}</span>
              <span className="flex items-center gap-1.5"><Minus className="w-3.5 h-3.5 text-[hsl(var(--gold))]" /> {showroom_detail.featureLegendAvailable}</span>
              <span className="flex items-center gap-1.5"><X className="w-3.5 h-3.5 opacity-30" /> {showroom_detail.featureLegendNotAvailable}</span>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
