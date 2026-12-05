import {
  mysqlTable,
  int,
  varchar,
  text,
  boolean,
  timestamp,
  decimal,
  json,
  mysqlEnum,
  date,
  tinyint,
  bigint,
  check,
  index,
  foreignKey,
  uniqueIndex,
  customType,
  primaryKey,
} from 'drizzle-orm/mysql-core';
import { sql } from 'drizzle-orm';
import {
  aviationAirframes,
  aviationAircraftVariants,
  aviationBrokers,
  aviationCabinConfigurations,
  aviationMarketPrices,
  aviationParties,
  aviationSpecificationRevisions,
  aviationVerificationRecords,
} from './aviation-schema';

export * from './aviation-schema';

// ─── Aircraft Listings ────────────────────────────────────────────────────────

export const aircraft = mysqlTable('aircraft', {
  id: int('id').primaryKey().autoincrement(),
  airframeId: bigint('airframe_id', { mode: 'number' })
    .references(() => aviationAirframes.id),

  // Identity
  manufacturer: varchar('manufacturer', { length: 100 }).notNull(),
  model: varchar('model', { length: 100 }).notNull(),
  year: int('year').notNull(),
  serialNumber: varchar('serial_number', { length: 100 }),
  registrationNumber: varchar('registration_number', { length: 50 }),

  // Pricing & Economics
  askingPrice: decimal('asking_price', { precision: 15, scale: 2 }),
  priceOnRequest: boolean('price_on_request').default(false),
  estimatedAnnualFixedCost: decimal('estimated_annual_fixed_cost', { precision: 12, scale: 2 }),
  estimatedDryHourlyCost: decimal('estimated_dry_hourly_cost', { precision: 10, scale: 2 }),
  estimatedWetHourlyCost: decimal('estimated_wet_hourly_cost', { precision: 10, scale: 2 }),
  estimatedAnnualCharterRevenue: decimal('estimated_annual_charter_revenue', { precision: 12, scale: 2 }),
  estimatedNetAnnualCost: decimal('estimated_net_annual_cost', { precision: 12, scale: 2 }),

  // Airframe
  totalAirframeHours: decimal('total_airframe_hours', { precision: 10, scale: 1 }),
  totalLandings: int('total_landings'),
  totalCycles: int('total_cycles'),

  // Engines
  engineMake: varchar('engine_make', { length: 100 }),
  engineModel: varchar('engine_model', { length: 100 }),
  engine1Hours: decimal('engine1_hours', { precision: 10, scale: 1 }),
  engine2Hours: decimal('engine2_hours', { precision: 10, scale: 1 }),
  engine3Hours: decimal('engine3_hours', { precision: 10, scale: 1 }),
  engine4Hours: decimal('engine4_hours', { precision: 10, scale: 1 }),
  engineMaintenanceProgram: varchar('engine_maintenance_program', { length: 200 }),

  // APU
  apuMake: varchar('apu_make', { length: 100 }),
  apuModel: varchar('apu_model', { length: 100 }),
  apuHours: decimal('apu_hours', { precision: 10, scale: 1 }),
  apuMaintenanceProgram: varchar('apu_maintenance_program', { length: 200 }),

  // Cabin
  passengerCapacity: int('passenger_capacity'),
  sleepingCapacity: int('sleeping_capacity'),
  cabinHeightIn: decimal('cabin_height_in', { precision: 5, scale: 2 }),
  cabinWidthIn: decimal('cabin_width_in', { precision: 5, scale: 2 }),
  cabinLengthIn: decimal('cabin_length_in', { precision: 6, scale: 2 }),
  cabinClass: varchar('cabin_class', { length: 100 }),

  // Performance
  maxRangeNm: int('max_range_nm'),
  maxCruiseSpeedKtas: int('max_cruise_speed_ktas'),
  maxAltitudeFt: int('max_altitude_ft'),

  // Location & Availability
  locationCity: varchar('location_city', { length: 100 }),
  locationCountry: varchar('location_country', { length: 100 }),
  locationRegion: varchar('location_region', { length: 100 }),
  availabilityStatus: varchar('availability_status', { length: 50 }).default('available'),
  availableFrom: timestamp('available_from'),
  offMarket: boolean('off_market').default(false),

  // History
  maintenanceNotes: text('maintenance_notes'),
  damageHistory: boolean('damage_history').default(false),
  damageHistoryNotes: text('damage_history_notes'),
  previousOwners: int('previous_owners'),
  operatingHistory: text('operating_history'),

  // Media
  photos: json('photos').$type<string[]>().default([]),
  interiorPhotos: json('interior_photos').$type<string[]>().default([]),
  floorPlanUrl: varchar('floor_plan_url', { length: 500 }),
  manufacturerPhotoUrl: varchar('manufacturer_photo_url', { length: 500 }),

  // Verification
  altivelorVerified: boolean('altivelor_verified').default(false),
  verifiedAt: timestamp('verified_at'),
  verifiedBy: varchar('verified_by', { length: 100 }),

  // Listing management
  status: varchar('status', { length: 50 }).default('draft'), // draft | active | sold | withdrawn
  listingType: varchar('listing_type', { length: 50 }).default('sale'), // sale | charter | both
  featuredListing: boolean('featured_listing').default(false),
  sellerName: varchar('seller_name', { length: 200 }),
  sellerContact: varchar('seller_contact', { length: 200 }),
  sellerNotes: text('seller_notes'),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ─── Inquiries ────────────────────────────────────────────────────────────────

export const inquiries = mysqlTable('inquiries', {
  id: int('id').primaryKey().autoincrement(),
  aircraftId: int('aircraft_id').references(() => aircraft.id),
  inquiryType: varchar('inquiry_type', { length: 50 }).notNull(), // dossier | viewing | ownership_calc | connect_seller | general
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 50 }),
  company: varchar('company', { length: 200 }),
  message: text('message'),
  preferredContactMethod: varchar('preferred_contact_method', { length: 50 }),
  status: varchar('status', { length: 50 }).default('new'), // new | contacted | closed
  createdAt: timestamp('created_at').defaultNow(),
});

// ─── Comparisons (saved compare sets) ────────────────────────────────────────

