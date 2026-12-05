import {
  bigint,
  boolean,
  check,
  date,
  decimal,
  foreignKey,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { sql } from 'drizzle-orm';

const id = (name = 'id') => bigint(name, { mode: 'number' }).primaryKey().autoincrement();

export const aviationManufacturers = mysqlTable('av_manufacturers', {
  id: id(),
  name: varchar('name', { length: 160 }).notNull(),
  countryCode: varchar('country_code', { length: 2 }),
  websiteUrl: varchar('website_url', { length: 500 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_manufacturer_name_uq').on(table.name),
]);

export const aviationAircraftFamilies = mysqlTable('av_families', {
  id: id(),
  manufacturerId: bigint('manufacturer_id', { mode: 'number' }).notNull()
    .references(() => aviationManufacturers.id),
  name: varchar('name', { length: 160 }).notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_family_mfr_name_uq').on(table.manufacturerId, table.name),
]);

export const aviationAircraftModels = mysqlTable('av_models', {
  id: id(),
  familyId: bigint('family_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftFamilies.id),
  name: varchar('name', { length: 160 }).notNull(),
  modelCode: varchar('model_code', { length: 64 }),
  firstProductionYear: int('first_production_year'),
  lastProductionYear: int('last_production_year'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_model_family_name_uq').on(table.familyId, table.name),
  uniqueIndex('av_model_code_uq').on(table.modelCode),
]);

export const aviationAircraftVariants = mysqlTable('av_variants', {
  id: id(),
  modelId: bigint('model_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftModels.id),
  name: varchar('name', { length: 160 }).notNull(),
  variantCode: varchar('variant_code', { length: 64 }),
  firstYear: int('first_year'),
  lastYear: int('last_year'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_variant_model_name_uq').on(table.modelId, table.name),
  uniqueIndex('av_variant_code_uq').on(table.variantCode),
]);

export const aviationSpecificationSources = mysqlTable('av_sources', {
  id: id(),
  name: varchar('name', { length: 200 }).notNull(),
  sourceType: mysqlEnum('source_type', [
    'manufacturer', 'regulator', 'operator', 'inspection', 'public_listing',
    'verified_transaction', 'internal_review', 'other',
  ]).notNull(),
  sourceUrl: varchar('source_url', { length: 1000 }),
  publisher: varchar('publisher', { length: 200 }),
  rightsNote: text('rights_note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_source_name_type_uq').on(table.name, table.sourceType),
  index('av_source_type_idx').on(table.sourceType),
]);

export const aviationSpecificationRevisions = mysqlTable('av_source_revisions', {
  id: id(),
  sourceId: bigint('source_id', { mode: 'number' }).notNull()
    .references(() => aviationSpecificationSources.id),
  revisionLabel: varchar('revision_label', { length: 100 }).notNull(),
  publishedAt: date('published_at'),
  retrievedAt: timestamp('retrieved_at').notNull().defaultNow(),
  contentSha256: varchar('content_sha256', { length: 64 }),
  notes: text('notes'),
}, (table) => [
  uniqueIndex('av_source_revision_uq').on(table.sourceId, table.revisionLabel),
]);

export const aviationTechnicalSpecifications = mysqlTable('av_specifications', {
  id: id(),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }).notNull()
    .references(() => aviationSpecificationRevisions.id),
  revision: int('revision').notNull(),
  effectiveFrom: date('effective_from'),
  effectiveTo: date('effective_to'),
  mtowLbs: int('mtow_lbs'),
  maxLandingWeightLbs: int('max_landing_weight_lbs'),
  maxZeroFuelWeightLbs: int('max_zero_fuel_weight_lbs'),
  basicOperatingWeightLbs: int('basic_operating_weight_lbs'),
  cabinLengthIn: decimal('cabin_length_in', { precision: 8, scale: 2 }),
  cabinWidthIn: decimal('cabin_width_in', { precision: 8, scale: 2 }),
  cabinHeightIn: decimal('cabin_height_in', { precision: 8, scale: 2 }),
  maxPassengers: int('max_passengers'),
  sleepingCapacity: int('sleeping_capacity'),
  serviceCeilingFt: int('service_ceiling_ft'),
  takeoffDistanceFt: int('takeoff_distance_ft'),
  landingDistanceFt: int('landing_distance_ft'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_spec_variant_rev_uq').on(table.variantId, table.revision),
  index('av_spec_source_rev_idx').on(table.sourceRevisionId),
]);

export const aviationRequiredSpecificationFields = mysqlTable('av_required_spec_fields', {
  id: id(),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  fieldKey: varchar('field_key', { length: 100 }).notNull(),
  unit: varchar('unit', { length: 32 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_required_field_variant_uq').on(table.variantId, table.fieldKey),
  index('av_required_field_key_idx').on(table.fieldKey),
]);

export const aviationSpecificationValues = mysqlTable('av_specification_values', {
  id: id(),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  fieldKey: varchar('field_key', { length: 100 }).notNull(),
  value: text('value').notNull(),
  unit: varchar('unit', { length: 32 }),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }).notNull(),
  revision: int('revision').notNull(),
  verificationStatus: mysqlEnum('verification_status', [
    'pending', 'verified', 'disputed', 'rejected',
  ]).notNull().default('pending'),
  verifiedBy: varchar('verified_by', { length: 255 }),
  verifiedAt: timestamp('verified_at'),
  isCurrent: boolean('is_current').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_spec_value_revision_uq').on(table.variantId, table.fieldKey, table.revision),
  uniqueIndex('av_spec_value_source_uq').on(
    table.variantId, table.fieldKey, table.sourceRevisionId,
  ),
  index('av_spec_value_status_idx').on(table.verificationStatus, table.isCurrent),
  index('av_spec_value_source_idx').on(table.sourceRevisionId),
  foreignKey({
    name: 'av_spec_value_source_fk',
    columns: [table.sourceRevisionId],
    foreignColumns: [aviationSpecificationRevisions.id],
  }),
  check(
    'av_spec_verified_has_actor_ck',
    sql.raw("verification_status <> 'verified' OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)"),
  ),
]);

export const aviationPerformanceProfiles = mysqlTable('av_performance_profiles', {
  id: id(),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }).notNull(),
  profileName: varchar('profile_name', { length: 120 }).notNull(),
  rangeNm: int('range_nm'),
  maxCruiseSpeedKtas: int('max_cruise_speed_ktas'),
  longRangeCruiseSpeedKtas: int('long_range_cruise_speed_ktas'),
  maxOperatingAltitudeFt: int('max_operating_altitude_ft'),
  passengerCount: int('passenger_count'),
  reserveMinutes: int('reserve_minutes'),
  takeoffFieldLengthFt: int('takeoff_field_length_ft'),
  landingFieldLengthFt: int('landing_field_length_ft'),
  conditionsNote: text('conditions_note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_perf_profile_uq').on(table.variantId, table.sourceRevisionId, table.profileName),
  index('av_perf_variant_idx').on(table.variantId),
  foreignKey({
    name: 'av_perf_source_rev_fk',
    columns: [table.sourceRevisionId],
    foreignColumns: [aviationSpecificationRevisions.id],
  }),
]);

export const aviationAirframes = mysqlTable('av_airframes', {
  id: id(),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  serialNumber: varchar('serial_number', { length: 100 }).notNull(),
  manufactureYear: int('manufacture_year'),
  deliveryDate: date('delivery_date'),
  countryOfRegistry: varchar('country_of_registry', { length: 2 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
}, (table) => [
  uniqueIndex('av_airframe_variant_serial_uq').on(table.variantId, table.serialNumber),
  index('av_airframe_serial_idx').on(table.serialNumber),
]);

export const aviationRegistrations = mysqlTable('av_registrations', {
  id: id(),
  airframeId: bigint('airframe_id', { mode: 'number' }).notNull()
    .references(() => aviationAirframes.id),
  registrationMark: varchar('registration_mark', { length: 32 }).notNull(),
  countryCode: varchar('country_code', { length: 2 }).notNull(),
  validFrom: date('valid_from').notNull(),
  validTo: date('valid_to'),
  isCurrent: boolean('is_current').notNull().default(false),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_registration_period_uq').on(
    table.countryCode, table.registrationMark, table.validFrom,
  ),
  index('av_registration_airframe_idx').on(table.airframeId, table.isCurrent),
]);

export const aviationParties = mysqlTable('av_parties', {
  id: id(),
  partyType: mysqlEnum('party_type', ['individual', 'company', 'trust', 'government', 'other']).notNull(),
  displayName: varchar('display_name', { length: 255 }).notNull(),
  countryCode: varchar('country_code', { length: 2 }),
  status: mysqlEnum('status', ['active', 'inactive', 'restricted']).notNull().default('active'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
}, (table) => [
  index('av_party_name_idx').on(table.displayName),
  index('av_party_status_idx').on(table.status),
]);

export const aviationOwnershipPeriods = mysqlTable('av_ownership_periods', {
  id: id(),
  airframeId: bigint('airframe_id', { mode: 'number' }).notNull()
    .references(() => aviationAirframes.id),
  partyId: bigint('party_id', { mode: 'number' }).notNull()
    .references(() => aviationParties.id),
  ownershipType: mysqlEnum('ownership_type', [
    'legal_owner', 'beneficial_owner', 'operator', 'trustee', 'lessee', 'other',
  ]).notNull(),
  validFrom: date('valid_from').notNull(),
  validTo: date('valid_to'),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_ownership_period_uq').on(
    table.airframeId, table.partyId, table.ownershipType, table.validFrom,
  ),
  index('av_ownership_airframe_idx').on(table.airframeId, table.validTo),
  index('av_ownership_party_idx').on(table.partyId, table.validTo),
  foreignKey({
    name: 'av_ownership_source_rev_fk',
    columns: [table.sourceRevisionId],
    foreignColumns: [aviationSpecificationRevisions.id],
  }),
]);

export const aviationOwnershipRepresentatives = mysqlTable('av_ownership_reps', {
  id: id(),
  ownershipPeriodId: bigint('ownership_period_id', { mode: 'number' }).notNull()
    .references(() => aviationOwnershipPeriods.id),
  representativePartyId: bigint('representative_party_id', { mode: 'number' }).notNull()
    .references(() => aviationParties.id),
  authorityType: varchar('authority_type', { length: 64 }).notNull(),
  authorityReference: varchar('authority_reference', { length: 500 }),
  validFrom: date('valid_from').notNull(),
  validTo: date('valid_to'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_owner_rep_period_uq').on(
    table.ownershipPeriodId, table.representativePartyId, table.validFrom,
  ),
  index('av_owner_rep_party_idx').on(table.representativePartyId, table.validTo),
]);

export const aviationMaintenanceRecords = mysqlTable('av_maintenance_records', {
  id: id(),
  airframeId: bigint('airframe_id', { mode: 'number' }).notNull()
    .references(() => aviationAirframes.id),
  recordType: mysqlEnum('record_type', [
    'maintenance', 'inspection', 'repair', 'modification', 'airworthiness_directive', 'other',
  ]).notNull(),
  performedAt: date('performed_at').notNull(),
  description: text('description').notNull(),
  facilityProviderId: bigint('facility_provider_id', { mode: 'number' }),
  airframeHours: decimal('airframe_hours', { precision: 10, scale: 1 }),
  landings: int('landings'),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }),
  verificationStatus: mysqlEnum('verification_status', [
    'unverified', 'pending', 'verified', 'disputed',
  ]).notNull().default('unverified'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('av_maint_airframe_date_idx').on(table.airframeId, table.performedAt),
  index('av_maint_type_status_idx').on(table.recordType, table.verificationStatus),
  foreignKey({
    name: 'av_maint_provider_fk',
    columns: [table.facilityProviderId],
    foreignColumns: [aviationServiceProviders.id],
  }),
  foreignKey({
    name: 'av_maint_source_rev_fk',
    columns: [table.sourceRevisionId],
    foreignColumns: [aviationSpecificationRevisions.id],
  }),
]);

export const aviationVerificationRecords = mysqlTable('av_verification_records', {
  id: id(),
  airframeId: bigint('airframe_id', { mode: 'number' }).notNull()
    .references(() => aviationAirframes.id),
  verificationType: mysqlEnum('verification_type', [
    'identity', 'registration', 'ownership', 'representative_authority',
    'maintenance', 'inspection', 'specification', 'media_rights', 'other',
  ]).notNull(),
  outcome: mysqlEnum('outcome', ['pending', 'verified', 'rejected', 'expired', 'disputed'])
    .notNull().default('pending'),
  verifierName: varchar('verifier_name', { length: 255 }),
  verifierOrganization: varchar('verifier_organization', { length: 255 }),
  verifiedAt: timestamp('verified_at'),
  expiresAt: timestamp('expires_at'),
  evidenceReference: varchar('evidence_reference', { length: 500 }),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }),
  internalNotes: text('internal_notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('av_verify_airframe_type_idx').on(table.airframeId, table.verificationType),
  index('av_verify_outcome_expiry_idx').on(table.outcome, table.expiresAt),
  foreignKey({
    name: 'av_verify_source_rev_fk',
    columns: [table.sourceRevisionId],
    foreignColumns: [aviationSpecificationRevisions.id],
  }),
]);

export const aviationEngineModels = mysqlTable('av_engine_models', {
  id: id(),
  manufacturerId: bigint('manufacturer_id', { mode: 'number' }).notNull()
    .references(() => aviationManufacturers.id),
  modelName: varchar('model_name', { length: 160 }).notNull(),
  engineType: mysqlEnum('engine_type', ['turbofan', 'turboprop', 'turboshaft', 'piston', 'other'])
    .notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_engine_mfr_model_uq').on(table.manufacturerId, table.modelName),
]);

export const aviationAirframeEngines = mysqlTable('av_airframe_engines', {
  id: id(),
  airframeId: bigint('airframe_id', { mode: 'number' }).notNull()
    .references(() => aviationAirframes.id),
  engineModelId: bigint('engine_model_id', { mode: 'number' }).notNull()
    .references(() => aviationEngineModels.id),
  position: varchar('position', { length: 32 }).notNull(),
  serialNumber: varchar('serial_number', { length: 100 }),
  installedAt: date('installed_at').notNull(),
  removedAt: date('removed_at'),
  maintenanceProgram: varchar('maintenance_program', { length: 160 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_airframe_engine_position_uq').on(table.airframeId, table.position, table.installedAt),
  index('av_engine_installation_idx').on(table.engineModelId, table.airframeId),
]);

export const aviationAvionicsModels = mysqlTable('av_avionics_models', {
  id: id(),
  manufacturerId: bigint('manufacturer_id', { mode: 'number' }).notNull()
    .references(() => aviationManufacturers.id),
  modelName: varchar('model_name', { length: 160 }).notNull(),
  equipmentType: varchar('equipment_type', { length: 80 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_avionics_mfr_model_uq').on(table.manufacturerId, table.modelName),
]);

export const aviationAirframeAvionics = mysqlTable('av_airframe_avionics', {
  id: id(),
  airframeId: bigint('airframe_id', { mode: 'number' }).notNull()
    .references(() => aviationAirframes.id),
  avionicsModelId: bigint('avionics_model_id', { mode: 'number' }).notNull()
    .references(() => aviationAvionicsModels.id),
  installedAt: date('installed_at').notNull(),
  removedAt: date('removed_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_airframe_avionics_uq').on(table.airframeId, table.avionicsModelId, table.installedAt),
  index('av_avionics_installation_idx').on(table.avionicsModelId, table.airframeId),
]);

export const aviationCabinConfigurations = mysqlTable('av_cabin_configurations', {
  id: id(),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  name: varchar('name', { length: 160 }).notNull(),
  passengerCapacity: int('passenger_capacity'),
  sleepingCapacity: int('sleeping_capacity'),
  cabinLengthIn: decimal('cabin_length_in', { precision: 8, scale: 2 }),
  cabinWidthIn: decimal('cabin_width_in', { precision: 8, scale: 2 }),
  cabinHeightIn: decimal('cabin_height_in', { precision: 8, scale: 2 }),
  isManufacturerStandard: boolean('is_manufacturer_standard').notNull().default(false),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_cabin_variant_name_uq').on(table.variantId, table.name),
  foreignKey({
    name: 'av_cabin_source_rev_fk',
    columns: [table.sourceRevisionId],
    foreignColumns: [aviationSpecificationRevisions.id],
  }),
]);

export const aviationAirports = mysqlTable('av_airports', {
  id: id(),
  icaoCode: varchar('icao_code', { length: 4 }),
  iataCode: varchar('iata_code', { length: 3 }),
  name: varchar('name', { length: 255 }).notNull(),
  city: varchar('city', { length: 120 }),
  countryCode: varchar('country_code', { length: 2 }),
  latitude: decimal('latitude', { precision: 9, scale: 6 }),
  longitude: decimal('longitude', { precision: 9, scale: 6 }),
  elevationFt: int('elevation_ft'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_airport_icao_uq').on(table.icaoCode),
  uniqueIndex('av_airport_iata_uq').on(table.iataCode),
  index('av_airport_country_city_idx').on(table.countryCode, table.city),
]);

export const aviationServiceProviders = mysqlTable('av_service_providers', {
  id: id(),
  name: varchar('name', { length: 255 }).notNull(),
  providerType: mysqlEnum('provider_type', [
    'maintenance', 'inspection', 'fbo', 'operator', 'broker', 'escrow', 'other',
  ]).notNull(),
  countryCode: varchar('country_code', { length: 2 }),
  websiteUrl: varchar('website_url', { length: 500 }),
  status: mysqlEnum('status', ['active', 'inactive', 'unverified']).notNull().default('unverified'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_provider_name_country_uq').on(table.name, table.countryCode),
  index('av_provider_type_status_idx').on(table.providerType, table.status),
]);

export const aviationFbos = mysqlTable('av_fbos', {
  id: id(),
  airportId: bigint('airport_id', { mode: 'number' }).notNull()
    .references(() => aviationAirports.id),
  providerId: bigint('provider_id', { mode: 'number' }).notNull()
    .references(() => aviationServiceProviders.id),
  terminalName: varchar('terminal_name', { length: 160 }),
  servicesDescription: text('services_description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_fbo_airport_provider_uq').on(table.airportId, table.providerId),
  index('av_fbo_provider_idx').on(table.providerId),
]);

export const aviationOperatingCostEstimates = mysqlTable('av_operating_costs', {
  id: id(),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }).notNull()
    .references(() => aviationSpecificationRevisions.id),
  costName: varchar('cost_name', { length: 120 }).notNull(),
  currencyCode: varchar('currency_code', { length: 3 }).notNull(),
  annualFixedCost: decimal('annual_fixed_cost', { precision: 15, scale: 2 }),
  hourlyVariableCost: decimal('hourly_variable_cost', { precision: 12, scale: 2 }),
  annualHoursBasis: int('annual_hours_basis'),
  effectiveAt: date('effective_at').notNull(),
  assumptions: text('assumptions'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_cost_variant_source_name_uq').on(
    table.variantId, table.sourceRevisionId, table.costName,
  ),
  index('av_cost_effective_idx').on(table.variantId, table.effectiveAt),
]);

export const aviationMarketPrices = mysqlTable('av_market_prices', {
  id: id(),
  airframeId: bigint('airframe_id', { mode: 'number' }).notNull()
    .references(() => aviationAirframes.id),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' }).notNull()
    .references(() => aviationSpecificationRevisions.id),
  priceType: mysqlEnum('price_type', ['asking', 'verified_transaction']).notNull(),
  amount: decimal('amount', { precision: 16, scale: 2 }).notNull(),
  currencyCode: varchar('currency_code', { length: 3 }).notNull(),
  observedAt: date('observed_at').notNull(),
  confidentiality: mysqlEnum('confidentiality', ['public', 'restricted', 'confidential'])
    .notNull().default('restricted'),
  verificationId: bigint('verification_id', { mode: 'number' })
    .references(() => aviationVerificationRecords.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('av_price_airframe_date_idx').on(table.airframeId, table.observedAt),
  index('av_price_type_confidential_idx').on(table.priceType, table.confidentiality),
  check(
    'av_verified_price_requires_verification',
    sql.raw("price_type <> 'verified_transaction' OR verification_id IS NOT NULL"),
  ),
]);

export const aviationBrokers = mysqlTable('av_brokers', {
  id: id(),
  partyId: bigint('party_id', { mode: 'number' }).notNull()
    .references(() => aviationParties.id),
  licenseJurisdiction: varchar('license_jurisdiction', { length: 80 }),
  licenseNumber: varchar('license_number', { length: 100 }),
  authorizationStatus: mysqlEnum('authorization_status', [
    'pending', 'authorized', 'suspended', 'expired', 'revoked',
  ]).notNull().default('pending'),
  authorizedAt: timestamp('authorized_at'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_broker_party_license_uq').on(
    table.partyId, table.licenseJurisdiction, table.licenseNumber,
  ),
  index('av_broker_status_expiry_idx').on(table.authorizationStatus, table.expiresAt),
]);
