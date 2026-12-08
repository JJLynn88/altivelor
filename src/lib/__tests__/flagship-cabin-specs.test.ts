import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import cabinSpecs from '../flagship-cabin-specs.json';
import { SHOWROOM_AIRCRAFT } from '../showroom-data';

describe('calibrated flagship cabin render inputs', () => {
  it('covers every showroom aircraft', () => {
    const ids = Object.keys({ ...cabinSpecs.models, ...cabinSpecs.illustrativeModels });
    for (const id of ids) {
      const plate = resolve(__dirname, '../../../public/showroom/cabin', `${id}.webp`);
      expect(existsSync(plate), `${id} cabin plate is missing`).toBe(true);
    }
    expect(ids.sort()).toEqual(SHOWROOM_AIRCRAFT.map(aircraft => aircraft.id).sort());
  });
  it.each(Object.entries(cabinSpecs.illustrativeModels))('%s uses its own catalog dimensions for scale', (id, specs) => {
    expect(SHOWROOM_AIRCRAFT.find(aircraft => aircraft.id === id)).toMatchObject({
      cabinWidthIn: specs.widthIn,
      cabinHeightIn: specs.heightIn,
    });
  });
  it.each(Object.entries(cabinSpecs.models))('%s matches the public dimension catalog', (id, specs) => {
    const aircraft = SHOWROOM_AIRCRAFT.find((record) => record.id === id);
    expect(aircraft).toMatchObject({
      cabinWidthIn: specs.widthIn,
      cabinHeightIn: specs.heightIn,
      cabinLengthIn: specs.lengthIn,
    });
    expect(new URL(specs.source).protocol).toBe('https:');
  });
});
