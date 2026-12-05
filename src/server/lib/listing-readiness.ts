export interface ListingReadinessInput {
  attested: boolean;
  sellerRole: string | null;
  authorityDocumentDescription: string | null;
  listing: {
    manufacturer: string;
    model: string;
    year: number;
    serialNumber: string;
    locationCountry: string | null;
    askingPrice: string | null;
    priceOnRequest: boolean | null;
    status: string | null;
  };
}

export type ListingReadiness =
  | { ready: true }
  | { ready: false; missing: string[] };

const MIN_AUTHORITY_DESCRIPTION = 20;

/** Pre-review completeness only; passing it never implies verification or publication. */
export function checkListingReadiness(input: ListingReadinessInput): ListingReadiness {
  const missing: string[] = [];
  const { listing } = input;

  if (listing.status !== 'draft') missing.push('Only draft listings can be submitted for review.');
  if (!input.attested) missing.push('Attestation of authority to sell is required.');
  if (!input.sellerRole?.trim()) missing.push('Seller role (owner, authorised representative, broker, trustee) is required.');
  if ((input.authorityDocumentDescription?.trim().length ?? 0) < MIN_AUTHORITY_DESCRIPTION
    && input.sellerRole?.trim() !== 'owner') {
    missing.push('Describe the documentation establishing authority to sell.');
  }
  if (!listing.locationCountry?.trim()) missing.push('Aircraft location country is required.');
  if (!listing.priceOnRequest && !listing.askingPrice) {
    missing.push('Provide an asking price or mark the price as confidential.');
  }

  return missing.length === 0 ? { ready: true } : { ready: false, missing };
}