export const comparisons = mysqlTable('comparisons', {
  id: int('id').primaryKey().autoincrement(),
  sessionId: varchar('session_id', { length: 100 }).notNull(),
  aircraftIds: json('aircraft_ids').$type<number[]>().default([]),
  createdAt: timestamp('created_at').defaultNow(),
});


// ─── Mission Studio ───────────────────────────────────────────────────────────

export const missionProfiles = mysqlTable('mission_profiles', {
  id: int('id').primaryKey().autoincrement(),
  sessionId: varchar('session_id', { length: 100 }).notNull(),

  homeAirportIata: varchar('home_airport_iata', { length: 10 }).notNull(),
  homeAirportName: varchar('home_airport_name', { length: 200 }).notNull(),
  homeAirportLat: decimal('home_airport_lat', { precision: 9, scale: 6 }).notNull(),
  homeAirportLon: decimal('home_airport_lon', { precision: 9, scale: 6 }).notNull(),
  homeAirportCity: varchar('home_airport_city', { length: 100 }),
  homeAirportCountry: varchar('home_airport_country', { length: 100 }),

  acquisitionBudgetMin: decimal('acquisition_budget_min', { precision: 15, scale: 0 }),
  acquisitionBudgetMax: decimal('acquisition_budget_max', { precision: 15, scale: 0 }),
  annualOperatingBudget: decimal('annual_operating_budget', { precision: 12, scale: 0 }),
  cabinPreference: varchar('cabin_preference', { length: 100 }),
  tallestPassengerHeightIn: int('tallest_passenger_height_in'),
  internationalTravel: boolean('international_travel').default(false),
  considerCharterOffset: boolean('consider_charter_offset').default(false),
  travelPurpose: varchar('travel_purpose', { length: 50 }),

  computedAnnualRoundTrips: int('computed_annual_round_trips'),
  computedAnnualLegs: int('computed_annual_legs'),
  computedEstimatedAnnualHours: decimal('computed_estimated_annual_hours', { precision: 8, scale: 1 }),
  computedAnnualNauticalMiles: int('computed_annual_nautical_miles'),
  computedAvgPassengers: decimal('computed_avg_passengers', { precision: 4, scale: 1 }),
  computedMaxPassengers: int('computed_max_passengers'),
  computedLongestLegNm: int('computed_longest_leg_nm'),
  computedRequiredRangeNm: int('computed_required_range_nm'),

  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  email: varchar('email', { length: 255 }),
  company: varchar('company', { length: 200 }),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ─── Charter Network ──────────────────────────────────────────────────────────

// Owner's aircraft charter profile
export const charterProfiles = mysqlTable('charter_profiles', {
  id: int('id').primaryKey().autoincrement(),
  sessionId: varchar('session_id', { length: 100 }).notNull(),

  // Aircraft
  aircraftManufacturer: varchar('aircraft_manufacturer', { length: 100 }).notNull(),
  aircraftModel: varchar('aircraft_model', { length: 100 }).notNull(),
  aircraftYear: int('aircraft_year'),
  registrationNumber: varchar('registration_number', { length: 50 }),
  homeAirportIata: varchar('home_airport_iata', { length: 10 }).notNull(),
  homeAirportName: varchar('home_airport_name', { length: 200 }).notNull(),

  // Usage
  annualPersonalHours: decimal('annual_personal_hours', { precision: 6, scale: 1 }).notNull(),
  availableCharterDaysPerMonth: int('available_charter_days_per_month').notNull(),
  maxAnnualCharterHours: int('max_annual_charter_hours'),
  minimumBookingNoticeHours: int('minimum_booking_notice_hours').default(48),

  // Restrictions
  preferredDestinations: text('preferred_destinations'), // JSON array of regions
  restrictedDates: text('restricted_dates'), // JSON array of date ranges
  operatingRestrictions: text('operating_restrictions'), // free text

  // Contact
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  company: varchar('company', { length: 200 }),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// Charter calendar events
export const charterCalendarEvents = mysqlTable('charter_cal_events', {
  id: int('id').primaryKey().autoincrement(),
  charterProfileId: int('charter_profile_id').references(() => charterProfiles.id).notNull(),

  eventType: varchar('event_type', { length: 50 }).notNull(), // 'personal' | 'available' | 'maintenance' | 'confirmed_charter'
  title: varchar('title', { length: 200 }),
  startDate: varchar('start_date', { length: 20 }).notNull(), // ISO date string
  endDate: varchar('end_date', { length: 20 }).notNull(),
  notes: text('notes'),

  createdAt: timestamp('created_at').defaultNow(),
});

// Operator proposal requests
export const charterProposalRequests = mysqlTable('charter_proposals', {
  id: int('id').primaryKey().autoincrement(),
  charterProfileId: int('charter_profile_id').references(() => charterProfiles.id),

  // Owner contact (may be submitted without a full profile)
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 50 }),

  // Aircraft
  aircraftManufacturer: varchar('aircraft_manufacturer', { length: 100 }).notNull(),
  aircraftModel: varchar('aircraft_model', { length: 100 }).notNull(),
  aircraftYear: int('aircraft_year'),
  homeAirportIata: varchar('home_airport_iata', { length: 10 }),
  homeAirportName: varchar('home_airport_name', { length: 200 }),

  // Preferences
  annualPersonalHours: decimal('annual_personal_hours', { precision: 6, scale: 1 }),
  targetCharterHoursPerYear: int('target_charter_hours_per_year'),
  additionalNotes: text('additional_notes'),

  status: varchar('status', { length: 50 }).default('pending'), // pending | sent | received_proposals

  createdAt: timestamp('created_at').defaultNow(),
});


// ─── Altivelor Exchange ───────────────────────────────────────────────────────

// Buyer registrations
export const exchangeBuyers = mysqlTable('exchange_buyers', {
  id: int('id').primaryKey().autoincrement(),
  sessionToken: varchar('session_token', { length: 100 }).notNull(),

  // Identity
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 50 }),
  company: varchar('company', { length: 200 }),
  country: varchar('country', { length: 100 }),
  passportCountry: varchar('passport_country', { length: 100 }),

  // Acquisition requirements
  aircraftCategory: varchar('aircraft_category', { length: 100 }),
  preferredManufacturers: text('preferred_manufacturers'),
  preferredModels: text('preferred_models'),
  minYear: int('min_year'),
  maxYear: int('max_year'),
  maxAirframeHours: int('max_airframe_hours'),
  minRangeNm: int('min_range_nm'),
  minPassengers: int('min_passengers'),

  // Budget & financing
  acquisitionBudgetMin: decimal('acquisition_budget_min', { precision: 15, scale: 2 }),
  acquisitionBudgetMax: decimal('acquisition_budget_max', { precision: 15, scale: 2 }),
  financingRequired: boolean('financing_required').default(false),
  financingNotes: text('financing_notes'),
  proofOfFundsStatus: varchar('proof_of_funds_status', { length: 50 }).default('not_submitted'), // not_submitted | submitted | under_review | verified | rejected

  // Timeline
  purchaseTimeline: varchar('purchase_timeline', { length: 100 }),
  preferredDeliveryLocation: varchar('preferred_delivery_location', { length: 200 }),

  // Mission profile
  primaryMissionDescription: text('primary_mission_description'),
  annualFlightHours: int('annual_flight_hours'),
  primaryBaseAirport: varchar('primary_base_airport', { length: 10 }),

  // Broker
  representedByBroker: boolean('represented_by_broker').default(false),
  brokerName: varchar('broker_name', { length: 200 }),
  brokerFirm: varchar('broker_firm', { length: 200 }),
  brokerEmail: varchar('broker_email', { length: 255 }),
  brokerCompensationDisclosed: boolean('broker_compensation_disclosed').default(false),
  brokerCompensationTerms: text('broker_compensation_terms'),

  // Verification
  identityVerificationStatus: varchar('identity_verification_status', { length: 50 }).default('pending'), // pending | submitted | under_review | verified | rejected
  financialVerificationStatus: varchar('financial_verification_status', { length: 50 }).default('pending'),
  altivelorApproved: boolean('altivelor_approved').default(false),
  approvedAt: timestamp('approved_at'),

  additionalNotes: text('additional_notes'),
  status: varchar('status', { length: 50 }).default('pending'), // pending | active | inactive | suspended

  // Opaque identifier for public verification status; never an email or name.
  publicVerificationId: varchar('public_verification_id', { length: 40 }),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
}, (table) => [
  uniqueIndex('exb_public_verification_uq').on(table.publicVerificationId),
]);

