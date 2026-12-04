import { describe, expect, it } from 'vitest';
import { MySqlDialect } from 'drizzle-orm/mysql-core';
import { eq } from 'drizzle-orm';
import { aircraft } from '../../db/schema.js';
import { publicAircraftFields, publicAircraftWhere } from './public-fields.js';

describe('public aircraft query boundary', () => {
  it('selects only fields approved for public listing responses', () => {
    expect(Object.keys(publicAircraftFields)).not.toEqual(
      expect.arrayContaining([
        'serialNumber',
        'registrationNumber',
        'totalAirframeHours',
        'damageHistoryNotes',
        'sellerName',
        'sellerContact',
        'sellerNotes',
        'verifiedBy',
      ]),
    );
    expect(Object.keys(publicAircraftFields)).toContain('manufacturer');
    expect(Object.keys(publicAircraftFields)).toContain('askingPrice');
  });

  it('always limits public queries to active, on-market aircraft', () => {
    const condition = publicAircraftWhere(eq(aircraft.id, 12));
    if (!condition) throw new Error('Public visibility condition must not be empty');
    const query = new MySqlDialect().sqlToQuery(condition);

    expect(query.sql).toContain('status');
    expect(query.sql).toContain('off_market');
    expect(query.params).toContain('active');
    expect(query.params).toContain(false);
    expect(query.params).toContain(12);
  });
});
