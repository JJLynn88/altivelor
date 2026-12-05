import { describe, expect, it } from 'vitest';
import cabinSpecs from '../flagship-cabin-specs.json';
import { SHOWROOM_AIRCRAFT } from '../showroom-data';

describe('calibrated flagship cabin render inputs', () => {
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