// Seller registrations
export const exchangeSellers = mysqlTable('exchange_sellers', {
  id: int('id').primaryKey().autoincrement(),
  sessionToken: varchar('session_token', { length: 100 }).notNull(),

  // Identity
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 50 }),
  company: varchar('company', { length: 200 }),
  country: varchar('country', { length: 100 }),

  // Authority to sell
  sellerRole: varchar('seller_role', { length: 100 }), // owner | authorized_rep | broker | trustee | estate_rep
  authorityDocumentDescription: text('authority_document_description'),
  authorityVerificationStatus: varchar('authority_verification_status', { length: 50 }).default('pending'),

  // Broker
  representedByBroker: boolean('represented_by_broker').default(false),
  brokerName: varchar('broker_name', { length: 200 }),
  brokerFirm: varchar('broker_firm', { length: 200 }),
  brokerEmail: varchar('broker_email', { length: 255 }),
  brokerCompensationDisclosed: boolean('broker_compensation_disclosed').default(false),
  brokerCompensationTerms: text('broker_compensation_terms'),

  // Verification
  identityVerificationStatus: varchar('identity_verification_status', { length: 50 }).default('pending'),
  altivelorApproved: boolean('altivelor_approved').default(false),
  approvedAt: timestamp('approved_at'),

  status: varchar('status', { length: 50 }).default('pending'),

  // Opaque identifier for public verification status; never an email or name.
  publicVerificationId: varchar('public_verification_id', { length: 40 }),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
}, (table) => [
  uniqueIndex('exs_public_verification_uq').on(table.publicVerificationId),
]);

// Exchange aircraft listings (distinct from the main aircraft catalog)
export const exchangeListings = mysqlTable('exchange_listings', {
  id: int('id').primaryKey().autoincrement(),
  airframeId: bigint('airframe_id', { mode: 'number' })
    .references(() => aviationAirframes.id),
  sellerId: int('seller_id').references(() => exchangeSellers.id).notNull(),

  // Aircraft identity (MSN used for dedup)
  manufacturer: varchar('manufacturer', { length: 100 }).notNull(),
  model: varchar('model', { length: 100 }).notNull(),
  year: int('year').notNull(),
  serialNumber: varchar('serial_number', { length: 100 }).notNull(), // unique enforced at API layer
  registrationNumber: varchar('registration_number', { length: 50 }),
  registrationCountry: varchar('registration_country', { length: 100 }),

  // Pricing
  askingPrice: decimal('asking_price', { precision: 15, scale: 2 }),
  priceOnRequest: boolean('price_on_request').default(false),
  currency: varchar('currency', { length: 10 }).default('USD'),

  // Airframe
  totalAirframeHours: decimal('total_airframe_hours', { precision: 10, scale: 1 }),
  totalLandings: int('total_landings'),
  engineProgram: varchar('engine_program', { length: 200 }),
  apuProgram: varchar('apu_program', { length: 200 }),

  // Location
  locationCity: varchar('location_city', { length: 100 }),
  locationCountry: varchar('location_country', { length: 100 }),
  preferredDeliveryLocation: varchar('preferred_delivery_location', { length: 200 }),

  // History
  damageHistory: boolean('damage_history').default(false),
  damageHistoryNotes: text('damage_history_notes'),
  previousOwners: int('previous_owners'),

  // Documents submitted (descriptions only — no file storage in this phase)
  maintenanceRecordsDescription: text('maintenance_records_description'),
  logbooksAvailable: boolean('logbooks_available').default(false),
  titleClearDescription: text('title_clear_description'),

  // Seller notes
  sellerNotes: text('seller_notes'),

  // Verification
  aircraftVerificationStatus: varchar('aircraft_verification_status', { length: 50 }).default('pending'), // pending | under_review | verified | rejected
  altivelorVerified: boolean('altivelor_verified').default(false),
  verifiedAt: timestamp('verified_at'),

  status: varchar('status', { length: 50 }).default('draft'), // draft | pending_review | active | under_offer | sold | withdrawn

  // Opaque identifier for public verification status; never derived from the serial.
  publicVerificationId: varchar('public_verification_id', { length: 40 }),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
}, (table) => [
  uniqueIndex('exl_public_verification_uq').on(table.publicVerificationId),
  uniqueIndex('exl_id_airframe_uq').on(table.id, table.airframeId),
]);

