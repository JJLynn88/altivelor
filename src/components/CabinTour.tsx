import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';
import type { ShowroomAircraft } from '@/lib/showroom-data';
import { inchesToFtIn } from '@/lib/showroom-data';
import { normaliseSelection, resolveTour, stepZone } from '@/lib/cabin-tour';
import { RENDER_LABEL } from '@/lib/model-catalog';

const sans = { fontFamily: 'var(--font-sans)' } as const;

/**
 * Immersive cabin viewer: zone hotspots, thumbnails, previous/next, fullscreen, selectable configuration, floor-plan
 * position and sourced dimensions. State lives in the URL (?config=&zone=) so a reload or shared link returns to the
 * same view. Scenes are flat concept stills and are labelled as such; nothing here claims a 360-degree panorama.
 */
export default function CabinTour({ aircraft }: { aircraft: ShowroomAircraft }) {
  const tour = resolveTour(aircraft);
  const [params, setParams] = useSearchParams();
  const [failed, setFailed] = useState<string[]>([]);
  const [fullscreen, setFullscreen] = useState(false);
  const viewer = useRef<HTMLDivElement>(null);

  const select = useCallback((patch: { config?: string; zone?: string }) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (patch.config) { next.set('config', patch.config); next.delete('zone'); }
      if (patch.zone) next.set('zone', patch.zone);
      return next;
    }, { replace: true });
  }, [setParams]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === viewer.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  if (!tour) {
    return (
      <section aria-label="Cabin tour" className="bg-[hsl(var(--navy-deep))] px-6 py-12 text-center text-sm text-[hsl(var(--ivory)/0.7)]" style={sans}>
        No cabin imagery is available for the {aircraft.fullName} yet. Specifications and dimensions are shown below.
      </section>
    );
  }

  const { definition, single } = tour;
  const { config, zones, zone } = normaliseSelection(definition, params.get('config'), params.get('zone'));
  const go = (next: { id: string }) => select({ zone: next.id });
  const imageBroken = failed.includes(zone.image);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void viewer.current?.requestFullscreen?.().catch(() => setFullscreen((v) => !v));
  };
  const onKey = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(stepZone(zones, zone.id, 1)); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(stepZone(zones, zone.id, -1)); }
  };

  const passengers = config.passengers ?? (config.sourced ? undefined : aircraft.typicalSeats);
  const spec: [string, string][] = [
    ['Cabin length', inchesToFtIn(aircraft.cabinLengthIn)],
    ['Cabin width', inchesToFtIn(aircraft.cabinWidthIn)],
    ['Cabin height', inchesToFtIn(aircraft.cabinHeightIn)],
    [config.passengers != null || config.sourced ? 'Passengers' : 'Typical seating (published)', passengers != null ? String(passengers) : 'Not sourced'],
    ['Sleeping berths', config.sleepingBerths != null ? String(config.sleepingBerths) : config.sourced ? 'None published' : 'Not sourced'],
  ];

  return (
    <section aria-label="Virtual cabin tour" data-cabin-tour={aircraft.id} className="bg-[hsl(var(--navy-deep))] text-[hsl(var(--ivory))]" style={sans}>
      <div className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-0 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-[hsl(var(--gold)/0.25)] p-6 lg:border-b-0 lg:border-r lg:p-8">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[hsl(var(--gold))]">{aircraft.manufacturer}</p>
          <h2 className="mt-2 text-3xl" style={{ fontFamily: 'var(--font-heading)' }}>{aircraft.model}</h2>
          <p className="mt-1 text-xs text-[hsl(var(--ivory)/0.6)]">{aircraft.cabinClass}</p>

          {definition.configs.length > 1 && (
            <div className="mt-6" role="group" aria-label="Cabin configuration">
              <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--ivory)/0.55)]">Cabin configuration</p>
              <div className="flex flex-col gap-2">
                {definition.configs.map((c) => (
                  <button key={c.id} type="button" aria-pressed={c.id === config.id} onClick={() => select({ config: c.id })}
                    className={`border px-3 py-2 text-left text-sm ${c.id === config.id ? 'border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.12)]' : 'border-[hsl(var(--ivory)/0.2)] hover:border-[hsl(var(--gold)/0.6)]'}`}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="mt-3 text-xs leading-relaxed text-[hsl(var(--ivory)/0.65)]" data-config-description>{config.description}</p>

          <dl className="mt-6 divide-y divide-[hsl(var(--ivory)/0.12)] border-y border-[hsl(var(--ivory)/0.12)] text-sm" data-tour-specs>
            {spec.map(([k, v]) => (<div key={k} className="flex justify-between gap-4 py-2"><dt className="text-[hsl(var(--ivory)/0.6)]">{k}</dt><dd>{v}</dd></div>))}
          </dl>
          <p className="mt-2 text-[10px] text-[hsl(var(--ivory)/0.45)]">Dimensions from the audited specification record. Layouts are concept illustrations unless marked sourced.</p>
        </aside>

        <div className="min-w-0">
          <div ref={viewer} tabIndex={0} onKeyDown={onKey} aria-roledescription="cabin viewer" aria-label={`${zone.label}, view ${zones.findIndex((z) => z.id === zone.id) + 1} of ${zones.length}. Use left and right arrow keys to change area.`}
            className="relative aspect-[3/2] w-full overflow-hidden bg-black outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--gold))] lg:aspect-[16/9]">
            {imageBroken ? (
              <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[hsl(var(--ivory)/0.7)]" role="img" aria-label={`${zone.label} image unavailable`}>
                The {zone.label.toLowerCase()} image could not be loaded. Choose another area or try again.
              </div>
            ) : (
              <img key={zone.image} src={zone.image} alt={`${aircraft.fullName} ${zone.label.toLowerCase()} concept scene`} className="h-full w-full object-cover" onError={() => setFailed((f) => [...f, zone.image])} data-tour-image={zone.id} />
            )}
            {!imageBroken && zone.hotspots.map((h) => (
              <button key={h.to + h.label} type="button" onClick={() => select({ zone: h.to })} aria-label={h.label} title={h.label}
                style={{ left: `${h.x}%`, top: `${h.y}%` }} className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[hsl(var(--gold))] bg-black/45 text-[hsl(var(--gold))] backdrop-blur-sm hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[hsl(var(--ivory))]" data-hotspot={h.to}>
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-current" />
              </button>
            ))}
            <span className="absolute bottom-3 left-3 max-w-[70%] bg-black/65 px-2 py-1 text-[10px] leading-tight">{single ? 'Original cabin illustration · not photography' : RENDER_LABEL} · not a 360° panorama</span>
            <div className="absolute right-3 top-3 flex gap-2">
              {zones.length > 1 && (<>
                <button type="button" aria-label="Previous area" onClick={() => go(stepZone(zones, zone.id, -1))} className="grid h-11 w-11 place-items-center bg-black/55 hover:bg-black/80"><ChevronLeft size={20} aria-hidden="true" /></button>
                <button type="button" aria-label="Next area" onClick={() => go(stepZone(zones, zone.id, 1))} className="grid h-11 w-11 place-items-center bg-black/55 hover:bg-black/80"><ChevronRight size={20} aria-hidden="true" /></button>
              </>)}
              <button type="button" aria-label={fullscreen ? 'Exit full screen' : 'Full screen'} onClick={toggleFullscreen} className="grid h-11 w-11 place-items-center bg-black/55 hover:bg-black/80">{fullscreen ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}</button>
            </div>
            <p className="absolute left-3 top-3 bg-black/55 px-2 py-1 text-xs uppercase tracking-[0.18em]" aria-live="polite" data-zone-label>{zone.label}</p>
          </div>

          {zones.length > 1 && (
            <ul className="flex gap-2 overflow-x-auto p-3 lg:p-4" aria-label="Cabin areas" data-thumbs>
              {zones.map((z) => (
                <li key={z.id} className="shrink-0">
                  <button type="button" onClick={() => go(z)} aria-current={z.id === zone.id} aria-label={z.label}
                    className={`block w-28 border-2 text-left lg:w-36 ${z.id === zone.id ? 'border-[hsl(var(--gold))]' : 'border-transparent opacity-75 hover:opacity-100'}`}>
                    <img src={z.image} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" />
                    <span className="block bg-black/60 px-1.5 py-1 text-[10px] uppercase tracking-wider">{z.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-[hsl(var(--gold)/0.25)] p-4 lg:p-6" data-technical-context>
            <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--ivory)/0.55)]">Floor plan · you are in: {zone.label}</p>
            <div className="relative flex h-14 overflow-hidden rounded-full border border-[hsl(var(--ivory)/0.3)]" role="img" aria-label={`Schematic floor plan of ${config.label}, ${zone.label} highlighted`}>
              {zones.map((z) => {
                const width = (z.to - z.from) * 100;
                return (
                  <button key={z.id} type="button" onClick={() => go(z)} style={{ width: `${width}%` }} aria-label={`Go to ${z.label}`}
                    className={`border-r border-[hsl(var(--ivory)/0.2)] px-1 text-[10px] uppercase tracking-wider last:border-r-0 ${z.id === zone.id ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))]' : 'hover:bg-[hsl(var(--ivory)/0.1)]'}`} data-floor-zone={z.id}>
                    <span className="hidden sm:inline">{z.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] text-[hsl(var(--ivory)/0.45)]">Schematic proportions only, forward to aft. Not manufacturer floor-plan artwork.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
