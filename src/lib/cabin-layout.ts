/**
 * Overhead cabin layouts (Directive 057). A layout is a forward-to-aft list of segments sized as fractions of the
 * SOURCED cabin length; the plan is drawn at the sourced cabin width. Seat counts are computed from the drawn
 * furniture, never typed in, so the plan and the number always agree.
 *
 * These are Altivelor concept layouts: they respect the audited dimensions but are not manufacturer floor plans.
 * Interior arrangements vary by customer; the UI says so wherever a layout is shown.
 */
export type SegmentKind = 'club' | 'dining' | 'divan' | 'suite' | 'galley' | 'lav' | 'shower' | 'crew' | 'closet' | 'entry' | 'refreshment' | 'baggage' | 'single-seat';

export interface Segment {
  kind: SegmentKind;
  /** Fraction of cabin length; all segments of a layout sum to 1. */
  len: number;
  /** Tour scene this area opens, when a scene for it exists. */
  zone?: string;
  /** Other camera views of this same area. */
  alternateZones?: string[];
  /** Club only. Draw sidewall tables with the aisle clear. */
  sidewallTables?: true | 'port';
  planLabel?: string;
  /** Conference table and paired seats sit on one side of the aisle. */
  sideConference?: boolean;
  /** Suite only. Number of berths represented by its bed. */
  berths?: number;
  /** club: rows of two seats. dining: seats around the table. divan: divan places. */
  count?: number;
  /** Chairs opposite the divan or berth. */
  chairs?: number;
  /** Direction of the first pair in a club segment. */
  firstRowFacing?: 'forward' | 'aft';
  /** Cabinet opposite a divan or single seat. */
  oppositeCabinet?: string;
}

export interface PlanElement { type: 'seat' | 'divan' | 'table' | 'bed' | 'unit'; x: number; y: number; w: number; h: number; label?: string; facing?: 'forward' | 'aft' }
export interface PlanRegion { kind: SegmentKind | 'cockpit'; zone?: string; alternateZones?: string[]; x0: number; x1: number; label: string }

export interface Plan {
  length: number;
  width: number;
  cockpit: number;
  windowPositions?: number[];
  elements: PlanElement[];
  regions: PlanRegion[];
  seats: number;
  berths: number;
}

const KIND_LABEL: Record<SegmentKind | 'cockpit', string> = {
  club: 'Club seating', dining: 'Dining', divan: 'Lounge', suite: 'Stateroom', galley: 'Galley', lav: 'Lavatory', shower: 'Shower', crew: 'Crew rest', closet: 'Closet', cockpit: 'Flight deck', entry: 'Entry', refreshment: 'Forward refreshment center', baggage: 'Baggage', 'single-seat': 'Individual seat',
};

export function segmentSeats(segment: Segment): number {
  switch (segment.kind) {
    case 'club': return (segment.count ?? 0) * 2;
    case 'single-seat': return 1;
    case 'dining': return segment.count ?? 0;
    case 'divan': return (segment.count ?? 0) + (segment.chairs ?? 0);
    case 'suite': return segment.chairs ?? 0;
    default: return 0;
  }
}
export const layoutSeats = (segments: Segment[]): number => segments.reduce((sum, s) => sum + segmentSeats(s), 0);
export const layoutBerths = (segments: Segment[]): number => segments.reduce((sum, s) => sum + (s.kind === 'suite' ? s.berths ?? 2 : 0), 0);