// Transactions (buyer ↔ seller introductions)
export const exchangeTransactions = mysqlTable('exchange_txns', {
  id: int('id').primaryKey().autoincrement(),
  listingId: int('listing_id').references(() => exchangeListings.id).notNull(),
  buyerId: int('buyer_id').references(() => exchangeBuyers.id).notNull(),
  sellerId: int('seller_id').references(() => exchangeSellers.id).notNull(),

  // Commission & protected introduction
  commissionRatePct: decimal('commission_rate_pct', { precision: 5, scale: 2 }),
  commissionAgreementStatus: varchar('commission_agreement_status', { length: 50 }).default('pending'), // pending | buyer_reviewed | seller_reviewed | both_reviewed | executed
  protectedIntroductionStatus: varchar('protected_intro_status', { length: 50 }).default('pending'),

  // Seller approval of introduction
  sellerApprovalStatus: varchar('seller_approval_status', { length: 50 }).default('pending'), // pending | approved | declined
  sellerApprovedAt: timestamp('seller_approved_at'),

  // Transaction progress
  stage: varchar('stage', { length: 100 }).default('introduction_pending'),
  // Stages: introduction_pending | introduction_approved | direct_access_granted |
  //         negotiation | offer_submitted | offer_accepted | offer_declined |
  //         inspection_scheduled | inspection_complete | title_verification |
  //         escrow_initiated | closed | withdrawn

  // Pre-purchase inspection
  inspectionRequestedAt: timestamp('inspection_requested_at'),
  inspectionScheduledAt: timestamp('inspection_scheduled_at'),
  inspectionLocation: varchar('inspection_location', { length: 200 }),
  inspectionNotes: text('inspection_notes'),

  // Title
  titleVerificationStatus: varchar('title_verification_status', { length: 50 }).default('not_initiated'),

  // Escrow
  escrowStatus: varchar('escrow_status', { length: 50 }).default('not_initiated'),
  escrowProvider: varchar('escrow_provider', { length: 200 }),

  notes: text('notes'),
  closedAt: timestamp('closed_at'),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// Transaction messages (private room)
export const exchangeMessages = mysqlTable('exchange_messages', {
  id: int('id').primaryKey().autoincrement(),
  transactionId: int('transaction_id').references(() => exchangeTransactions.id).notNull(),

  senderRole: varchar('sender_role', { length: 50 }).notNull(), // buyer | seller | altivelor | broker
  senderName: varchar('sender_name', { length: 200 }).notNull(),
  senderEmail: varchar('sender_email', { length: 255 }),
  messageText: text('message_text').notNull(),
  isSystemMessage: boolean('is_system_message').default(false),

  createdAt: timestamp('created_at').defaultNow(),
});

// Transaction documents
export const exchangeDocuments = mysqlTable('exchange_docs', {
  id: int('id').primaryKey().autoincrement(),
  transactionId: int('transaction_id').references(() => exchangeTransactions.id),
  listingId: int('listing_id').references(() => exchangeListings.id),

  documentType: varchar('document_type', { length: 100 }).notNull(),
  // Types: maintenance_records | logbook | title_report | inspection_report |
  //        purchase_agreement | escrow_instructions | authority_to_sell |
  //        proof_of_funds | identity_document | other
  documentName: varchar('document_name', { length: 300 }).notNull(),
  documentDescription: text('document_description'),
  uploadedByRole: varchar('uploaded_by_role', { length: 50 }).notNull(), // buyer | seller | altivelor
  uploadedByName: varchar('uploaded_by_name', { length: 200 }),
  accessLevel: varchar('access_level', { length: 50 }).default('transaction_parties'), // transaction_parties | altivelor_only | all_parties
  fileUrl: varchar('file_url', { length: 500 }), // populated when file storage is integrated

  createdAt: timestamp('created_at').defaultNow(),
});

// Offers
export const exchangeOffers = mysqlTable('exchange_offers', {
  id: int('id').primaryKey().autoincrement(),
  transactionId: int('transaction_id').references(() => exchangeTransactions.id).notNull(),

  offerAmount: decimal('offer_amount', { precision: 15, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 10 }).default('USD'),
  offerType: varchar('offer_type', { length: 50 }).default('purchase'), // purchase | counter
  contingencies: text('contingencies'),
  closingTimelineDays: int('closing_timeline_days'),
  depositAmount: decimal('deposit_amount', { precision: 15, scale: 2 }),
  inspectionContingency: boolean('inspection_contingency').default(true),
  financingContingency: boolean('financing_contingency').default(false),
  additionalTerms: text('additional_terms'),

  status: varchar('status', { length: 50 }).default('submitted'), // submitted | under_review | accepted | declined | countered | withdrawn | expired
  submittedByRole: varchar('submitted_by_role', { length: 50 }).notNull(), // buyer | seller
  respondedAt: timestamp('responded_at'),
  responseNotes: text('response_notes'),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// Private Buyer Mandates (reverse marketplace)
export const exchangeMandates = mysqlTable('exchange_mandates', {
  id: int('id').primaryKey().autoincrement(),
  buyerId: int('buyer_id').references(() => exchangeBuyers.id),

  // Mandate details (published confidentially — no PII exposed)
  mandateRef: varchar('mandate_ref', { length: 20 }).notNull(), // e.g. ALT-M-0042
  aircraftCategory: varchar('aircraft_category', { length: 100 }).notNull(),
  preferredManufacturers: text('preferred_manufacturers'),
  preferredModels: text('preferred_models'),
  minYear: int('min_year'),
  maxYear: int('max_year'),
  maxAirframeHours: int('max_airframe_hours'),
  minRangeNm: int('min_range_nm'),
  minPassengers: int('min_passengers'),
  budgetRange: varchar('budget_range', { length: 100 }), // e.g. "$25M – $35M" — no exact figure
  purchaseTimeline: varchar('purchase_timeline', { length: 100 }),
  preferredDeliveryLocation: varchar('preferred_delivery_location', { length: 200 }),
  additionalRequirements: text('additional_requirements'),

  // Confidentiality — buyer identity never exposed on mandate
  buyerIdentityProtected: boolean('buyer_identity_protected').default(true),

  status: varchar('status', { length: 50 }).default('active'), // active | fulfilled | withdrawn

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// Mandate responses (sellers responding to a mandate)
export const exchangeMandateResponses = mysqlTable('exchange_mandate_resp', {
  id: int('id').primaryKey().autoincrement(),
  mandateId: int('mandate_id').references(() => exchangeMandates.id).notNull(),

  // Respondent (seller or broker)
  respondentRole: varchar('respondent_role', { length: 50 }).notNull(), // seller | broker
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 50 }),
  company: varchar('company', { length: 200 }),

  // Aircraft being offered
  manufacturer: varchar('manufacturer', { length: 100 }).notNull(),
  model: varchar('model', { length: 100 }).notNull(),
  year: int('year').notNull(),
  serialNumber: varchar('serial_number', { length: 100 }),
  totalAirframeHours: decimal('total_airframe_hours', { precision: 10, scale: 1 }),
  askingPrice: decimal('asking_price', { precision: 15, scale: 2 }),
  priceOnRequest: boolean('price_on_request').default(false),
  locationCity: varchar('location_city', { length: 100 }),
  locationCountry: varchar('location_country', { length: 100 }),
  additionalNotes: text('additional_notes'),

  // Broker disclosure
  brokerCompensationDisclosed: boolean('broker_compensation_disclosed').default(false),
  brokerCompensationTerms: text('broker_compensation_terms'),

  status: varchar('status', { length: 50 }).default('received'), // received | under_review | forwarded | declined

  createdAt: timestamp('created_at').defaultNow(),
});

export const missionDestinations = mysqlTable('mission_destinations', {
  id: int('id').primaryKey().autoincrement(),
  missionProfileId: int('mission_profile_id').references(() => missionProfiles.id).notNull(),

  airportIata: varchar('airport_iata', { length: 10 }).notNull(),
  airportName: varchar('airport_name', { length: 200 }).notNull(),
  airportLat: decimal('airport_lat', { precision: 9, scale: 6 }).notNull(),
  airportLon: decimal('airport_lon', { precision: 9, scale: 6 }).notNull(),
  airportCity: varchar('airport_city', { length: 100 }),
  airportCountry: varchar('airport_country', { length: 100 }),

  distanceNm: int('distance_nm').notNull(),
  annualRoundTrips: int('annual_round_trips').notNull().default(4),
  typicalPassengers: int('typical_passengers').notNull().default(2),
  maxPassengers: int('max_passengers').notNull().default(4),
  luggageLevel: varchar('luggage_level', { length: 50 }).default('moderate'),
  travelWithPets: boolean('travel_with_pets').default(false),
  requiresSleeping: boolean('requires_sleeping').default(false),
  nonstopEssential: boolean('nonstop_essential').default(false),
  tripPurpose: varchar('trip_purpose', { length: 50 }).default('both'),

  createdAt: timestamp('created_at').defaultNow(),
});

// ─── Escrow & Settlement ──────────────────────────────────────────────────────

export const escrowTransactions = mysqlTable('escrow_transactions', {
  id: int('id').primaryKey().autoincrement(),
  txnRef: varchar('txn_ref', { length: 32 }).notNull().unique(),
  status: mysqlEnum('status', [
    'pending_deposit','deposit_received','agreement_pending','agreement_executed',
    'inspection_pending','inspection_complete','title_pending','title_clear',
    'closing_conditions_pending','closing_conditions_met','disbursement_pending',
    'disbursement_authorized','closed','cancelled','disputed',
  ]).notNull().default('pending_deposit'),
  aircraftDescription: varchar('aircraft_description', { length: 255 }),
  aircraftYear: int('aircraft_year'),
  aircraftMsn: varchar('aircraft_msn', { length: 64 }),
  purchasePriceDisplay: varchar('purchase_price_display', { length: 64 }),
  initialDepositDisplay: varchar('initial_deposit_display', { length: 64 }),
  remainingBalanceDisplay: varchar('remaining_balance_display', { length: 64 }),
  commissionDisplay: varchar('commission_display', { length: 64 }),
  escrowFeeDisplay: varchar('escrow_fee_display', { length: 64 }),
  closingDate: date('closing_date'),
  buyerVerificationStatus: mysqlEnum('buyer_verification_status', ['not_submitted','pending','verified','rejected']).default('not_submitted'),
  sellerVerificationStatus: mysqlEnum('seller_verification_status', ['not_submitted','pending','verified','rejected']).default('not_submitted'),
  purchaseAgreementStatus: mysqlEnum('purchase_agreement_status', ['not_submitted','under_review','executed','superseded']).default('not_submitted'),
  titleLienStatus: mysqlEnum('title_lien_status', ['not_initiated','in_progress','clear','encumbered']).default('not_initiated'),
  inspectionStatus: mysqlEnum('inspection_status', ['not_scheduled','scheduled','in_progress','complete','discrepancies_noted']).default('not_scheduled'),
  closingConditionsMet: tinyint('closing_conditions_met').default(0),
  closingConditionsNotes: text('closing_conditions_notes'),
  settlementInstructionsStatus: mysqlEnum('settlement_instructions_status', ['not_issued','draft','finalized']).default('not_issued'),
  demoMode: tinyint('demo_mode').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const escrowEvents = mysqlTable('escrow_events', {
  id: int('id').primaryKey().autoincrement(),
  txnId: int('txn_id').notNull(),
  eventType: varchar('event_type', { length: 64 }).notNull(),
  actorRole: mysqlEnum('actor_role', ['buyer','seller','escrow_officer','legal_rep','administrator','system']).notNull(),
  description: text('description').notNull(),
  isDemo: tinyint('is_demo').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow(),
});

export const escrowConsultationRequests = mysqlTable('escrow_consultation_requests', {
  id: int('id').primaryKey().autoincrement(),
  firstName: varchar('first_name', { length: 128 }).notNull(),
  lastName: varchar('last_name', { length: 128 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 64 }),
  company: varchar('company', { length: 255 }),
  role: mysqlEnum('role', ['buyer','seller','broker','legal_rep','other']).notNull(),
  aircraftDescription: varchar('aircraft_description', { length: 255 }),
  estimatedTransactionValue: varchar('estimated_transaction_value', { length: 128 }),
  anticipatedClosingDate: varchar('anticipated_closing_date', { length: 64 }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// ─── BetterAuth tables ────────────────────────────────────────────────────────
// These stubs satisfy the import in src/lib/auth/auth.ts.
// The actual table definitions are managed by BetterAuth's drizzle adapter
// and must be present in the production database before sign-in is enabled.

export const user = mysqlTable('user', {
  id: varchar('id', { length: 36 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: varchar('image', { length: 512 }),
  // Required by BetterAuth additionalFields in src/lib/auth/auth.ts.
  // Migration 0001_add_user_is_admin.sql must be applied before enabling auth.
  isAdmin: boolean('is_admin').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const session = mysqlTable('session', {
  id: varchar('id', { length: 36 }).primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: varchar('token', { length: 512 }).notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: varchar('ip_address', { length: 64 }),
  userAgent: varchar('user_agent', { length: 512 }),
  userId: varchar('user_id', { length: 36 }).notNull(),
});

export const account = mysqlTable('account', {
  id: varchar('id', { length: 36 }).primaryKey(),
  accountId: varchar('account_id', { length: 255 }).notNull(),
  providerId: varchar('provider_id', { length: 64 }).notNull(),
  userId: varchar('user_id', { length: 36 }).notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: varchar('scope', { length: 512 }),
  password: varchar('password', { length: 512 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const verification = mysqlTable('verification', {
  id: varchar('id', { length: 36 }).primaryKey(),
  identifier: varchar('identifier', { length: 255 }).notNull(),
  value: varchar('value', { length: 512 }).notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const memberPreferences = mysqlTable('member_preferences', {
  userId: varchar('user_id', { length: 36 }).primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  homeAirportIata: varchar('home_airport_iata', { length: 3 }),
  distanceUnits: mysqlEnum('distance_units', ['imperial', 'metric']).notNull().default('imperial'),
  serviceUpdatesEnabled: boolean('service_updates_enabled').notNull().default(false),
  monthlyDigestEnabled: boolean('monthly_digest_enabled').notNull().default(false),
  lifecycleRemindersEnabled: boolean('lifecycle_reminders_enabled').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
});

export const memberConsentEvents = mysqlTable('member_consent_events', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  userId: varchar('user_id', { length: 36 }).notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  consentType: mysqlEnum('consent_type', [
    'service_updates', 'monthly_digest', 'lifecycle_reminders',
  ]).notNull(),
  enabled: boolean('enabled').notNull(),
  policyVersion: varchar('policy_version', { length: 32 }).notNull(),
  source: varchar('source', { length: 32 }).notNull().default('member-settings'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('member_consent_user_created_idx').on(table.userId, table.createdAt),
]);

export const verificationGrants = mysqlTable('verification_grants', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  // Opaque public identifier; never a serial number, registration or person.
  subjectPublicId: varchar('subject_public_id', { length: 40 }).notNull(),
  subjectType: mysqlEnum('subject_type', ['listing', 'seller', 'broker', 'buyer', 'partner']).notNull(),
  dimension: mysqlEnum('dimension', [
    'identity', 'authority', 'aircraft_identity', 'records_reviewed', 'funds_verified',
  ]).notNull(),
  scope: varchar('scope', { length: 120 }).notNull(),
  criteriaVersion: varchar('criteria_version', { length: 32 }).notNull(),
  reviewerId: varchar('reviewer_id', { length: 64 }).notNull(),
  evidenceReference: varchar('evidence_reference', { length: 500 }).notNull(),
  issuedAt: timestamp('issued_at').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  revokedAt: timestamp('revoked_at'),
  revocationReason: varchar('revocation_reason', { length: 500 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('verification_subject_idx').on(table.subjectPublicId, table.dimension),
]);

// ─── Aircraft Media Assets ─────────────────────────────────────────────────────
// Persistent approval workflow for all aircraft photography and floor plans.
// Replaces React-state approvals in media-management.tsx.
// Staged assets live in /private/media-staging/ until approved.
// Approved assets are served from /shared-storage/public/assets/media-approved/.

export const mediaAssets = mysqlTable('media_assets', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  airframeId: bigint('airframe_id', { mode: 'number' })
    .references(() => aviationAirframes.id),

  // Aircraft identity
  aircraftId: varchar('aircraft_id', { length: 100 }).notNull(),
  aircraftModel: varchar('aircraft_model', { length: 200 }).notNull(),

  // Zone / slot
  zone: varchar('zone', { length: 100 }).notNull(),
  slot: varchar('slot', { length: 200 }).notNull(),
  mediaCategory: mysqlEnum('media_category', ['exterior', 'cabin', 'flight-deck', 'galley', 'lavatory', 'baggage', 'floor-plan', 'other']).notNull(),

  // Source
  originalSourceUrl: varchar('original_source_url', { length: 1000 }),
  copyrightHolder: varchar('copyright_holder', { length: 500 }),
  usageRights: text('usage_rights'),
  publicationRightsStatus: mysqlEnum('publication_rights_status', [
    'unknown', 'review-required', 'approved', 'restricted', 'expired', 'revoked',
  ]).notNull().default('unknown'),
  publicationScope: varchar('publication_scope', { length: 120 }),
  rightsValidUntil: timestamp('rights_valid_until'),
  attributionRequired: boolean('attribution_required').notNull().default(false),
  rightsEvidenceReference: varchar('rights_evidence_reference', { length: 500 }),
  rightsVerificationId: bigint('rights_verification_id', { mode: 'number' }),

  // Model verification
  confirmedModel: varchar('confirmed_model', { length: 200 }),
  modelVerified: boolean('model_verified').default(false),
  verificationNote: text('verification_note'),

  // Storage
  stagingPath: varchar('staging_path', { length: 1000 }),
  approvedPath: varchar('approved_path', { length: 1000 }),
  mimeType: varchar('mime_type', { length: 100 }),
  fileSizeBytes: int('file_size_bytes'),

  // Approval workflow
  approvalStatus: mysqlEnum('approval_status', ['draft', 'pending-review', 'approved', 'rejected', 'withdrawn']).notNull().default('draft'),
  approvedBy: varchar('approved_by', { length: 255 }),
  approvedAt: timestamp('approved_at'),
  rejectedBy: varchar('rejected_by', { length: 255 }),
  rejectedAt: timestamp('rejected_at'),
  rejectionReason: text('rejection_reason'),

  // Audit
  submittedBy: varchar('submitted_by', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => [
  foreignKey({
    name: 'media_rights_verify_fk',
    columns: [table.rightsVerificationId],
    foreignColumns: [aviationVerificationRecords.id],
  }),
]);

// ─── Media Asset Approval History ─────────────────────────────────────────────

export const mediaApprovalHistory = mysqlTable('media_approval_history', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  assetId: bigint('asset_id', { mode: 'number' }).notNull(),
  action: mysqlEnum('action', ['submitted', 'approved', 'rejected', 'withdrawn', 'reinstated']).notNull(),
  performedBy: varchar('performed_by', { length: 255 }).notNull(),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const aviationFloorPlans = mysqlTable('av_floor_plans', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  cabinConfigurationId: bigint('cabin_configuration_id', { mode: 'number' }),
  mediaAssetId: bigint('media_asset_id', { mode: 'number' }).notNull()
    .references(() => mediaAssets.id),
  title: varchar('title', { length: 160 }).notNull(),
  isManufacturerPublished: boolean('is_manufacturer_published').notNull().default(false),
  sourceRevisionId: bigint('source_revision_id', { mode: 'number' })
    .references(() => aviationSpecificationRevisions.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_floor_plan_media_uq').on(table.variantId, table.mediaAssetId),
  index('av_floor_plan_cabin_idx').on(table.cabinConfigurationId),
  foreignKey({
    name: 'av_floor_plan_cabin_fk',
    columns: [table.cabinConfigurationId],
    foreignColumns: [aviationCabinConfigurations.id],
  }),
]);

export const aviationAircraftAvailability = mysqlTable('av_listing_availability', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  airframeId: bigint('airframe_id', { mode: 'number' }).notNull()
    .references(() => aviationAirframes.id),
  exchangeListingId: int('exchange_listing_id').notNull(),
  availabilityType: mysqlEnum('availability_type', ['sale', 'charter', 'lease']).notNull(),
  status: mysqlEnum('status', ['available', 'under_offer', 'unavailable', 'withdrawn'])
    .notNull().default('available'),
  availableFrom: date('available_from').notNull(),
  availableTo: date('available_to'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
}, (table) => [
  uniqueIndex('av_avail_listing_type_from_uq').on(
    table.exchangeListingId, table.availabilityType, table.availableFrom,
  ),
  foreignKey({
    name: 'av_availability_listing_airframe_fk',
    columns: [table.exchangeListingId, table.airframeId],
    foreignColumns: [exchangeListings.id, exchangeListings.airframeId],
  }),
  index('av_avail_airframe_status_idx').on(table.airframeId, table.status),
  index('av_avail_type_dates_idx').on(table.availabilityType, table.availableFrom, table.availableTo),
  check(
    'av_availability_date_range_ck',
    sql.raw('available_to IS NULL OR available_from <= available_to'),
  ),
]);

export const aviationBuyerPartyLinks = mysqlTable('av_buyer_parties', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  buyerId: int('buyer_id').notNull().references(() => exchangeBuyers.id),
  partyId: bigint('party_id', { mode: 'number' }).notNull()
    .references(() => aviationParties.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_buyer_party_uq').on(table.buyerId, table.partyId),
  index('av_buyer_party_party_idx').on(table.partyId),
]);

export const aviationSellerPartyLinks = mysqlTable('av_seller_parties', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  sellerId: int('seller_id').notNull().references(() => exchangeSellers.id),
  partyId: bigint('party_id', { mode: 'number' }).notNull()
    .references(() => aviationParties.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_seller_party_uq').on(table.sellerId, table.partyId),
  index('av_seller_party_party_idx').on(table.partyId),
]);

export const aviationBuyerBrokerAuthorizations = mysqlTable('av_buyer_brokers', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  buyerId: int('buyer_id').notNull().references(() => exchangeBuyers.id),
  brokerId: bigint('broker_id', { mode: 'number' }).notNull()
    .references(() => aviationBrokers.id),
  authorizationReference: varchar('authorization_reference', { length: 500 }),
  validFrom: date('valid_from').notNull(),
  validTo: date('valid_to'),
}, (table) => [
  uniqueIndex('av_buyer_broker_period_uq').on(table.buyerId, table.brokerId, table.validFrom),
  index('av_buyer_broker_broker_idx').on(table.brokerId, table.validTo),
]);

export const aviationSellerBrokerAuthorizations = mysqlTable('av_seller_brokers', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  sellerId: int('seller_id').notNull().references(() => exchangeSellers.id),
  brokerId: bigint('broker_id', { mode: 'number' }).notNull()
    .references(() => aviationBrokers.id),
  authorizationReference: varchar('authorization_reference', { length: 500 }),
  validFrom: date('valid_from').notNull(),
  validTo: date('valid_to'),
}, (table) => [
  uniqueIndex('av_seller_broker_period_uq').on(table.sellerId, table.brokerId, table.validFrom),
  index('av_seller_broker_broker_idx').on(table.brokerId, table.validTo),
]);

export const aviationMandateModelPreferences = mysqlTable('av_mandate_models', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  mandateId: int('mandate_id').notNull().references(() => exchangeMandates.id),
  variantId: bigint('variant_id', { mode: 'number' }).notNull()
    .references(() => aviationAircraftVariants.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_mandate_variant_uq').on(table.mandateId, table.variantId),
  index('av_mandate_variant_variant_idx').on(table.variantId),
]);

export const aviationProtectedIntroductions = mysqlTable('av_protected_introductions', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  transactionId: int('transaction_id').notNull().references(() => exchangeTransactions.id),
  initiatedAt: timestamp('initiated_at').notNull().defaultNow(),
  acceptedAt: timestamp('accepted_at'),
  expiresAt: timestamp('expires_at'),
  status: mysqlEnum('status', [
    'pending', 'accepted', 'declined', 'expired', 'completed', 'revoked',
  ]).notNull().default('pending'),
  termsReference: varchar('terms_reference', { length: 500 }),
}, (table) => [
  uniqueIndex('av_intro_transaction_uq').on(table.transactionId),
  index('av_intro_status_expiry_idx').on(table.status, table.expiresAt),
]);

export const aviationTransactionRooms = mysqlTable('av_transaction_rooms', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  transactionId: int('transaction_id').notNull().references(() => exchangeTransactions.id),
  status: mysqlEnum('status', ['open', 'restricted', 'closed']).notNull().default('open'),
  openedAt: timestamp('opened_at').notNull().defaultNow(),
  closedAt: timestamp('closed_at'),
}, (table) => [
  uniqueIndex('av_room_transaction_uq').on(table.transactionId),
  index('av_room_status_idx').on(table.status),
]);

export const aviationTransactionRoomMembers = mysqlTable('av_transaction_room_members', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  roomId: bigint('room_id', { mode: 'number' }).notNull()
    .references(() => aviationTransactionRooms.id),
  participantType: mysqlEnum('participant_type', ['buyer', 'seller', 'broker', 'administrator'])
    .notNull(),
  partyId: bigint('party_id', { mode: 'number' }).notNull()
    .references(() => aviationParties.id),
  grantedAt: timestamp('granted_at').notNull().defaultNow(),
  revokedAt: timestamp('revoked_at'),
}, (table) => [
  uniqueIndex('av_room_member_uq').on(table.roomId, table.participantType, table.partyId),
  index('av_room_member_party_idx').on(table.partyId, table.revokedAt),
]);

export const aviationAuditLogs = mysqlTable('av_audit_logs', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  actorUserId: varchar('actor_user_id', { length: 36 }).references(() => user.id),
  actorType: mysqlEnum('actor_type', ['user', 'system', 'service']).notNull(),
  action: varchar('action', { length: 100 }).notNull(),
  entityType: varchar('entity_type', { length: 100 }).notNull(),
  entityId: varchar('entity_id', { length: 100 }).notNull(),
  correlationId: varchar('correlation_id', { length: 100 }),
  summary: varchar('summary', { length: 500 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('av_audit_entity_idx').on(table.entityType, table.entityId, table.createdAt),
  index('av_audit_actor_idx').on(table.actorUserId, table.createdAt),
  uniqueIndex('av_audit_correlation_uq').on(table.correlationId),
  check(
    'av_audit_user_actor_ck',
    sql.raw("actor_type <> 'user' OR actor_user_id IS NOT NULL"),
  ),
]);

export const aviationMarketPriceTransactions = mysqlTable('av_market_price_transactions', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  marketPriceId: bigint('market_price_id', { mode: 'number' }).notNull(),
  transactionId: int('transaction_id').notNull()
    .references(() => exchangeTransactions.id),
  linkedAt: timestamp('linked_at').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('av_market_price_one_txn_uq').on(table.marketPriceId),
  uniqueIndex('av_market_price_txn_uq').on(table.transactionId),
  foreignKey({
    name: 'av_mpt_price_fk',
    columns: [table.marketPriceId],
    foreignColumns: [aviationMarketPrices.id],
  }),
]);

// ─── Transaction rooms (server-side persistence, Directive 052) ───────────────
// Documents are stored only as AES-256-GCM ciphertext. Provider access requires a participant row assigned by
// an administrator AND owner consent recorded on the handoff. Events are append-only.

const mediumBlob = customType<{ data: Buffer }>({ dataType: () => 'mediumblob' });

export const txRooms = mysqlTable('tx_rooms', {
  id: varchar('id', { length: 36 }).primaryKey(),
  ownerUserId: varchar('owner_user_id', { length: 36 }).notNull().references(() => user.id, { onDelete: 'cascade' }),
  aircraftLabel: varchar('aircraft_label', { length: 120 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [index('tx_rooms_owner_idx').on(table.ownerUserId)]);

export const txParticipants = mysqlTable('tx_participants', {
  roomId: varchar('room_id', { length: 36 }).notNull().references(() => txRooms.id, { onDelete: 'cascade' }),
  userId: varchar('user_id', { length: 36 }).notNull().references(() => user.id, { onDelete: 'cascade' }),
  role: mysqlEnum('role', ['insurance-intake', 'counsel', 'escrow-provider', 'title-provider']).notNull(),
  assignedBy: varchar('assigned_by', { length: 36 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.roomId, table.userId] })]);

export const txDocuments = mysqlTable('tx_documents', {
  roomId: varchar('room_id', { length: 36 }).notNull().references(() => txRooms.id, { onDelete: 'cascade' }),
  id: varchar('id', { length: 16 }).notNull(),
  kind: varchar('kind', { length: 32 }).notNull(),
  status: mysqlEnum('status', ['requested', 'provided', 'accepted', 'rejected']).notNull().default('requested'),
  fileName: varchar('file_name', { length: 80 }),
  mimeType: varchar('mime_type', { length: 32 }),
  sizeBytes: int('size_bytes'),
  sharedWith: json('shared_with').$type<string[]>().notNull(),
  ciphertext: mediumBlob('ciphertext'),
  iv: varchar('iv', { length: 24 }),
  authTag: varchar('auth_tag', { length: 32 }),
  keyVersion: int('key_version'),
  sha256: varchar('sha256', { length: 64 }),
  uploadedAt: timestamp('uploaded_at'),
}, (table) => [primaryKey({ columns: [table.roomId, table.id] })]);

export const txHandoffs = mysqlTable('tx_handoffs', {
  roomId: varchar('room_id', { length: 36 }).notNull().references(() => txRooms.id, { onDelete: 'cascade' }),
  target: mysqlEnum('target', ['insurance-intake', 'counsel', 'escrow-provider', 'title-provider']).notNull(),
  status: mysqlEnum('status', ['not-started', 'requested', 'acknowledged', 'in-progress', 'completed', 'declined']).notNull().default('not-started'),
  consented: boolean('consented').notNull().default(false),
}, (table) => [primaryKey({ columns: [table.roomId, table.target] })]);

export const txEvents = mysqlTable('tx_events', {
  id: bigint('id', { mode: 'number' }).primaryKey().autoincrement(),
  roomId: varchar('room_id', { length: 36 }).notNull().references(() => txRooms.id, { onDelete: 'cascade' }),
  at: varchar('at', { length: 32 }).notNull(),
  actor: varchar('actor', { length: 80 }).notNull(),
  action: varchar('action', { length: 160 }).notNull(),
}, (table) => [index('tx_events_room_idx').on(table.roomId, table.id)]);
