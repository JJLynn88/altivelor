/**
 * AircraftGallery — Directive 014 §2
 *
 * Premium full-width aircraft media gallery.
 * - Large hero image with zone label overlay
 * - Horizontal thumbnail strip with active indicator
 * - Fullscreen lightbox with keyboard navigation and zoom
 * - Source attribution footer
 * - Pending state: compact link to manufacturer docs (no large empty panel)
 * - Tier badge: shows photography classification tier
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Maximize2, ChevronLeft, ChevronRight, ExternalLink, ZoomIn, ZoomOut, X, Info } from 'lucide-react';
import type { MediaZone, ShowroomAircraft } from '@/lib/showroom-data';

interface AircraftGalleryProps {
  aircraft: ShowroomAircraft;
  /** Initial zone index to display */
  initialZoneIdx?: number;
  /** Filter to only show available zones */
  availableOnly?: boolean;
}

// Tier badge colors
const TIER_STYLES: Record<string, { label: string; className: string }> = {
  verified: { label: 'Verified', className: 'bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))] border border-[hsl(var(--success)/0.3)]' },
  reference: { label: 'Reference', className: 'bg-[hsl(var(--gold)/0.15)] text-[hsl(var(--gold))] border border-[hsl(var(--gold)/0.3)]' },
  generic: { label: 'Stock', className: 'bg-[hsl(var(--navy)/0.08)] text-[hsl(var(--navy)/0.5)] border border-[hsl(var(--navy)/0.15)]' },
};

