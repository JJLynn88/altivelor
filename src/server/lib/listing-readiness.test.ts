import { describe, expect, it } from 'vitest';
import { checkListingReadiness, type ListingReadinessInput } from './listing-readiness.js';

const ready: ListingReadinessInput = {
  attested: true,
  sellerRole: 'authorized_rep',
  authorityDocumentDescription: 'Power of attorney dated 1 Dec 2026 from the registered owner',
  listing: {
    manufacturer: 'Test Maker',
    model: 'Fixture 1',
    year: 2020,
    serialNumber: 'TEST-001',
    locationCountry: 'US',
    askingPrice: '1000000.00',
    priceOnRequest: false,
    status: 'draft',
  },
};

describe('listing readiness for review', () => {
  it('accepts a complete, attested draft', () => {
    expect(checkListingReadiness(ready)).toEqual({ ready: true });
  });

  it('accepts a confidential price in place of an asking price', () => {
    expect(checkListingReadiness({
      ...ready,
      listing: { ...ready.listing, askingPrice: null, priceOnRequest: true },
    })).toEqual({ ready: true });
  });

  it('does not require an authority description from a registered owner', () => {
    expect(checkListingReadiness({
      ...ready,
      sellerRole: 'owner',
      authorityDocumentDescription: null,
    })).toEqual({ ready: true });
  });

  it.each([
    ['no attestation', { attested: false }, 'Attestation'],
    ['no seller role', { sellerRole: ' ' }, 'Seller role'],
    ['thin authority description', { authorityDocumentDescription: 'owner' }, 'documentation'],
    ['already submitted', { listing: { ...ready.listing, status: 'pending_review' } }, 'draft'],
    ['no price or confidentiality', { listing: { ...ready.listing, askingPrice: null } }, 'asking price'],
    ['no location', { listing: { ...ready.listing, locationCountry: null } }, 'location'],
  ])('reports what is missing: %s', (_label, changes, fragment) => {
    const result = checkListingReadiness({ ...ready, ...changes });
    expect(result.ready).toBe(false);
    expect(JSON.stringify(result)).toContain(fragment);
  });
});
