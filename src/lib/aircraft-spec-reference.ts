/**
 * Authoritative manufacturer-sourced corrections for catalog aircraft, applied over the base records in
 * showroom-data.ts so every surface reads one set of figures. Audit date 2026-12-05; only values read
 * directly from manufacturer pages or manufacturer-domain spec sheets are included.
 *
 * Deliberately NOT applied (see CTO_PROGRESS.md): Hawker 900XP (no manufacturer source), Learjet 75 Liberty
 * (the sheet covers the base Learjet 75), Vision Jet G2+ (manufacturer page now covers the G3),
 * HondaJet Elite II cabin length (source figure may include the flight deck), Phenom 300E and Vision Jet
 * cabin length (unpublished), Piper M600 cabin/seats (no manufacturer cabin data).
 */
export interface VerifiedSpec {
  maxRangeNm?: number;
  maxSeats?: number;
  cabinLengthIn?: number;
  cabinWidthIn?: number;
  cabinHeightIn?: number;
  source: string;
  url: string;
  note?: string;
}

export const AUDIT_DATE = '2026-12-05';

export const VERIFIED_SPECS: Record<string, VerifiedSpec> = {
  'pc-12-ngx': { maxRangeNm: 1765, cabinLengthIn: 203, cabinHeightIn: 57, source: 'Pilatus PC-12 technical data', url: 'https://www.pilatus-aircraft.com/en/pc-12/technical-data', note: 'Range: 4 pax, 800 lb payload, NBAA IFR, FL300, single pilot. Cabin length excludes baggage area.' },
  'phenom-300e': { cabinWidthIn: 61, source: 'Embraer Phenom 300E brochure', url: 'https://embraer.com/media/kvajetsu/114-2025-brochure-phenom-300e-17-fb-eletronic-low.pdf' },
  'challenger-3500': { maxSeats: 10, cabinLengthIn: 302, cabinWidthIn: 86, cabinHeightIn: 72, source: 'Bombardier Challenger 3500', url: 'https://bombardier.com/en/aircraft/challenger-3500' },
  'g500': { maxRangeNm: 5300, source: 'Gulfstream G500', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g500/', note: 'M0.85, 8 passengers, 3 crew.' },
  'g600': { maxRangeNm: 6600, source: 'Gulfstream G600', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g600/', note: 'M0.85, 8 passengers, 4 crew.' },
  'g650er': { cabinLengthIn: 562, cabinWidthIn: 98, cabinHeightIn: 75, source: 'Gulfstream G650ER product sheet', url: 'https://assets.gulfstream.aero/downloads/22_464552_G650ER_Product_Sheet_PROD_DAM.pdf' },
  'g800': { maxRangeNm: 8200, cabinLengthIn: 562, cabinWidthIn: 98, cabinHeightIn: 75, source: 'Gulfstream G800', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g800/', note: 'Range at M0.85, 8 passengers, 4 crew. Cabin length 46 ft 10 in excludes baggage (total interior 53 ft 7 in).' },
  'global-7500': { cabinLengthIn: 653, cabinWidthIn: 96, source: 'Bombardier Global 7500 specification', url: 'https://bombardier.com/en/media/4021/download?attachment' },
  'global-8000': { cabinLengthIn: 653, cabinWidthIn: 96, source: 'Bombardier Global 8000 specification', url: 'https://bombardier.com/en/media/2011/download?attachment' },
  'falcon-8x': { cabinLengthIn: 512, source: 'Dassault Falcon 8X', url: 'https://www.dassaultfalcon.com/businessjets/falcon-8x/' },
  'falcon-10x': { cabinLengthIn: 637, cabinWidthIn: 109, cabinHeightIn: 80, source: 'Dassault Falcon 10X', url: 'https://www.dassaultfalcon.com/businessjets/falcon-10x/' },
  'citation-cj4-gen2': { cabinLengthIn: 208, source: 'Cessna Citation CJ4', url: 'https://cessna.txtav.com/en/citation/cj4' },
  'tbm-960': { cabinLengthIn: 160, cabinWidthIn: 48, cabinHeightIn: 48, source: 'Daher TBM 960', url: 'https://tbm.aero/page/tbm960', note: 'Manufacturer: 13 ft 3.45 in x 3 ft 11.64 in x 4 ft 0 in.' },
  'hondajet-elite-ii': { maxRangeNm: 1547, source: 'HondaJet Elite II specifications', url: 'https://www.hondajet.com/-/media/HondaJet/Documents/Specifications/HondaJet-Elite-II-specifications.pdf', note: 'NBAA IFR, 4 occupants.' },
};

type SpecField = keyof Omit<VerifiedSpec, 'source' | 'url' | 'note'>;
export const SPEC_FIELDS: SpecField[] = ['maxRangeNm', 'maxSeats', 'cabinLengthIn', 'cabinWidthIn', 'cabinHeightIn'];