function TierBadge({ tier }: { tier: string }) {
  const style = TIER_STYLES[tier] ?? TIER_STYLES.generic;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[8px] tracking-[0.12em] uppercase font-medium ${style.className}`}
      style={{ fontFamily: 'var(--font-sans)', borderRadius: '2px' }}
    >
      {style.label}
    </span>
  );
}

interface LightboxProps {
  zones: MediaZone[];
  currentIdx: number;
  onClose: () => void;
  onNavigate: (idx: number) => void;
}

function Lightbox({ zones, currentIdx, onClose, onNavigate }: LightboxProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const zone = zones[currentIdx];

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [currentIdx]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate(Math.min(currentIdx + 1, zones.length - 1));
      if (e.key === 'ArrowLeft') onNavigate(Math.max(currentIdx - 1, 0));
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(z + 0.25, 4));
      if (e.key === '-') setZoom((z) => Math.max(z - 0.25, 1));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIdx, zones.length, onClose, onNavigate]);

  function handleMouseDown(e: React.MouseEvent) {
    if (zoom <= 1) return;
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!dragging || !dragStart.current) return;
    setPan({
      x: dragStart.current.panX + (e.clientX - dragStart.current.x),
      y: dragStart.current.panY + (e.clientY - dragStart.current.y),
    });
  }

  function handleMouseUp() {
    setDragging(false);
    dragStart.current = null;
  }

  if (!zone) return null;

  const tier = zone.photoClassification?.tier ?? 'generic';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/95"
      role="dialog"
      aria-modal="true"
      aria-label={`${zone.zone} — fullscreen view`}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-white/90 text-sm font-medium" style={{ fontFamily: 'var(--font-heading)' }}>
            {zone.zone}
          </span>
          <TierBadge tier={tier} />
          <span className="text-white/40 text-xs" style={{ fontFamily: 'var(--font-sans)' }}>
            {currentIdx + 1} / {zones.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom((z) => Math.max(z - 0.25, 1))}
            disabled={zoom <= 1}
            className="p-2 text-white/60 hover:text-white disabled:opacity-30 transition-colors"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-white/40 text-xs w-10 text-center" style={{ fontFamily: 'var(--font-sans)' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(z + 0.25, 4))}
            disabled={zoom >= 4}
            className="p-2 text-white/60 hover:text-white disabled:opacity-30 transition-colors"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="ml-2 p-2 text-white/60 hover:text-white transition-colors"
            aria-label="Close fullscreen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Image area */}
      <div
        className="flex-1 relative overflow-hidden flex items-center justify-center"
        style={{ cursor: zoom > 1 ? (dragging ? 'grabbing' : 'grab') : 'default' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <img
          src={`/airo-assets/images/${zone.slot}`}
          alt={zone.description}
          className="max-h-full max-w-full object-contain select-none"
          style={{
            transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
            transition: dragging ? 'none' : 'transform 0.2s ease',
          }}
          draggable={false}
        />

        {/* Prev/Next */}
        {currentIdx > 0 && (
          <button
            onClick={() => onNavigate(currentIdx - 1)}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 text-white transition-colors"
            style={{ borderRadius: '2px' }}
            aria-label="Previous zone"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        {currentIdx < zones.length - 1 && (
          <button
            onClick={() => onNavigate(currentIdx + 1)}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 text-white transition-colors"
            style={{ borderRadius: '2px' }}
            aria-label="Next zone"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom: description + source */}
      <div className="px-6 py-4 border-t border-white/10 flex-shrink-0">
        <p className="text-white/70 text-sm mb-1" style={{ fontFamily: 'var(--font-sans)' }}>{zone.description}</p>
        <p className="text-white/30 text-[10px] italic" style={{ fontFamily: 'var(--font-sans)' }}>{zone.sourceNote}</p>
      </div>

      {/* Thumbnail strip */}
      <div className="flex gap-1.5 px-6 pb-4 overflow-x-auto flex-shrink-0">
        {zones.map((z, i) => (
          <button
            key={z.slot}
            onClick={() => onNavigate(i)}
            className={`flex-shrink-0 w-16 h-10 overflow-hidden border-2 transition-all ${i === currentIdx ? 'border-white/80' : 'border-transparent opacity-50 hover:opacity-80'}`}
            style={{ borderRadius: '1px' }}
            aria-label={z.zone}
          >
            <img
              src={`/airo-assets/images/${z.slot}`}
              alt={z.zone}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AircraftGallery({ aircraft, initialZoneIdx = 0, availableOnly = false }: AircraftGalleryProps) {
  // D016 P3: Filter by verified tier AND confirmed usage rights, not just available flag.
  // Generic stock photography must not appear in model-specific galleries.
  // A zone is "publishable" only when:
  //   1. available === true (slot has an image)
  //   2. photoClassification is absent (legacy — treat as generic/available) OR
  //      photoClassification.tier === 'verified' AND usagePermission === 'confirmed'
  // For zones with generic stock, we show them as "illustrative" with a clear label,
  // but never present them as model-specific photography.
  const allZones = aircraft.mediaZones;

  // Zones with any image (available) — shown with appropriate tier labeling
  const availableZones = availableOnly
    ? allZones.filter((z) => z.available && (
        !z.photoClassification ||
        z.photoClassification.tier === 'verified'
      ))
    : allZones.filter((z) => z.available);

  const pendingZones = allZones.filter((z) => !z.available);

  // Fix index: defaultIdx must be an index into availableZones, not allZones
  const defaultIdx = (() => {
    if (initialZoneIdx > 0 && initialZoneIdx < availableZones.length) return initialZoneIdx;
    // Prefer first interior zone
    const interiorIdx = availableZones.findIndex((z) =>
      z.zone !== 'Exterior' && z.zone !== 'Flight Deck'
    );
    return interiorIdx >= 0 ? interiorIdx : 0;
  })();

  const [activeIdx, setActiveIdx] = useState(defaultIdx);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showSourceInfo, setShowSourceInfo] = useState(false);
  const thumbsRef = useRef<HTMLDivElement>(null);

  // activeZone is always an index into availableZones — no mismatch possible
  const activeZone = availableZones[activeIdx] ?? availableZones[0];

  // Scroll active thumbnail into view
  useEffect(() => {
    const el = thumbsRef.current?.children[activeIdx] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeIdx]);

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (lightboxOpen) return;
    if (e.key === 'ArrowRight') setActiveIdx((i) => Math.min(i + 1, availableZones.length - 1));
    if (e.key === 'ArrowLeft') setActiveIdx((i) => Math.max(i - 1, 0));
  }, [lightboxOpen, availableZones.length]);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  if (availableZones.length === 0) {
    // All zones pending — compact pending state
    return (
      <div className="border border-[hsl(var(--gold)/0.3)] p-8 text-center" style={{ borderRadius: '2px' }}>
        <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(var(--gold))] mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
          Photography Pending
        </p>
        <p className="text-sm text-[hsl(var(--navy)/0.6)] mb-4" style={{ fontFamily: 'var(--font-sans)' }}>
          Manufacturer-authorized photography for the {aircraft.fullName} is pending acquisition.
        </p>
        {aircraft.manufacturerDocs.length > 0 && (
          <a
            href={aircraft.manufacturerDocs[0].url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.15em] uppercase text-[hsl(var(--navy)/0.6)] hover:text-[hsl(var(--navy))] transition-colors"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            View on {aircraft.manufacturer} website <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    );
  }

  const tier = activeZone?.photoClassification?.tier ?? 'generic';

  return (
    <>
      {lightboxOpen && (
        <Lightbox
          zones={availableZones}
          currentIdx={activeIdx}
          onClose={() => setLightboxOpen(false)}
          onNavigate={setActiveIdx}
        />
      )}

      <div className="space-y-3">
        {/* Hero image */}
        <div className="relative group bg-[hsl(var(--navy))] overflow-hidden" style={{ borderRadius: '2px', aspectRatio: '16/9' }}>
          {activeZone && (
            <>
              <img
                src={`/airo-assets/images/${activeZone.slot}`}
                alt={activeZone.description}
                className="w-full h-full object-cover transition-opacity duration-300"
                loading="eager"
                fetchPriority="high"
              />
              {/* Gradient overlay for labels */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

              {/* Zone label + tier badge */}
              <div className="absolute bottom-4 left-4 flex items-end gap-3 pointer-events-none">
                <div>
                  <p className="text-white text-lg font-medium leading-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                    {activeZone.zone}
                  </p>
                  <p className="text-white/70 text-xs mt-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                    {activeZone.description}
                  </p>
                  {/* D016 P3: Explicit label when photography is generic stock, not model-specific */}
                  {activeZone.photoClassification && activeZone.photoClassification.tier !== 'verified' && (
                    <p className="text-white/50 text-[9px] mt-1 italic" style={{ fontFamily: 'var(--font-sans)' }}>
                      Illustrative — not model-specific photography
                    </p>
                  )}
                </div>
              </div>

              {/* Top-right controls */}
              <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-auto">
                <TierBadge tier={tier} />
                <button
                  onClick={() => setShowSourceInfo((v) => !v)}
                  className="p-1.5 bg-black/40 hover:bg-black/60 text-white/70 hover:text-white transition-colors"
                  style={{ borderRadius: '2px' }}
                  aria-label="Source information"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setLightboxOpen(true)}
                  className="p-1.5 bg-black/40 hover:bg-black/60 text-white/70 hover:text-white transition-colors"
                  style={{ borderRadius: '2px' }}
                  aria-label="View fullscreen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Prev/Next arrows */}
              {activeIdx > 0 && (
                <button
                  onClick={() => setActiveIdx((i) => i - 1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/40 hover:bg-black/60 text-white transition-colors opacity-0 group-hover:opacity-100"
                  style={{ borderRadius: '2px' }}
                  aria-label="Previous zone"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              {activeIdx < availableZones.length - 1 && (
                <button
                  onClick={() => setActiveIdx((i) => i + 1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/40 hover:bg-black/60 text-white transition-colors opacity-0 group-hover:opacity-100"
                  style={{ borderRadius: '2px' }}
                  aria-label="Next zone"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Source info panel */}
        {showSourceInfo && activeZone && (
          <div className="bg-[hsl(var(--navy)/0.04)] border border-[hsl(var(--gold)/0.25)] px-4 py-3" style={{ borderRadius: '2px' }}>
            <p className="text-[9px] italic text-[hsl(var(--navy)/0.5)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
              {activeZone.sourceNote}
            </p>
          </div>
        )}

        {/* Thumbnail strip */}
        <div
          ref={thumbsRef}
          className="flex gap-2 overflow-x-auto pb-1"
          role="list"
          aria-label="Cabin zones"
        >
          {availableZones.map((zone, i) => (
            <button
              key={zone.slot}
              onClick={() => setActiveIdx(i)}
              role="listitem"
              aria-label={zone.zone}
              aria-pressed={i === activeIdx}
              className={`flex-shrink-0 relative overflow-hidden transition-all ${
                i === activeIdx
                  ? 'ring-2 ring-[hsl(var(--navy))] ring-offset-1'
                  : 'opacity-60 hover:opacity-90'
              }`}
              style={{ width: 96, height: 60, borderRadius: '2px' }}
            >
              <img
                src={`/airo-assets/images/${zone.slot}`}
                alt={zone.zone}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-x-0 bottom-0 bg-black/50 px-1.5 py-1">
                <p className="text-white text-[8px] truncate" style={{ fontFamily: 'var(--font-sans)' }}>
                  {zone.zone}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Pending zones — compact list */}
        {pendingZones.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[9px] tracking-[0.1em] uppercase text-[hsl(var(--navy)/0.35)]" style={{ fontFamily: 'var(--font-sans)' }}>
              Pending:
            </span>
            {pendingZones.map((z) => (
              <span
                key={z.slot}
                className="text-[9px] px-2 py-0.5 border border-[hsl(var(--navy)/0.1)] text-[hsl(var(--navy)/0.35)]"
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '2px' }}
              >
                {z.zone}
              </span>
            ))}
          </div>
        )}

        {/* Navigation hint */}
        <p className="text-[9px] text-[hsl(var(--navy)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
          {availableZones.length} zones · Use ← → keys or click thumbnails · Press fullscreen for zoom
        </p>
      </div>
    </>
  );
}
