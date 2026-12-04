/**
 * FloorPlanViewer — Directive 014 §3
 *
 * Interactive cabin configuration viewer.
 * - Configuration selector tabs
 * - Full-width floor plan display with zoom
 * - Passenger capacity and sleeping berths per config
 * - Compact pending state (not a large empty panel)
 * - Side-by-side comparison mode (up to 2 configs)
 * - Source attribution
 * - External link to manufacturer documentation
 */

import { useState } from 'react';
import { ZoomIn, ZoomOut, ExternalLink, Users, Moon, LayoutGrid, Columns2 } from 'lucide-react';
import { resolveFloorPlanUrl } from '@/lib/aircraft-media-resolver';
import type { FloorPlanConfig, ShowroomAircraft } from '@/lib/showroom-data';

interface FloorPlanViewerProps {
  aircraft: ShowroomAircraft;
}

function ConfigMeta({ config }: { config: FloorPlanConfig }) {
  return (
    <div className="flex flex-wrap gap-4 mt-3">
      {config.passengerCount != null && (
        <div className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-[hsl(var(--gold))]" />
          <span className="text-xs text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>
            {config.passengerCount} passengers
          </span>
        </div>
      )}
      {config.sleepingBerths != null && config.sleepingBerths > 0 && (
        <div className="flex items-center gap-1.5">
          <Moon className="w-3.5 h-3.5 text-[hsl(var(--gold))]" />
          <span className="text-xs text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>
            Sleeping for {config.sleepingBerths}
          </span>
        </div>
      )}
      {config.zones && config.zones.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <LayoutGrid className="w-3.5 h-3.5 text-[hsl(var(--gold))] flex-shrink-0" />
          <span className="text-xs text-[hsl(var(--navy)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>
            {config.zones.join(' · ')}
          </span>
        </div>
      )}
    </div>
  );
}

interface FloorPlanImageProps {
  config: FloorPlanConfig;
  aircraft: ShowroomAircraft;
  zoom: number;
}

