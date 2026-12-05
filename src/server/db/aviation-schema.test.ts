import { describe, expect, it } from 'vitest';
import { getTableConfig } from 'drizzle-orm/mysql-core';
import {
  aircraft,
  aviationAircraftAvailability,
  aviationAirframes,
  aviationAuditLogs,
  aviationFloorPlans,
  aviationMarketPriceTransactions,
  aviationMarketPrices,
  aviationRequiredSpecificationFields,
  aviationSpecificationValues,
  aviationTechnicalSpecifications,
  aviationTransactionRoomMembers,
  aviationVerificationRecords,
  exchangeListings,
  mediaAssets,
} from './schema.js';

function foreignTargets(table: Parameters<typeof getTableConfig>[0]): string[] {
  return getTableConfig(table).foreignKeys.map((foreignKey) => {
    const reference = foreignKey.reference();
    return `${getTableConfig(reference.foreignTable).name}.${reference.foreignColumns
      .map((column) => column.name)
      .join(',')}`;
  });
}

function hasUniqueIndex(
  table: Parameters<typeof getTableConfig>[0],
  columns: string[],
): boolean {
  return getTableConfig(table).indexes.some((index) => {
    if (!index.config.unique) return false;
    return index.config.columns
      .map((column) => ('name' in column ? column.name : ''))
      .join(',') === columns.join(',');
  });
}

describe('aviation intelligence relational schema', () => {
  it('normalizes airframes, sourced specifications, and serial uniqueness', () => {
    expect(foreignTargets(aviationAirframes)).toContain('av_variants.id');
    expect(foreignTargets(aviationTechnicalSpecifications)).toEqual(
      expect.arrayContaining(['av_variants.id', 'av_source_revisions.id']),
    );
    expect(foreignTargets(aviationRequiredSpecificationFields)).toContain('av_variants.id');
    expect(foreignTargets(aviationSpecificationValues)).toEqual(
      expect.arrayContaining(['av_variants.id', 'av_source_revisions.id']),
    );
    expect(hasUniqueIndex(aviationSpecificationValues, ['variant_id', 'field_key', 'revision'])).toBe(true);
    expect(hasUniqueIndex(
      aviationSpecificationValues,
      ['variant_id', 'field_key', 'source_revision_id'],
    )).toBe(true);
    expect(getTableConfig(aviationSpecificationValues).checks.map((constraint) => constraint.name))
      .toContain('av_spec_verified_has_actor_ck');
    expect(hasUniqueIndex(aviationAirframes, ['variant_id', 'serial_number'])).toBe(true);
  });

  it('extends existing listing and media records instead of replacing their stores', () => {
    expect(foreignTargets(aircraft)).toContain('av_airframes.id');
    expect(foreignTargets(exchangeListings)).toContain('av_airframes.id');
    expect(foreignTargets(mediaAssets)).toContain('av_airframes.id');
    expect(foreignTargets(mediaAssets)).toContain('av_verification_records.id');
    expect(getTableConfig(mediaAssets).columns.map((column) => column.name)).toEqual(
      expect.arrayContaining([
        'publication_rights_status',
        'publication_scope',
        'rights_valid_until',
        'rights_evidence_reference',
      ]),
    );
    expect(foreignTargets(aviationFloorPlans)).toEqual(
      expect.arrayContaining(['media_assets.id', 'av_variants.id']),
    );
  });

  it('requires verification for verified transaction prices and relates them to exchange transactions', () => {
    expect(foreignTargets(aviationMarketPrices)).toEqual(
      expect.arrayContaining(['av_airframes.id', 'av_source_revisions.id', 'av_verification_records.id']),
    );
    expect(getTableConfig(aviationMarketPrices).checks.map((constraint) => constraint.name))
      .toContain('av_verified_price_requires_verification');
    expect(foreignTargets(aviationMarketPriceTransactions)).toEqual(
      expect.arrayContaining(['av_market_prices.id', 'exchange_txns.id']),
    );
  });

  it('constrains listing availability, room membership, and user audit attribution', () => {
    expect(foreignTargets(aviationAircraftAvailability)).toEqual(
      expect.arrayContaining(['av_airframes.id', 'exchange_listings.id,airframe_id']),
    );
    expect(foreignTargets(aviationTransactionRoomMembers)).toEqual(
      expect.arrayContaining(['av_transaction_rooms.id', 'av_parties.id']),
    );
    expect(foreignTargets(aviationAuditLogs)).toContain('user.id');
    expect(getTableConfig(aviationAuditLogs).checks.map((constraint) => constraint.name))
      .toContain('av_audit_user_actor_ck');
  });

  it('records verification history with explicit source provenance', () => {
    expect(foreignTargets(aviationVerificationRecords)).toEqual(
      expect.arrayContaining(['av_airframes.id', 'av_source_revisions.id']),
    );
  });
});
