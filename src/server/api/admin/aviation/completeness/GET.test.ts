import { describe, expect, it } from 'vitest';
import { buildCompletenessDashboard } from './dashboard.js';

describe('aviation specification completeness dashboard', () => {
  it('counts required fields by verification state, including missing values', () => {
    const report = buildCompletenessDashboard([
      { manufacturer: 'M', model: 'A', variant: 'V', fieldKey: 'range_nm', status: 'verified', count: 1 },
      { manufacturer: 'M', model: 'A', variant: 'V', fieldKey: 'max_passengers', status: 'pending', count: 1 },
      { manufacturer: 'M', model: 'A', variant: 'V', fieldKey: 'cabin_height', status: 'disputed', count: 1 },
      { manufacturer: 'M', model: 'A', variant: 'V', fieldKey: 'max_speed', status: 'missing', count: 1 },
      { manufacturer: 'M', model: 'A', variant: 'V', fieldKey: 'mtow', status: 'rejected', count: 1 },
    ]);

    expect(report.summary).toEqual({
      verified: 1,
      pending: 1,
      disputed: 1,
      rejected: 1,
      missing: 1,
      totalRequiredFields: 5,
      completionRate: 20,
    });
    expect(report.variants).toHaveLength(1);
    expect(report.variants[0].fields).toHaveLength(5);
  });

  it('returns an empty, zero-rate report when no required fields are configured', () => {
    expect(buildCompletenessDashboard([])).toEqual({
      summary: {
        verified: 0,
        pending: 0,
        disputed: 0,
        rejected: 0,
        missing: 0,
        totalRequiredFields: 0,
        completionRate: 0,
      },
      variants: [],
    });
  });
});