function FloorPlanImage({ config, aircraft, zoom }: FloorPlanImageProps) {
  const url = resolveFloorPlanUrl(aircraft, config);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (!url || failedUrl === url) {
    // Compact pending state — not a large empty panel
    return (
      <div className="border border-dashed border-[hsl(var(--gold)/0.3)] bg-[hsl(var(--ivory))] p-6" style={{ borderRadius: '2px' }}>
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-[hsl(var(--gold)/0.1)] border border-[hsl(var(--gold)/0.2)]" style={{ borderRadius: '2px' }}>
            <LayoutGrid className="w-4 h-4 text-[hsl(var(--gold))]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[hsl(var(--navy)/0.7)] mb-1" style={{ fontFamily: 'var(--font-sans)' }}>
              {config.label} — floor plan pending
            </p>
            <p className="text-xs text-[hsl(var(--navy)/0.45)] leading-relaxed mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
              {config.description}
            </p>
            <p className="text-[9px] italic text-[hsl(var(--navy)/0.35)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
              {config.sourceNote}
            </p>
            {aircraft.manufacturerDocs.length > 0 && (
              <a
                href={aircraft.manufacturerDocs[0].url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.12em] uppercase text-[hsl(var(--navy)/0.5)] hover:text-[hsl(var(--navy))] transition-colors border-b border-[hsl(var(--navy)/0.2)] pb-px"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                View on {aircraft.manufacturer} website <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden bg-white border border-[hsl(var(--gold)/0.2)]" style={{ borderRadius: '2px' }}>
      <div className="overflow-auto" style={{ maxHeight: 480 }}>
        <img
          src={url}
          onError={() => setFailedUrl(url)}
          alt={`${config.label} floor plan`}
          className="w-full h-auto object-contain"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'top left', transition: 'transform 0.2s ease' }}
          loading="lazy"
        />
      </div>
    </div>
  );
}

export default function FloorPlanViewer({ aircraft }: FloorPlanViewerProps) {
  const configs = aircraft.floorPlanConfigs;
  const [activeIdx, setActiveIdx] = useState(0);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIdx, setCompareIdx] = useState(Math.min(1, configs.length - 1));
  const [zoom, setZoom] = useState(1);

  if (configs.length === 0) {
    return (
      <div className="border border-dashed border-[hsl(var(--gold)/0.3)] p-6 text-center" style={{ borderRadius: '2px' }}>
        <p className="text-sm text-[hsl(var(--navy)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
          No cabin configurations documented for this aircraft.
        </p>
        {aircraft.manufacturerDocs.length > 0 && (
          <a
            href={aircraft.manufacturerDocs[0].url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-3 text-[10px] tracking-[0.12em] uppercase text-[hsl(var(--navy)/0.5)] hover:text-[hsl(var(--navy))] transition-colors"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            View on {aircraft.manufacturer} website <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    );
  }

  const activeConfig = configs[activeIdx];
  const compareConfig = configs[compareIdx];

  return (
    <div className="space-y-5">
      {/* Config selector + controls */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex gap-2 flex-wrap">
          {configs.map((cfg, i) => (
            <button
              key={cfg.slot}
              onClick={() => { setActiveIdx(i); setCompareMode(false); }}
              className={[
                'px-4 py-2 text-[9px] tracking-[0.1em] uppercase border transition-colors',
                activeIdx === i && !compareMode
                  ? 'border-[hsl(var(--navy))] bg-[hsl(var(--navy))] text-[hsl(var(--ivory))]'
                  : 'border-[hsl(var(--gold)/0.4)] text-[hsl(var(--navy)/0.6)] hover:border-[hsl(var(--navy)/0.4)]',
              ].join(' ')}
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {configs.length >= 2 && (
            <button
              onClick={() => setCompareMode((v) => !v)}
              className={[
                'flex items-center gap-1.5 px-3 py-2 text-[9px] tracking-[0.1em] uppercase border transition-colors',
                compareMode
                  ? 'border-[hsl(var(--secondary))] bg-[hsl(var(--secondary))] text-white'
                  : 'border-[hsl(var(--gold)/0.4)] text-[hsl(var(--navy)/0.6)] hover:border-[hsl(var(--navy)/0.4)]',
              ].join(' ')}
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              <Columns2 className="w-3 h-3" />
              Compare
            </button>
          )}
          <button
            onClick={() => setZoom((z) => Math.max(z - 0.25, 0.5))}
            disabled={zoom <= 0.5}
            className="p-2 border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--navy)/0.5)] hover:text-[hsl(var(--navy))] disabled:opacity-30 transition-colors"
            style={{ borderRadius: '1px' }}
            aria-label="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[9px] text-[hsl(var(--navy)/0.4)] w-8 text-center" style={{ fontFamily: 'var(--font-sans)' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(z + 0.25, 3))}
            disabled={zoom >= 3}
            className="p-2 border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--navy)/0.5)] hover:text-[hsl(var(--navy))] disabled:opacity-30 transition-colors"
            style={{ borderRadius: '1px' }}
            aria-label="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {compareMode && configs.length >= 2 ? (
        /* Side-by-side comparison */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left: active config */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex gap-1.5 flex-wrap">
                {configs.map((cfg, i) => (
                  <button
                    key={cfg.slot}
                    onClick={() => setActiveIdx(i)}
                    className={[
                      'px-2 py-1 text-[8px] tracking-[0.1em] uppercase border transition-colors',
                      activeIdx === i
                        ? 'border-[hsl(var(--navy))] bg-[hsl(var(--navy))] text-[hsl(var(--ivory))]'
                        : 'border-[hsl(var(--gold)/0.3)] text-[hsl(var(--navy)/0.5)] hover:border-[hsl(var(--navy)/0.3)]',
                    ].join(' ')}
                    style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                  >
                    {cfg.label}
                  </button>
                ))}
              </div>
            </div>
            <FloorPlanImage config={activeConfig} aircraft={aircraft} zoom={zoom} />
            <ConfigMeta config={activeConfig} />
          </div>

          {/* Right: compare config */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex gap-1.5 flex-wrap">
                {configs.map((cfg, i) => (
                  <button
                    key={cfg.slot}
                    onClick={() => setCompareIdx(i)}
                    className={[
                      'px-2 py-1 text-[8px] tracking-[0.1em] uppercase border transition-colors',
                      compareIdx === i
                        ? 'border-[hsl(var(--secondary))] bg-[hsl(var(--secondary))] text-white'
                        : 'border-[hsl(var(--gold)/0.3)] text-[hsl(var(--navy)/0.5)] hover:border-[hsl(var(--navy)/0.3)]',
                    ].join(' ')}
                    style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                  >
                    {cfg.label}
                  </button>
                ))}
              </div>
            </div>
            <FloorPlanImage config={compareConfig} aircraft={aircraft} zoom={zoom} />
            <ConfigMeta config={compareConfig} />
          </div>
        </div>
      ) : (
        /* Single config view */
        <div>
          <FloorPlanImage config={activeConfig} aircraft={aircraft} zoom={zoom} />
          <ConfigMeta config={activeConfig} />
          <p className="mt-3 text-[9px] italic text-[hsl(var(--navy)/0.35)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
            {aircraft.floorPlanNote}
          </p>
        </div>
      )}
    </div>
  );
}
