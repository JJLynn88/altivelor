export interface CommercialSnapshot {
  observedAt: string;
  verifiedInventory: number;
  brokerRecords: number;
  qualifiedBuyerRecords: number;
  listingsAwaitingReview: number;
}

export const readinessMetrics = [
  { label: 'Verified inventory', key: 'verifiedInventory', definition: 'Active exchange airframes with current, same-version authority and aircraft identity grants.' },
  { label: 'Active broker records', key: 'brokerRecords', definition: 'Distinct email addresses on active broker seller records with verified identity and authority.' },
  { label: 'Qualified buyer records', key: 'qualifiedBuyerRecords', definition: 'Distinct email addresses on active buyer records with verified identity, finances and proof of funds.' },
  { label: 'Listings awaiting review', key: 'listingsAwaitingReview', definition: 'Exchange listings currently pending review.' },
] as const;

export const metricsAwaitingSources = [
  ['Customer acquisition cost', 'Approved acquisition spend and attributed new customers'],
  ['Conversion', 'Consistent funnel events and cohort denominators'],
  ['Contracted revenue', 'Executed agreements with recognized contract values'],
  ['Realized revenue', 'Reconciled accounting receipts'],
  ['Contribution margin', 'Reconciled revenue and attributable variable costs'],
  ['Retention', 'Consented customer cohorts and repeat activity'],
  ['Partner performance', 'Attributed referrals and verified outcomes'],
] as const;