export function buildPlan(lengthIn: number, widthIn: number, segments: Segment[], cockpitZone?: string, windowPositions?: number[]): Plan {
  const total = segments.reduce((sum, s) => sum + s.len, 0);
  const cockpit = Math.min(90, lengthIn * 0.28);
  const elements: PlanElement[] = [];
  const regions: PlanRegion[] = [];
  regions.push({ kind: 'cockpit', zone: cockpitZone, x0: -cockpit, x1: 0, label: KIND_LABEL.cockpit });
  const seat = Math.min(26, widthIn * 0.21);
  const sideY = widthIn * 0.27;
  let cursor = 0;

  for (const s of segments) {
    const x0 = cursor;
    const span = (s.len / total) * lengthIn;
    const x1 = (cursor += span);
    const mid = (x0 + x1) / 2;
    regions.push({ kind: s.kind, ...(s.zone ? { zone: s.zone } : {}), ...(s.alternateZones ? { alternateZones: s.alternateZones } : {}), x0, x1, label: s.planLabel ?? KIND_LABEL[s.kind] });
    if (s.kind === 'club') {
      const rows = s.count ?? 0;
      for (let r = 0; r < rows; r++) {
        const cx = x0 + ((r + 0.5) / rows) * span;
        const facing = (r % 2 === 0) === (s.firstRowFacing === 'forward') ? 'forward' : 'aft';
        for (const side of [-1, 1]) elements.push({ type: 'seat', x: cx - seat / 2, y: side * sideY - seat / 2, w: seat, h: seat, facing });
      }
      if (s.sidewallTables) {
        const depth = widthIn * 0.28;
        const sidePositions = s.sidewallTables === 'port' ? [widthIn / 2 - depth] : [-widthIn / 2, widthIn / 2 - depth];
        for (const y of sidePositions) {
          elements.push({ type: 'table', x: mid - span * 0.12, y, w: span * 0.24, h: depth, label: 'Foldout table' });
        }
      }
    } else if (s.kind === 'single-seat') {
      const seatY = s.oppositeCabinet ? sideY - seat / 2 : -widthIn / 2 + 3;
      elements.push({ type: 'seat', x: mid - seat / 2, y: seatY, w: seat, h: seat, label: s.firstRowFacing ? 'Forward cabin seat' : 'Side-facing seat', facing: s.firstRowFacing });
      if (s.oppositeCabinet) {
        elements.push({ type: 'unit', x: x0 + 3, y: -widthIn / 2 + 3, w: span - 6, h: widthIn * 0.28, label: s.oppositeCabinet });
      }
    } else if (s.kind === 'dining' && s.sideConference) {
      const chair = Math.min(seat, widthIn * 0.17);
      const edge = -widthIn / 2 + 3;
      elements.push({ type: 'table', x: x0 + span * 0.28, y: edge, w: span * 0.44, h: widthIn * 0.37, label: 'Side conference table' });
      elements.push({ type: 'unit', x: x0 + 3, y: widthIn * 0.3, w: span - 6, h: widthIn * 0.17, label: 'Conference credenza' });
      for (const y of [edge, edge + chair + 2]) {
        elements.push({ type: 'seat', x: x0 + span * 0.14 - chair / 2, y, w: chair, h: chair, facing: 'aft' });
        elements.push({ type: 'seat', x: x0 + span * 0.86 - chair / 2, y, w: chair, h: chair, facing: 'forward' });
      }
    } else if (s.kind === 'dining') {
      const seats = s.count ?? 0;
      const tw = Math.min(widthIn * 0.36, 40);
      elements.push({ type: 'table', x: x0 + span * 0.12, y: -tw / 2, w: span * 0.76, h: tw });
      const perSide = Math.ceil(seats / 2);
      for (let i = 0; i < seats; i++) {
        const side = i < perSide ? -1 : 1;
        const idx = side === -1 ? i : i - perSide;
        const n = side === -1 ? perSide : seats - perSide;
        const cx = x0 + ((idx + 0.5) / n) * span;
        elements.push({ type: 'seat', x: cx - seat / 2, y: side * (tw / 2 + seat * 0.6) - seat / 2, w: seat, h: seat });
      }
    } else if (s.kind === 'divan') {
      const places = s.count ?? 0;
      elements.push({ type: 'divan', x: x0 + span * 0.08, y: -widthIn / 2 + 3, w: span * 0.84, h: seat * 1.05, label: `${places}` });
      const chairs = s.chairs ?? 0;
      if (s.oppositeCabinet) {
        elements.push({ type: 'unit', x: x0 + 3, y: widthIn * 0.3 - 3, w: span - 6, h: widthIn * 0.2, label: s.oppositeCabinet });
      }
      for (let i = 0; i < chairs; i++) {
        const cx = x0 + ((i + 0.5) / chairs) * span;
        elements.push({ type: 'seat', x: cx - seat / 2, y: sideY - seat / 2 + widthIn * 0.04, w: seat, h: seat, facing: 'forward' });
      }
    } else if (s.kind === 'suite') {
      elements.push({ type: 'bed', x: x0 + span * 0.1, y: -widthIn / 2 + 3, w: span * 0.8, h: Math.min(widthIn * 0.55, 62) });
      elements.push({ type: 'unit', x: x0 + span * 0.1, y: widthIn / 2 - widthIn * 0.12 - 3, w: span * 0.5, h: widthIn * 0.12, label: 'Credenza' });
      const chairs = s.chairs ?? 0;
      for (let i = 0; i < chairs; i++) {
        const cx = x0 + span * (0.62 + (i / chairs) * 0.25);
        elements.push({ type: 'seat', x: cx - seat / 2, y: widthIn / 2 - seat - 3, w: seat, h: seat, facing: 'forward' });
      }
    } else {
      const label = KIND_LABEL[s.kind];
      if (s.kind === 'galley') {
        elements.push({ type: 'unit', x: x0 + 2, y: -widthIn / 2 + 3, w: span - 4, h: widthIn * 0.2, label });
        elements.push({ type: 'unit', x: x0 + 2, y: widthIn / 2 - widthIn * 0.2 - 3, w: span - 4, h: widthIn * 0.2 });
      } else if (s.kind === 'entry' || s.kind === 'refreshment') {
        elements.push({ type: 'unit', x: x0 + 2, y: widthIn * 0.12, w: span - 4, h: widthIn * 0.32,
          label: s.kind === 'entry' ? 'Entry cabinet' : 'Refreshment cabinet' });
      } else {
        elements.push({ type: 'unit', x: x0 + 2, y: -widthIn / 2 + 3, w: span - 4, h: widthIn - 6, label });
      }
    }
  }
  return { length: lengthIn, width: widthIn, cockpit, windowPositions, elements, regions, seats: layoutSeats(segments), berths: layoutBerths(segments) };
}

/** Plain typical-seating plan for models without a bespoke layout: flight deck, club rows, lavatory. Labelled concept. */
export function autoLayout(typicalSeats: number): Segment[] {
  const rows = Math.max(1, Math.floor(typicalSeats / 2));
  const odd = typicalSeats % 2 === 1;
  return [
    { kind: 'club', len: 0.78, zone: 'cabin', count: rows },
    ...(odd ? ([{ kind: 'divan', len: 0.08, count: 0, chairs: 1 }] as Segment[]) : []),
    { kind: 'lav', len: odd ? 0.14 : 0.22 },
  ];
}
