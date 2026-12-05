CREATE TABLE `account` (
	`id` varchar(36) NOT NULL,
	`account_id` varchar(255) NOT NULL,
	`provider_id` varchar(64) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` timestamp,
	`refresh_token_expires_at` timestamp,
	`scope` varchar(512),
	`password` varchar(512),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `account_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `aircraft` (
	`id` int AUTO_INCREMENT NOT NULL,
	`manufacturer` varchar(100) NOT NULL,
	`model` varchar(100) NOT NULL,
	`year` int NOT NULL,
	`serial_number` varchar(100),
	`registration_number` varchar(50),
	`asking_price` decimal(15,2),
	`price_on_request` boolean DEFAULT false,
	`estimated_annual_fixed_cost` decimal(12,2),
	`estimated_dry_hourly_cost` decimal(10,2),
	`estimated_wet_hourly_cost` decimal(10,2),
	`estimated_annual_charter_revenue` decimal(12,2),
	`estimated_net_annual_cost` decimal(12,2),
	`total_airframe_hours` decimal(10,1),
	`total_landings` int,
	`total_cycles` int,
	`engine_make` varchar(100),
	`engine_model` varchar(100),
	`engine1_hours` decimal(10,1),
	`engine2_hours` decimal(10,1),
	`engine3_hours` decimal(10,1),
	`engine4_hours` decimal(10,1),
	`engine_maintenance_program` varchar(200),
	`apu_make` varchar(100),
	`apu_model` varchar(100),
	`apu_hours` decimal(10,1),
	`apu_maintenance_program` varchar(200),
	`passenger_capacity` int,
	`sleeping_capacity` int,
	`cabin_height_in` decimal(5,2),
	`cabin_width_in` decimal(5,2),
	`cabin_length_in` decimal(6,2),
	`cabin_class` varchar(100),
	`max_range_nm` int,
	`max_cruise_speed_ktas` int,
	`max_altitude_ft` int,
	`location_city` varchar(100),
	`location_country` varchar(100),
	`location_region` varchar(100),
	`availability_status` varchar(50) DEFAULT 'available',
	`available_from` timestamp,
	`off_market` boolean DEFAULT false,
	`maintenance_notes` text,
	`damage_history` boolean DEFAULT false,
	`damage_history_notes` text,
	`previous_owners` int,
	`operating_history` text,
	`photos` json DEFAULT ('[]'),
	`interior_photos` json DEFAULT ('[]'),
	`floor_plan_url` varchar(500),
	`manufacturer_photo_url` varchar(500),
	`altivelor_verified` boolean DEFAULT false,
	`verified_at` timestamp,
	`verified_by` varchar(100),
	`status` varchar(50) DEFAULT 'draft',
	`listing_type` varchar(50) DEFAULT 'sale',
	`featured_listing` boolean DEFAULT false,
	`seller_name` varchar(200),
	`seller_contact` varchar(200),
	`seller_notes` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `aircraft_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `charter_cal_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`charter_profile_id` int NOT NULL,
	`event_type` varchar(50) NOT NULL,
	`title` varchar(200),
	`start_date` varchar(20) NOT NULL,
	`end_date` varchar(20) NOT NULL,
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `charter_cal_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `charter_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`session_id` varchar(100) NOT NULL,
	`aircraft_manufacturer` varchar(100) NOT NULL,
	`aircraft_model` varchar(100) NOT NULL,
	`aircraft_year` int,
	`registration_number` varchar(50),
	`home_airport_iata` varchar(10) NOT NULL,
	`home_airport_name` varchar(200) NOT NULL,
	`annual_personal_hours` decimal(6,1) NOT NULL,
	`available_charter_days_per_month` int NOT NULL,
	`max_annual_charter_hours` int,
	`minimum_booking_notice_hours` int DEFAULT 48,
	`preferred_destinations` text,
	`restricted_dates` text,
	`operating_restrictions` text,
	`first_name` varchar(100),
	`last_name` varchar(100),
	`email` varchar(255),
	`phone` varchar(50),
	`company` varchar(200),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `charter_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `charter_proposals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`charter_profile_id` int,
	`first_name` varchar(100) NOT NULL,
	`last_name` varchar(100) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(50),
	`aircraft_manufacturer` varchar(100) NOT NULL,
	`aircraft_model` varchar(100) NOT NULL,
	`aircraft_year` int,
	`home_airport_iata` varchar(10),
	`home_airport_name` varchar(200),
	`annual_personal_hours` decimal(6,1),
	`target_charter_hours_per_year` int,
	`additional_notes` text,
	`status` varchar(50) DEFAULT 'pending',
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `charter_proposals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `comparisons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`session_id` varchar(100) NOT NULL,
	`aircraft_ids` json DEFAULT ('[]'),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `comparisons_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `escrow_consultation_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`first_name` varchar(128) NOT NULL,
	`last_name` varchar(128) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(64),
	`company` varchar(255),
	`role` enum('buyer','seller','broker','legal_rep','other') NOT NULL,
	`aircraft_description` varchar(255),
	`estimated_transaction_value` varchar(128),
	`anticipated_closing_date` varchar(64),
	`notes` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `escrow_consultation_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `escrow_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`txn_id` int NOT NULL,
	`event_type` varchar(64) NOT NULL,
	`actor_role` enum('buyer','seller','escrow_officer','legal_rep','administrator','system') NOT NULL,
	`description` text NOT NULL,
	`is_demo` tinyint NOT NULL DEFAULT 1,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `escrow_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `escrow_transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`txn_ref` varchar(32) NOT NULL,
	`status` enum('pending_deposit','deposit_received','agreement_pending','agreement_executed','inspection_pending','inspection_complete','title_pending','title_clear','closing_conditions_pending','closing_conditions_met','disbursement_pending','disbursement_authorized','closed','cancelled','disputed') NOT NULL DEFAULT 'pending_deposit',
	`aircraft_description` varchar(255),
	`aircraft_year` int,
	`aircraft_msn` varchar(64),
	`purchase_price_display` varchar(64),
	`initial_deposit_display` varchar(64),
	`remaining_balance_display` varchar(64),
	`commission_display` varchar(64),
	`escrow_fee_display` varchar(64),
	`closing_date` date,
	`buyer_verification_status` enum('not_submitted','pending','verified','rejected') DEFAULT 'not_submitted',
	`seller_verification_status` enum('not_submitted','pending','verified','rejected') DEFAULT 'not_submitted',
	`purchase_agreement_status` enum('not_submitted','under_review','executed','superseded') DEFAULT 'not_submitted',
	`title_lien_status` enum('not_initiated','in_progress','clear','encumbered') DEFAULT 'not_initiated',
	`inspection_status` enum('not_scheduled','scheduled','in_progress','complete','discrepancies_noted') DEFAULT 'not_scheduled',
	`closing_conditions_met` tinyint DEFAULT 0,
	`closing_conditions_notes` text,
	`settlement_instructions_status` enum('not_issued','draft','finalized') DEFAULT 'not_issued',
	`demo_mode` tinyint NOT NULL DEFAULT 1,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `escrow_transactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `escrow_transactions_txn_ref_unique` UNIQUE(`txn_ref`)
);
--> statement-breakpoint
CREATE TABLE `exchange_buyers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`session_token` varchar(100) NOT NULL,
	`first_name` varchar(100) NOT NULL,
	`last_name` varchar(100) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(50),
	`company` varchar(200),
	`country` varchar(100),
	`passport_country` varchar(100),
	`aircraft_category` varchar(100),
	`preferred_manufacturers` text,
	`preferred_models` text,
	`min_year` int,
	`max_year` int,
	`max_airframe_hours` int,
	`min_range_nm` int,
	`min_passengers` int,
	`acquisition_budget_min` decimal(15,2),
	`acquisition_budget_max` decimal(15,2),
	`financing_required` boolean DEFAULT false,
	`financing_notes` text,
	`proof_of_funds_status` varchar(50) DEFAULT 'not_submitted',
	`purchase_timeline` varchar(100),
	`preferred_delivery_location` varchar(200),
	`primary_mission_description` text,
	`annual_flight_hours` int,
	`primary_base_airport` varchar(10),
	`represented_by_broker` boolean DEFAULT false,
	`broker_name` varchar(200),
	`broker_firm` varchar(200),
	`broker_email` varchar(255),
	`broker_compensation_disclosed` boolean DEFAULT false,
	`broker_compensation_terms` text,
	`identity_verification_status` varchar(50) DEFAULT 'pending',
	`financial_verification_status` varchar(50) DEFAULT 'pending',
	`altivelor_approved` boolean DEFAULT false,
	`approved_at` timestamp,
	`additional_notes` text,
	`status` varchar(50) DEFAULT 'pending',
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exchange_buyers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_docs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`transaction_id` int,
	`listing_id` int,
	`document_type` varchar(100) NOT NULL,
	`document_name` varchar(300) NOT NULL,
	`document_description` text,
	`uploaded_by_role` varchar(50) NOT NULL,
	`uploaded_by_name` varchar(200),
	`access_level` varchar(50) DEFAULT 'transaction_parties',
	`file_url` varchar(500),
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `exchange_docs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_listings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`seller_id` int NOT NULL,
	`manufacturer` varchar(100) NOT NULL,
	`model` varchar(100) NOT NULL,
	`year` int NOT NULL,
	`serial_number` varchar(100) NOT NULL,
	`registration_number` varchar(50),
	`registration_country` varchar(100),
	`asking_price` decimal(15,2),
	`price_on_request` boolean DEFAULT false,
	`currency` varchar(10) DEFAULT 'USD',
	`total_airframe_hours` decimal(10,1),
	`total_landings` int,
	`engine_program` varchar(200),
	`apu_program` varchar(200),
	`location_city` varchar(100),
	`location_country` varchar(100),
	`preferred_delivery_location` varchar(200),
	`damage_history` boolean DEFAULT false,
	`damage_history_notes` text,
	`previous_owners` int,
	`maintenance_records_description` text,
	`logbooks_available` boolean DEFAULT false,
	`title_clear_description` text,
	`seller_notes` text,
	`aircraft_verification_status` varchar(50) DEFAULT 'pending',
	`altivelor_verified` boolean DEFAULT false,
	`verified_at` timestamp,
	`status` varchar(50) DEFAULT 'draft',
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exchange_listings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_mandate_resp` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mandate_id` int NOT NULL,
	`respondent_role` varchar(50) NOT NULL,
	`first_name` varchar(100) NOT NULL,
	`last_name` varchar(100) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(50),
	`company` varchar(200),
	`manufacturer` varchar(100) NOT NULL,
	`model` varchar(100) NOT NULL,
	`year` int NOT NULL,
	`serial_number` varchar(100),
	`total_airframe_hours` decimal(10,1),
	`asking_price` decimal(15,2),
	`price_on_request` boolean DEFAULT false,
	`location_city` varchar(100),
	`location_country` varchar(100),
	`additional_notes` text,
	`broker_compensation_disclosed` boolean DEFAULT false,
	`broker_compensation_terms` text,
	`status` varchar(50) DEFAULT 'received',
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `exchange_mandate_resp_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_mandates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`buyer_id` int,
	`mandate_ref` varchar(20) NOT NULL,
	`aircraft_category` varchar(100) NOT NULL,
	`preferred_manufacturers` text,
	`preferred_models` text,
	`min_year` int,
	`max_year` int,
	`max_airframe_hours` int,
	`min_range_nm` int,
	`min_passengers` int,
	`budget_range` varchar(100),
	`purchase_timeline` varchar(100),
	`preferred_delivery_location` varchar(200),
	`additional_requirements` text,
	`buyer_identity_protected` boolean DEFAULT true,
	`status` varchar(50) DEFAULT 'active',
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exchange_mandates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`transaction_id` int NOT NULL,
	`sender_role` varchar(50) NOT NULL,
	`sender_name` varchar(200) NOT NULL,
	`sender_email` varchar(255),
	`message_text` text NOT NULL,
	`is_system_message` boolean DEFAULT false,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `exchange_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_offers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`transaction_id` int NOT NULL,
	`offer_amount` decimal(15,2) NOT NULL,
	`currency` varchar(10) DEFAULT 'USD',
	`offer_type` varchar(50) DEFAULT 'purchase',
	`contingencies` text,
	`closing_timeline_days` int,
	`deposit_amount` decimal(15,2),
	`inspection_contingency` boolean DEFAULT true,
	`financing_contingency` boolean DEFAULT false,
	`additional_terms` text,
	`status` varchar(50) DEFAULT 'submitted',
	`submitted_by_role` varchar(50) NOT NULL,
	`responded_at` timestamp,
	`response_notes` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exchange_offers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_sellers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`session_token` varchar(100) NOT NULL,
	`first_name` varchar(100) NOT NULL,
	`last_name` varchar(100) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(50),
	`company` varchar(200),
	`country` varchar(100),
	`seller_role` varchar(100),
	`authority_document_description` text,
	`authority_verification_status` varchar(50) DEFAULT 'pending',
	`represented_by_broker` boolean DEFAULT false,
	`broker_name` varchar(200),
	`broker_firm` varchar(200),
	`broker_email` varchar(255),
	`broker_compensation_disclosed` boolean DEFAULT false,
	`broker_compensation_terms` text,
	`identity_verification_status` varchar(50) DEFAULT 'pending',
	`altivelor_approved` boolean DEFAULT false,
	`approved_at` timestamp,
	`status` varchar(50) DEFAULT 'pending',
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exchange_sellers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_txns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`listing_id` int NOT NULL,
	`buyer_id` int NOT NULL,
	`seller_id` int NOT NULL,
	`commission_rate_pct` decimal(5,2),
	`commission_agreement_status` varchar(50) DEFAULT 'pending',
	`protected_intro_status` varchar(50) DEFAULT 'pending',
	`seller_approval_status` varchar(50) DEFAULT 'pending',
	`seller_approved_at` timestamp,
	`stage` varchar(100) DEFAULT 'introduction_pending',
	`inspection_requested_at` timestamp,
	`inspection_scheduled_at` timestamp,
	`inspection_location` varchar(200),
	`inspection_notes` text,
	`title_verification_status` varchar(50) DEFAULT 'not_initiated',
	`escrow_status` varchar(50) DEFAULT 'not_initiated',
	`escrow_provider` varchar(200),
	`notes` text,
	`closed_at` timestamp,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exchange_txns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inquiries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`aircraft_id` int,
	`inquiry_type` varchar(50) NOT NULL,
	`first_name` varchar(100) NOT NULL,
	`last_name` varchar(100) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(50),
	`company` varchar(200),
	`message` text,
	`preferred_contact_method` varchar(50),
	`status` varchar(50) DEFAULT 'new',
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `inquiries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `media_approval_history` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`asset_id` bigint NOT NULL,
	`action` enum('submitted','approved','rejected','withdrawn','reinstated') NOT NULL,
	`performed_by` varchar(255) NOT NULL,
	`note` text,
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `media_approval_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `media_assets` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`aircraft_id` varchar(100) NOT NULL,
	`aircraft_model` varchar(200) NOT NULL,
	`zone` varchar(100) NOT NULL,
	`slot` varchar(200) NOT NULL,
	`media_category` enum('exterior','cabin','flight-deck','galley','lavatory','baggage','floor-plan','other') NOT NULL,
	`original_source_url` varchar(1000),
	`copyright_holder` varchar(500),
	`usage_rights` text,
	`confirmed_model` varchar(200),
	`model_verified` boolean DEFAULT false,
	`verification_note` text,
	`staging_path` varchar(1000),
	`approved_path` varchar(1000),
	`mime_type` varchar(100),
	`file_size_bytes` int,
	`approval_status` enum('draft','pending-review','approved','rejected','withdrawn') NOT NULL DEFAULT 'draft',
	`approved_by` varchar(255),
	`approved_at` timestamp,
	`rejected_by` varchar(255),
	`rejected_at` timestamp,
	`rejection_reason` text,
	`submitted_by` varchar(255),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `media_assets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mission_destinations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mission_profile_id` int NOT NULL,
	`airport_iata` varchar(10) NOT NULL,
	`airport_name` varchar(200) NOT NULL,
	`airport_lat` decimal(9,6) NOT NULL,
	`airport_lon` decimal(9,6) NOT NULL,
	`airport_city` varchar(100),
	`airport_country` varchar(100),
	`distance_nm` int NOT NULL,
	`annual_round_trips` int NOT NULL DEFAULT 4,
	`typical_passengers` int NOT NULL DEFAULT 2,
	`max_passengers` int NOT NULL DEFAULT 4,
	`luggage_level` varchar(50) DEFAULT 'moderate',
	`travel_with_pets` boolean DEFAULT false,
	`requires_sleeping` boolean DEFAULT false,
	`nonstop_essential` boolean DEFAULT false,
	`trip_purpose` varchar(50) DEFAULT 'both',
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `mission_destinations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mission_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`session_id` varchar(100) NOT NULL,
	`home_airport_iata` varchar(10) NOT NULL,
	`home_airport_name` varchar(200) NOT NULL,
	`home_airport_lat` decimal(9,6) NOT NULL,
	`home_airport_lon` decimal(9,6) NOT NULL,
	`home_airport_city` varchar(100),
	`home_airport_country` varchar(100),
	`acquisition_budget_min` decimal(15,0),
	`acquisition_budget_max` decimal(15,0),
	`annual_operating_budget` decimal(12,0),
	`cabin_preference` varchar(100),
	`tallest_passenger_height_in` int,
	`international_travel` boolean DEFAULT false,
	`consider_charter_offset` boolean DEFAULT false,
	`travel_purpose` varchar(50),
	`computed_annual_round_trips` int,
	`computed_annual_legs` int,
	`computed_estimated_annual_hours` decimal(8,1),
	`computed_annual_nautical_miles` int,
	`computed_avg_passengers` decimal(4,1),
	`computed_max_passengers` int,
	`computed_longest_leg_nm` int,
	`computed_required_range_nm` int,
	`first_name` varchar(100),
	`last_name` varchar(100),
	`email` varchar(255),
	`company` varchar(200),
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `mission_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` varchar(36) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`token` varchar(512) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	`ip_address` varchar(64),
	`user_agent` varchar(512),
	`user_id` varchar(36) NOT NULL,
	CONSTRAINT `session_id` PRIMARY KEY(`id`),
	CONSTRAINT `session_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`email_verified` boolean NOT NULL DEFAULT false,
	`image` varchar(512),
	`is_admin` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `verification` (
	`id` varchar(36) NOT NULL,
	`identifier` varchar(255) NOT NULL,
	`value` varchar(512) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()),
	CONSTRAINT `verification_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `charter_cal_events` ADD CONSTRAINT `charter_cal_events_charter_profile_id_charter_profiles_id_fk` FOREIGN KEY (`charter_profile_id`) REFERENCES `charter_profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `charter_proposals` ADD CONSTRAINT `charter_proposals_charter_profile_id_charter_profiles_id_fk` FOREIGN KEY (`charter_profile_id`) REFERENCES `charter_profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_docs` ADD CONSTRAINT `exchange_docs_transaction_id_exchange_txns_id_fk` FOREIGN KEY (`transaction_id`) REFERENCES `exchange_txns`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_docs` ADD CONSTRAINT `exchange_docs_listing_id_exchange_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `exchange_listings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_listings` ADD CONSTRAINT `exchange_listings_seller_id_exchange_sellers_id_fk` FOREIGN KEY (`seller_id`) REFERENCES `exchange_sellers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_mandate_resp` ADD CONSTRAINT `exchange_mandate_resp_mandate_id_exchange_mandates_id_fk` FOREIGN KEY (`mandate_id`) REFERENCES `exchange_mandates`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_mandates` ADD CONSTRAINT `exchange_mandates_buyer_id_exchange_buyers_id_fk` FOREIGN KEY (`buyer_id`) REFERENCES `exchange_buyers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_messages` ADD CONSTRAINT `exchange_messages_transaction_id_exchange_txns_id_fk` FOREIGN KEY (`transaction_id`) REFERENCES `exchange_txns`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_offers` ADD CONSTRAINT `exchange_offers_transaction_id_exchange_txns_id_fk` FOREIGN KEY (`transaction_id`) REFERENCES `exchange_txns`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_txns` ADD CONSTRAINT `exchange_txns_listing_id_exchange_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `exchange_listings`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_txns` ADD CONSTRAINT `exchange_txns_buyer_id_exchange_buyers_id_fk` FOREIGN KEY (`buyer_id`) REFERENCES `exchange_buyers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_txns` ADD CONSTRAINT `exchange_txns_seller_id_exchange_sellers_id_fk` FOREIGN KEY (`seller_id`) REFERENCES `exchange_sellers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `inquiries` ADD CONSTRAINT `inquiries_aircraft_id_aircraft_id_fk` FOREIGN KEY (`aircraft_id`) REFERENCES `aircraft`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `mission_destinations` ADD CONSTRAINT `mission_destinations_mission_profile_id_mission_profiles_id_fk` FOREIGN KEY (`mission_profile_id`) REFERENCES `mission_profiles`(`id`) ON DELETE no action ON UPDATE no action;