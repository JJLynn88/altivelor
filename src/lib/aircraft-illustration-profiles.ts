import type { ShowroomAircraft } from './showroom-data';

/**
 * Configuration traits used to draw Altivelor's original exterior schematics.
 * These describe layout (engine placement, tail, wing) only. They are not
 * dimensional specifications and are never displayed as numbers.
 */
export type PowerLayout =
  | 'single-turboprop'
  | 'twin-turboprop'
  | 'twin-jet-rear'
  | 'trijet-rear'
  | 'twin-jet-overwing'
  | 'single-jet-dorsal';

export type TailType = 'T-tail' | 'conventional' | 'V-tail';

export interface ExteriorProfile {
  power: PowerLayout;
  tail: TailType;
  /** Leading-edge sweep in degrees, for the planform view. */
  sweepDeg: number;
  winglets: boolean;
  /** Approximate wingspan relative to fuselage length; drives planform proportion only. */
  spanRatio: number;
}

const PROFILES: Record<string, ExteriorProfile> = {
  'pc-12-ngx': { power: 'single-turboprop', tail: 'conventional', sweepDeg: 2, winglets: false, spanRatio: 1.13 },
  'tbm-960': { power: 'single-turboprop', tail: 'conventional', sweepDeg: 3, winglets: false, spanRatio: 1.18 },
  'tbm-980': { power: 'single-turboprop', tail: 'conventional', sweepDeg: 3, winglets: true, spanRatio: 1.18 },
  'piper-m600': { power: 'single-turboprop', tail: 'conventional', sweepDeg: 2, winglets: false, spanRatio: 1.45 },
  'king-air-360': { power: 'twin-turboprop', tail: 'T-tail', sweepDeg: 3, winglets: false, spanRatio: 1.32 },
  'king-air-260': { power: 'twin-turboprop', tail: 'T-tail', sweepDeg: 3, winglets: false, spanRatio: 1.32 },
  'king-air-360er': { power: 'twin-turboprop', tail: 'T-tail', sweepDeg: 3, winglets: false, spanRatio: 1.32 },
  'phenom-300e': { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 17, winglets: true, spanRatio: 1.0 },
  'citation-latitude': { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 6, winglets: false, spanRatio: 1.16 },
  'citation-cj4-gen2': { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 2, winglets: false, spanRatio: 0.95 },
  'citation-xls-gen2': { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 15, winglets: false, spanRatio: 1.07 },
  'challenger-3500': { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 25, winglets: true, spanRatio: 1.0 },
  g280: { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 27, winglets: true, spanRatio: 0.94 },
  g500: { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 35, winglets: true, spanRatio: 0.95 },
  g600: { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 35, winglets: true, spanRatio: 0.95 },
  g650er: { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 36, winglets: true, spanRatio: 1.0 },
  g700: { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 37, winglets: true, spanRatio: 0.94 },
  g800: { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 37, winglets: true, spanRatio: 0.97 },
  'global-7500': { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 35, winglets: true, spanRatio: 0.94 },
  'global-8000': { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 35, winglets: true, spanRatio: 0.94 },
  'falcon-8x': { power: 'trijet-rear', tail: 'T-tail', sweepDeg: 33, winglets: false, spanRatio: 1.07 },
  'falcon-10x': { power: 'twin-jet-rear', tail: 'T-tail', sweepDeg: 35, winglets: false, spanRatio: 1.0 },
  'hondajet-elite-ii': { power: 'twin-jet-overwing', tail: 'T-tail', sweepDeg: 3, winglets: true, spanRatio: 0.94 },
  'vision-jet-sf50': { power: 'single-jet-dorsal', tail: 'V-tail', sweepDeg: 3, winglets: false, spanRatio: 1.3 },
  'learjet-75-liberty': { power: 'twin-jet-rear', tail: 'conventional', sweepDeg: 13, winglets: true, spanRatio: 0.87 },
  'hawker-900xp': { power: 'twin-jet-rear', tail: 'conventional', sweepDeg: 20, winglets: false, spanRatio: 0.92 },
};

export function getExteriorProfile(aircraftId: string): ExteriorProfile | null {
  return PROFILES[aircraftId] ?? null;
}

/** Plain-language configuration traits shown beside the illustration. */
export function describeExteriorProfile(profile: ExteriorProfile): string[] {
  const power: Record<PowerLayout, string> = {
    'single-turboprop': 'Single nose-mounted turboprop',
    'twin-turboprop': 'Twin wing-mounted turboprops',
    'twin-jet-rear': 'Twin rear-fuselage turbofans',
    'trijet-rear': 'Three rear-mounted turbofans',
    'twin-jet-overwing': 'Twin over-wing engine pods',
    'single-jet-dorsal': 'Single dorsal-mounted turbofan',
  };
  const traits = [power[profile.power], `${profile.tail === 'V-tail' ? 'V-tail' : profile.tail === 'T-tail' ? 'T-tail' : 'Conventional tail'}`];
  traits.push(profile.sweepDeg >= 20 ? 'Swept wing' : 'Low-sweep wing');
  if (profile.winglets) traits.push('Winglets');
  return traits;
}

/** Every catalog aircraft must have a drawable profile. */
export function hasExteriorProfile(aircraft: Pick<ShowroomAircraft, 'id'>): boolean {
  return aircraft.id in PROFILES;
}
