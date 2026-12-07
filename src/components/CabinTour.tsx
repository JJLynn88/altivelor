import HondaJetGroundDisplay from './HondaJetGroundDisplay';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { Bookmark, BookmarkCheck, CalendarCheck, ChevronLeft, ChevronRight, Map, Maximize2, Minimize2, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import type { ShowroomAircraft } from '@/lib/showroom-data';
import { inchesToFtIn } from '@/lib/showroom-data';
import { adjacentZone, normaliseSelection, planFor, resolveTour } from '@/lib/cabin-tour';
import { aircraftPath, charterPath, comparePath, ownershipPath } from '@/lib/aircraft-assets';
import { getShortlist, toggleShortlist } from '@/lib/shortlist';
import CabinFloorPlan from '@/components/CabinFloorPlan';

const privateStage = import.meta.env.VITE_PRIVATE_VIEWING_STAGE === 'true';
const sans = { fontFamily: 'var(--font-sans)' } as const;
const PANELS = [
  { id: 'tour', label: 'Virtual Tour' },
  { id: 'configs', label: 'Cabin Configurations' },
  { id: 'plan', label: 'Floor Plan' },
  { id: 'specs', label: 'Specifications' },
  { id: 'ownership', label: 'Ownership Intelligence' },
  { id: 'exchange', label: 'Exchange Eligibility' },
] as const;
type PanelId = (typeof PANELS)[number]['id'];
const usd = (v: number | null | undefined) => (v == null ? 'Not available' : `$${Math.round(v).toLocaleString()}`);

/**
 * Cabin tour: immersive viewer, model-specific overhead floor plan, selectable configurations, sourced specifications,
 * head-clearance figure, ownership context, exchange-eligibility explanation, shortlist and a sandbox private-viewing
 * request. State lives in the URL (?config=&zone=&panel=). Scenes are flat concept stills, labelled as such.
 */
export default function CabinTour({ aircraft }: { aircraft: ShowroomAircraft }) {
  const tour = resolveTour(aircraft);
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const mission = state?.missionAircraftId === aircraft.id ? state : undefined;
  const [failed, setFailed] = useState<string[]>([]);
  const [failedThumbnails, setFailedThumbnails] = useState<string[]>([]);
  const [imageAttempts, setImageAttempts] = useState<Record<string, number>>({});
  const [fullscreen, setFullscreen] = useState(false);
  const [saved, setSaved] = useState(false);
  const viewingReference = useRef('');
  const viewingName = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [viewing, setViewing] = useState<null | 'form' | 'failed' | 'sent'>(null);
  const viewer = useRef<HTMLDivElement>(null);

  useEffect(() => { setSaved(getShortlist().includes(aircraft.id)); }, [aircraft.id]);

  const select = useCallback((patch: { config?: string; zone?: string; panel?: string }) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (patch.config) { next.set('config', patch.config); next.delete('zone'); }
      if (patch.zone) next.set('zone', patch.zone);
      if (patch.panel) next.set('panel', patch.panel);
      return next;
    }, { replace: true, preventScrollReset: true, state: mission });
  }, [setParams, mission]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === viewer.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const resolved = useMemo(() => {
    if (!tour) return null;
    const sel = normaliseSelection(tour.definition, params.get('config'), params.get('zone'));
    return { ...sel, plan: planFor(aircraft, sel.config) };
  }, [tour, params, aircraft]);

  if (!tour || !resolved) {
    return (
      <section id="cabin-interior-gallery" aria-label="Cabin tour" className="bg-[hsl(var(--navy-deep))] px-6 py-12 text-center text-sm text-[hsl(var(--ivory)/0.7)]" style={sans}>
        No cabin imagery is available for the {aircraft.fullName} yet. Specifications and dimensions are shown below.
      </section>
    );
  }

  const { definition, single } = tour;
  const { config, zones, zone, plan } = resolved;
  const panelParam = params.get('panel');
  const panel: PanelId = PANELS.some((p) => p.id === panelParam) ? (panelParam as PanelId) : 'tour';
  const zoneLabels = Object.fromEntries(definition.zones.map((z) => [z.id, z.label]));
  const go = (id: string) => select({ zone: id });
  const imageBroken = failed.includes(zone.image);
  const attempt = imageAttempts[zone.image];
  const imageSource = attempt ? `${zone.image}?retry=${attempt}` : zone.image;
  const index = zones.findIndex((z) => z.id === zone.id);
  const prevZone = adjacentZone(zones, index, -1, definition.guided);
  const nextZone = adjacentZone(zones, index, 1, definition.guided);
  const forwardMarker = definition.guided ? zone.forwardMarker : { x: 50, y: 44 };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void viewer.current?.requestFullscreen?.().catch(() => undefined);
  };
  const onKey = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight' && nextZone) { event.preventDefault(); go(nextZone.id); }
    if (event.key === 'ArrowLeft' && prevZone) { event.preventDefault(); go(prevZone.id); }
  };

  const seatsLine = config.partialSeating
    ? `${plan.seats} reference seats shown · ${aircraft.typicalSeats} typical seats published`
    : `${plan.seats} seats in this concept layout${plan.berths ? `, ${plan.berths} sleeping berths` : ''}`;
  const specs: [string, string][] = [
    ['Cabin length', inchesToFtIn(aircraft.cabinLengthIn)],
    ['Cabin width', inchesToFtIn(aircraft.cabinWidthIn)],
    ['Cabin height', inchesToFtIn(aircraft.cabinHeightIn)],
    ['Typical seating (published)', String(aircraft.typicalSeats)],
    ['Maximum seating (published)', String(aircraft.maxSeats)],
    ['Range', `${aircraft.maxRangeNm.toLocaleString()} nm`],
    ['Cabin altitude', aircraft.cabinAltitudeFt ? `${aircraft.cabinAltitudeFt.toLocaleString()} ft` : 'Not published'],
  ];
  const verified = aircraft.sourceRefs.filter((r) => r.verified).length;
  const costs = aircraft.indicativeCosts;

  const onShortlist = () => setSaved(toggleShortlist(aircraft.id));
  const submitViewing = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      if (privateStage) {
        setSending(true);
        viewingReference.current ||= crypto.randomUUID();
        const response = await fetch('/api/private-viewings', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...data, aircraftId: aircraft.id, requestId: viewingReference.current})});
        if (!response.ok || (await response.json()).requestId !== viewingReference.current) throw new Error('Receipt unavailable');
      } else localStorage.setItem(`altivelor_viewing_request_${aircraft.id}`, JSON.stringify({ ...data, at: new Date().toISOString() }));
      setViewing('sent');
    } catch {
      setViewing('failed');
    } finally { setSending(false); }
  };

  return (
    <Dialog.Root open={viewing !== null} onOpenChange={(open) => {
      if (open) {
        viewingReference.current = '';
        setViewing('form');
      } else if (!sending) {
        setViewing(null);
      }
    }}>
    <section id="cabin-interior-gallery" aria-label="Virtual cabin tour" data-cabin-tour={aircraft.id} className="scroll-mt-24 bg-[hsl(var(--navy-deep))] text-[hsl(var(--ivory))]" style={sans}>
      <div className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-[hsl(var(--gold)/0.25)] p-5 lg:border-b-0 lg:border-r lg:p-8">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[hsl(var(--gold))]">{aircraft.manufacturer}</p>
          <h2 className="mt-2 text-3xl" style={{ fontFamily: 'var(--font-heading)' }}>{aircraft.model}</h2>
          <p className="mt-1 text-xs text-[hsl(var(--ivory)/0.6)]">{aircraft.cabinClass} · {aircraft.typicalSeats} typical seats</p>

          <nav aria-label="Tour sections" className="mt-6 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible" data-tour-nav>
            {PANELS.map((p) => (
              <button key={p.id} type="button" aria-current={panel === p.id ? 'page' : undefined} onClick={() => select({ panel: p.id })}
                className={`shrink-0 whitespace-nowrap border-l-2 px-3 py-2 text-left text-sm ${panel === p.id ? 'border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.1)] text-[hsl(var(--gold))]' : 'border-transparent text-[hsl(var(--ivory)/0.8)] hover:text-[hsl(var(--gold))]'}`}>{p.label}</button>
            ))}
          </nav>

          <div className="mt-6 flex flex-col gap-2">
            <Dialog.Trigger asChild>
              <button type="button" className="inline-flex items-center justify-center gap-2 bg-[hsl(var(--gold))] px-4 py-3 text-xs font-semibold uppercase tracking-widest text-[hsl(var(--navy))]" data-private-viewing><CalendarCheck size={16} aria-hidden="true" /> Request private viewing</button>
            </Dialog.Trigger>
            <button type="button" aria-pressed={saved} onClick={onShortlist} className="inline-flex items-center justify-center gap-2 border border-[hsl(var(--gold))] px-4 py-3 text-xs uppercase tracking-widest text-[hsl(var(--gold))]" data-shortlist>
              {saved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}{saved ? 'Shortlisted' : 'Add to shortlist'}
            </button>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-[hsl(var(--ivory)/0.45)]">{privateStage ? 'Private review environment. Viewing requests go to the staging reviewer.' : 'Sandbox: shortlist and viewing requests stay in this browser. Nothing is booked or sent.'}</p>
        </aside>

        <div className="min-w-0">
          {aircraft.id === 'hondajet-elite-ii' ? (
            <HondaJetGroundDisplay />
          ) : (
          <div id="cabin-scene" ref={viewer} tabIndex={0} onKeyDown={onKey} aria-roledescription="cabin viewer" aria-label={`${zone.label}, view ${index + 1} of ${zones.length}. Use left and right arrow keys to change area.`}
            className="relative aspect-[3/2] w-full scroll-mt-24 overflow-hidden bg-black outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--gold))] lg:aspect-[16/9]">
            {zone.technicalOnly ? (
              <div className="flex h-full flex-col justify-center bg-[hsl(var(--navy))] px-4 pb-16 pt-12 sm:px-10">
                <p className="mb-2 text-sm text-[hsl(var(--ivory)/0.8)]">Concept floor plan</p>
                <CabinFloorPlan plan={plan} activeZone={zone.id} label={`Overhead plan of ${aircraft.fullName}, ${config.label}`} zoneLabels={zoneLabels} />
              </div>
            ) : imageBroken ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-6 pb-16 pt-12 text-center text-sm text-[hsl(var(--ivory)/0.8)]">
                <p role="status">The {zone.label.toLowerCase()} image could not be loaded.</p>
                <button type="button" onClick={() => {
                  viewer.current?.focus({ preventScroll: true });
                  setFailed((current) => current.filter((image) => image !== zone.image));
                  setImageAttempts((current) => ({ ...current, [zone.image]: (current[zone.image] ?? 0) + 1 }));
                }} className="min-h-11 border border-[hsl(var(--gold))] px-4 text-[hsl(var(--gold))]">Retry image</button>
              </div>
            ) : (
              <img key={imageSource} src={imageSource} alt={`${aircraft.fullName} ${zone.label.toLowerCase()} concept scene`} className={`h-full w-full ${fullscreen ? 'object-contain' : 'object-cover'}`} onError={() => setFailed((f) => [...f, zone.image])} data-tour-image={zone.id} />
            )}
            {!imageBroken && nextZone && forwardMarker && (
              <button type="button" onClick={() => go(nextZone.id)} aria-label={`Continue to ${nextZone.label}`} title={`Continue to ${nextZone.label}`} style={{ left: `${forwardMarker.x}%`, top: `${forwardMarker.y}%` }} data-hotspot={nextZone.id}
                className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[hsl(var(--gold))] bg-black/45 text-[hsl(var(--gold))] backdrop-blur-sm hover:bg-[hsl(var(--gold))] hover:text-[hsl(var(--navy))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[hsl(var(--ivory))]"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-current" /></button>
            )}
            {!definition.guided && !imageBroken && prevZone && zones.length > 2 && (
              <button type="button" onClick={() => go(prevZone.id)} aria-label={`Back to ${prevZone.label}`} title={`Back to ${prevZone.label}`} style={{ left: '90%', top: '78%' }} data-hotspot={prevZone.id}
                className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[hsl(var(--ivory)/0.7)] bg-black/45 text-[hsl(var(--ivory))] backdrop-blur-sm hover:bg-[hsl(var(--ivory))] hover:text-[hsl(var(--navy))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[hsl(var(--gold))]"><ChevronLeft size={16} aria-hidden="true" /></button>
            )}
            <span className="absolute bottom-3 left-3 max-w-[85%] bg-black/75 px-2 py-1 text-[11px] leading-tight">{aircraft.fullName} · {zone.technicalOnly ? 'Illustrative layout' : single ? 'Cabin illustration' : 'Interior design concept'} · Exact interior unverified</span>
            <div className="absolute right-3 top-3 flex gap-2">
              {zones.length > 1 && (<>
                <button type="button" aria-label="Previous area" disabled={!prevZone} onClick={() => prevZone && go(prevZone.id)} className="grid h-11 w-11 place-items-center bg-black/55 enabled:hover:bg-black/80 disabled:opacity-45"><ChevronLeft size={20} aria-hidden="true" /></button>
                <button type="button" aria-label="Next area" disabled={!nextZone} onClick={() => nextZone && go(nextZone.id)} className="grid h-11 w-11 place-items-center bg-black/55 enabled:hover:bg-black/80 disabled:opacity-45"><ChevronRight size={20} aria-hidden="true" /></button>
              </>)}
              <button type="button" aria-label={fullscreen ? 'Exit full screen' : 'Full screen'} onClick={toggleFullscreen} className="grid h-11 w-11 place-items-center bg-black/55 hover:bg-black/80">{fullscreen ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}</button>
            </div>
            <div className="absolute bottom-12 left-3 max-w-[85%] bg-black/75 px-3 py-2 sm:bottom-14 sm:left-5">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[hsl(var(--gold))]">Area {index + 1} of {zones.length}</p>
              <p className="mt-1 text-sm leading-tight sm:text-lg" style={{ fontFamily: 'var(--font-heading)' }} aria-live="polite" data-zone-label>{zone.label}</p>
            </div>
          </div>

          )}

          {zones.length > 1 && (
            <ul className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-[repeat(auto-fit,minmax(0,1fr))] lg:gap-3 lg:p-4" aria-label="Cabin areas" data-thumbs>
              {zones.map((z) => (
                <li key={z.id} className="min-w-0">
                  <button type="button" onClick={() => go(z.id)} aria-current={z.id === zone.id} aria-label={z.label}
                    className={`block h-full w-full overflow-hidden border bg-black/35 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--gold))] ${z.id === zone.id ? 'border-[hsl(var(--gold))] text-[hsl(var(--gold))]' : 'border-white/15 hover:border-white/45'}`}>
                    <span className="block aspect-[2/1] bg-black/45">
                      {z.technicalOnly ? (
                        <span className="grid h-full place-items-center bg-[hsl(var(--navy))]" aria-hidden="true"><Map size={26} /></span>
                      ) : failedThumbnails.includes(z.image) ? (
                        <span className="grid h-full place-items-center bg-[hsl(var(--navy))] text-xs text-white/70" aria-hidden="true">Open cabin view</span>
                      ) : (
                        <img src={z.image} alt="" decoding="async" className="h-full w-full object-cover" onError={() => setFailedThumbnails((current) => current.includes(z.image) ? current : [...current, z.image])} />
                      )}
                    </span>
                    <span className="block px-2 py-2 text-[11px] leading-tight sm:px-3 sm:text-xs">{z.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-[hsl(var(--gold)/0.25)] p-4 lg:p-6" data-panel={panel}>
            {panel === 'tour' && (
              <div>
                <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--ivory)/0.55)]">{config.label} · you are in: {zone.label}</p>
                <CabinFloorPlan plan={plan} activeZone={zone.id} onSelect={go} label={`Overhead plan of ${aircraft.fullName}, ${config.label}`} zoneLabels={zoneLabels} />
                <p className="mt-2 text-xs text-[hsl(var(--ivory)/0.7)]" data-seat-count>{seatsLine}.</p>
                <p className="mt-1 text-[10px] text-[hsl(var(--ivory)/0.45)]">Altivelor concept layout drawn at the audited cabin size. Not the manufacturer's floor plan; arrangements vary by aircraft.</p>
              </div>
            )}
            {panel === 'configs' && (
              <div>
                <h3 className="mb-3 text-lg" style={{ fontFamily: 'var(--font-heading)' }}>Cabin configurations</h3>
                <ul className="grid gap-4 md:grid-cols-2">
                  {definition.configs.map((c) => {
                    const p = planFor(aircraft, c);
                    const active = c.id === config.id;
                    return (
                      <li key={c.id} className={`border p-4 ${active ? 'border-[hsl(var(--gold))]' : 'border-[hsl(var(--ivory)/0.2)]'}`} data-config-card={c.id}>
                        <CabinFloorPlan plan={p} activeZone="" label={`${c.label} overhead plan`} zoneLabels={zoneLabels} />
                        <p className="mt-2 font-medium">{c.label}</p>
                        <p className="text-xs text-[hsl(var(--ivory)/0.65)]">{c.description}</p>
                        <p className="mt-1 text-xs text-[hsl(var(--ivory)/0.8)]">{p.seats} seats{p.berths ? `, ${p.berths} berths` : ''} (concept layout)</p>
                        <button type="button" aria-pressed={active} onClick={() => select({ config: c.id, panel: 'tour' })} className="mt-3 border border-[hsl(var(--gold))] px-3 py-1.5 text-xs uppercase tracking-widest text-[hsl(var(--gold))]">{active ? 'Selected' : 'Use this layout'}</button>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-[10px] text-[hsl(var(--ivory)/0.45)]">Capacity shown is counted from the drawn concept furniture. It is not a manufacturer-certified seat count.</p>
              </div>
            )}
            {panel === 'plan' && (
              <div>
                <h3 className="mb-3 text-lg" style={{ fontFamily: 'var(--font-heading)' }}>Floor plan</h3>
                <CabinFloorPlan plan={plan} activeZone={zone.id} onSelect={go} tall label={`Overhead plan of ${aircraft.fullName}, ${config.label}`} zoneLabels={zoneLabels} />
                {definition.guided && <a href="#cabin-scene" onClick={() => viewer.current?.focus({ preventScroll: true })} className="mt-3 inline-flex min-h-11 items-center text-sm text-[hsl(var(--gold))] underline underline-offset-4">View {zone.label.toLowerCase()} ↑</a>}
                <p className="mt-2 text-xs text-[hsl(var(--ivory)/0.7)]">{seatsLine}. Cabin {inchesToFtIn(aircraft.cabinLengthIn)} × {inchesToFtIn(aircraft.cabinWidthIn)} (audited).</p>
              </div>
            )}
            {panel === 'specs' && (
              <div>
                <h3 className="mb-3 text-lg" style={{ fontFamily: 'var(--font-heading)' }}>Specifications</h3>
                <dl className="grid gap-x-10 divide-y divide-[hsl(var(--ivory)/0.12)] border-y border-[hsl(var(--ivory)/0.12)] text-sm md:grid-cols-2 md:divide-y-0" data-tour-specs>
                  {specs.map(([k, v]) => (<div key={k} className="flex justify-between gap-4 border-b border-[hsl(var(--ivory)/0.12)] py-2"><dt className="text-[hsl(var(--ivory)/0.6)]">{k}</dt><dd>{v}</dd></div>))}
                </dl>
                <p className="mt-3 text-xs text-[hsl(var(--ivory)/0.6)]">{verified} field{verified === 1 ? '' : 's'} verified against manufacturer documentation (audit 2026-12-05). Remaining fields follow the showroom record and are not yet individually cited.</p>
                <Link to={comparePath([aircraft.id])} className="mt-3 inline-block text-xs uppercase tracking-widest text-[hsl(var(--gold))] underline-offset-4 hover:underline">Compare with other aircraft →</Link>
              </div>
            )}
            {panel === 'ownership' && (
              <div>
                <h3 className="mb-3 text-lg" style={{ fontFamily: 'var(--font-heading)' }}>Ownership intelligence</h3>
                <dl className="grid gap-x-10 text-sm md:grid-cols-2">
                  {[['Indicative annual fixed cost', usd(costs.annualFixedCostUsd)], ['Indicative variable cost per hour', usd(costs.variableCostPerHourUsd)], ['Indicative total cost per hour at 400 h', usd(costs.totalCostPerHourAt400Usd)], ['Indicative pre-owned range', costs.preOwnedRangeUsdM ? `$${costs.preOwnedRangeUsdM[0]}M – $${costs.preOwnedRangeUsdM[1]}M` : 'Not available']].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 border-b border-[hsl(var(--ivory)/0.12)] py-2"><dt className="text-[hsl(var(--ivory)/0.6)]">{k}</dt><dd>{v}</dd></div>
                  ))}
                </dl>
                <p className="mt-3 text-xs text-[hsl(var(--ivory)/0.55)]">Industry estimates, not an appraisal, offer or operator quotation.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link to={ownershipPath(aircraft.id)} state={mission} className="border border-[hsl(var(--gold))] px-4 py-2 text-xs uppercase tracking-widest text-[hsl(var(--gold))]">Open ownership model</Link>
                  <Link to={charterPath(aircraft.id)} className="border border-[hsl(var(--ivory)/0.4)] px-4 py-2 text-xs uppercase tracking-widest">Charter economics</Link>
                </div>
              </div>
            )}
            {panel === 'exchange' && (
              <div>
                <h3 className="mb-3 text-lg" style={{ fontFamily: 'var(--font-heading)' }}>Exchange eligibility</h3>
                <p className="max-w-2xl text-sm leading-relaxed text-[hsl(var(--ivory)/0.8)]" data-exchange-copy>
                  This page presents the {aircraft.fullName} as a <strong>model</strong>, not a specific aircraft for sale. No serial number, registration or availability is implied.
                  A specific aircraft can appear on the Altivelor Exchange only after its seller is verified and the listing passes review; until then there is nothing here to purchase.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link to="/aircraft-exchange" className="border border-[hsl(var(--gold))] px-4 py-2 text-xs uppercase tracking-widest text-[hsl(var(--gold))]">Browse the Exchange</Link>
                  <Link to="/exchange/seller" className="border border-[hsl(var(--ivory)/0.4)] px-4 py-2 text-xs uppercase tracking-widest">Sell a {aircraft.model}</Link>
                  <Link to={aircraftPath(aircraft.id)} className="px-4 py-2 text-xs uppercase tracking-widest text-[hsl(var(--ivory)/0.7)] underline underline-offset-4">Model page</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/70" />
        <Dialog.Content aria-describedby={undefined} style={sans}
          onOpenAutoFocus={(event) => {
            if (viewingName.current) {
              event.preventDefault();
              viewingName.current.focus();
            }
          }}
          className="fixed left-1/2 top-1/2 z-[61] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-[hsl(var(--gold)/0.5)] bg-[hsl(var(--navy))] p-6 text-[hsl(var(--ivory))]">
            <div className="flex items-center justify-between gap-3">
              <Dialog.Title className="text-xl" style={{ fontFamily: 'var(--font-heading)' }}>Private viewing · {aircraft.model}</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" disabled={sending} aria-label="Close" className="grid size-11 shrink-0 place-items-center border border-white/20 enabled:hover:border-white/50 disabled:opacity-45"><X size={18} aria-hidden="true" /></button>
              </Dialog.Close>
            </div>
            {viewing === 'sent' ? (
              <p role="status" className="mt-4 text-sm leading-relaxed">{privateStage ? 'Your request is in the private review inbox. Reference ' + viewingReference.current : 'Request recorded in this browser only. No viewing is booked.'}</p>
            ) : (
              <form onSubmit={submitViewing} className="mt-4 space-y-3 text-sm">
                <label className="block">Name<input ref={viewingName} name="name" autoComplete="name" maxLength={120} required className="mt-1 w-full border border-[hsl(var(--ivory)/0.3)] bg-transparent px-3 py-2" /></label>
                <label className="block">Email<input name="email" type="email" autoComplete="email" maxLength={254} required className="mt-1 w-full border border-[hsl(var(--ivory)/0.3)] bg-transparent px-3 py-2" /></label>
                <label className="block">Preferred date<input name="date" type="date" className="mt-1 w-full border border-[hsl(var(--ivory)/0.3)] bg-transparent px-3 py-2" /></label>
                {viewing === 'failed' && <p role="alert">{privateStage ? 'Receipt could not be confirmed. Check your details and retry.' : 'This browser could not save your request. Allow site storage or free up space, then try again.'}</p>}
                <button type="submit" disabled={sending} className="w-full bg-[hsl(var(--gold))] px-4 py-3 text-xs font-semibold uppercase tracking-widest text-[hsl(var(--navy))]">{sending ? 'Submitting…' : privateStage ? 'Submit for private review' : 'Record request (sandbox)'}</button>
              </form>
            )}
        </Dialog.Content>
      </Dialog.Portal>
    </section>
    </Dialog.Root>
  );
}
