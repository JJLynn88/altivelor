CREATE TABLE `av_listing_availability` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airframe_id` bigint NOT NULL,
	`exchange_listing_id` int NOT NULL,
	`availability_type` enum('sale','charter','lease') NOT NULL,
	`status` enum('available','under_offer','unavailable','withdrawn') NOT NULL DEFAULT 'available',
	`available_from` date NOT NULL,
	`available_to` date,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `av_listing_availability_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_avail_listing_type_from_uq` UNIQUE(`exchange_listing_id`,`availability_type`,`available_from`),
	CONSTRAINT `av_availability_date_range_ck` CHECK(available_to IS NULL OR available_from <= available_to)
);
--> statement-breakpoint
CREATE TABLE `av_audit_logs` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`actor_user_id` varchar(36),
	`actor_type` enum('user','system','service') NOT NULL,
	`action` varchar(100) NOT NULL,
	`entity_type` varchar(100) NOT NULL,
	`entity_id` varchar(100) NOT NULL,
	`correlation_id` varchar(100),
	`summary` varchar(500),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_audit_logs_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_audit_correlation_uq` UNIQUE(`correlation_id`),
	CONSTRAINT `av_audit_user_actor_ck` CHECK(actor_type <> 'user' OR actor_user_id IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE `av_buyer_brokers` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`buyer_id` int NOT NULL,
	`broker_id` bigint NOT NULL,
	`authorization_reference` varchar(500),
	`valid_from` date NOT NULL,
	`valid_to` date,
	CONSTRAINT `av_buyer_brokers_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_buyer_broker_period_uq` UNIQUE(`buyer_id`,`broker_id`,`valid_from`)
);
--> statement-breakpoint
CREATE TABLE `av_buyer_parties` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`buyer_id` int NOT NULL,
	`party_id` bigint NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_buyer_parties_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_buyer_party_uq` UNIQUE(`buyer_id`,`party_id`)
);
--> statement-breakpoint
CREATE TABLE `av_floor_plans` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`variant_id` bigint NOT NULL,
	`cabin_configuration_id` bigint,
	`media_asset_id` bigint NOT NULL,
	`title` varchar(160) NOT NULL,
	`is_manufacturer_published` boolean NOT NULL DEFAULT false,
	`source_revision_id` bigint,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_floor_plans_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_floor_plan_media_uq` UNIQUE(`variant_id`,`media_asset_id`)
);
--> statement-breakpoint
CREATE TABLE `av_mandate_models` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`mandate_id` int NOT NULL,
	`variant_id` bigint NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_mandate_models_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_mandate_variant_uq` UNIQUE(`mandate_id`,`variant_id`)
);
--> statement-breakpoint
CREATE TABLE `av_market_price_transactions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`market_price_id` bigint NOT NULL,
	`transaction_id` int NOT NULL,
	`linked_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_market_price_transactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_market_price_one_txn_uq` UNIQUE(`market_price_id`),
	CONSTRAINT `av_market_price_txn_uq` UNIQUE(`transaction_id`)
);
--> statement-breakpoint
CREATE TABLE `av_protected_introductions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`transaction_id` int NOT NULL,
	`initiated_at` timestamp NOT NULL DEFAULT (now()),
	`accepted_at` timestamp,
	`expires_at` timestamp,
	`status` enum('pending','accepted','declined','expired','completed','revoked') NOT NULL DEFAULT 'pending',
	`terms_reference` varchar(500),
	CONSTRAINT `av_protected_introductions_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_intro_transaction_uq` UNIQUE(`transaction_id`)
);
--> statement-breakpoint
CREATE TABLE `av_seller_brokers` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`seller_id` int NOT NULL,
	`broker_id` bigint NOT NULL,
	`authorization_reference` varchar(500),
	`valid_from` date NOT NULL,
	`valid_to` date,
	CONSTRAINT `av_seller_brokers_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_seller_broker_period_uq` UNIQUE(`seller_id`,`broker_id`,`valid_from`)
);
--> statement-breakpoint
CREATE TABLE `av_seller_parties` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`seller_id` int NOT NULL,
	`party_id` bigint NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_seller_parties_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_seller_party_uq` UNIQUE(`seller_id`,`party_id`)
);
--> statement-breakpoint
CREATE TABLE `av_transaction_room_members` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`room_id` bigint NOT NULL,
	`participant_type` enum('buyer','seller','broker','administrator') NOT NULL,
	`party_id` bigint NOT NULL,
	`granted_at` timestamp NOT NULL DEFAULT (now()),
	`revoked_at` timestamp,
	CONSTRAINT `av_transaction_room_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_room_member_uq` UNIQUE(`room_id`,`participant_type`,`party_id`)
);
--> statement-breakpoint
CREATE TABLE `av_transaction_rooms` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`transaction_id` int NOT NULL,
	`status` enum('open','restricted','closed') NOT NULL DEFAULT 'open',
	`opened_at` timestamp NOT NULL DEFAULT (now()),
	`closed_at` timestamp,
	CONSTRAINT `av_transaction_rooms_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_room_transaction_uq` UNIQUE(`transaction_id`)
);
--> statement-breakpoint
CREATE TABLE `av_families` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`manufacturer_id` bigint NOT NULL,
	`name` varchar(160) NOT NULL,
	`description` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_families_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_family_mfr_name_uq` UNIQUE(`manufacturer_id`,`name`)
);
--> statement-breakpoint
CREATE TABLE `av_models` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`family_id` bigint NOT NULL,
	`name` varchar(160) NOT NULL,
	`model_code` varchar(64),
	`first_production_year` int,
	`last_production_year` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_models_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_model_family_name_uq` UNIQUE(`family_id`,`name`),
	CONSTRAINT `av_model_code_uq` UNIQUE(`model_code`)
);
--> statement-breakpoint
CREATE TABLE `av_variants` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`model_id` bigint NOT NULL,
	`name` varchar(160) NOT NULL,
	`variant_code` varchar(64),
	`first_year` int,
	`last_year` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_variants_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_variant_model_name_uq` UNIQUE(`model_id`,`name`),
	CONSTRAINT `av_variant_code_uq` UNIQUE(`variant_code`)
);
--> statement-breakpoint
CREATE TABLE `av_airframe_avionics` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airframe_id` bigint NOT NULL,
	`avionics_model_id` bigint NOT NULL,
	`installed_at` date NOT NULL,
	`removed_at` date,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_airframe_avionics_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_airframe_avionics_uq` UNIQUE(`airframe_id`,`avionics_model_id`,`installed_at`)
);
--> statement-breakpoint
CREATE TABLE `av_airframe_engines` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airframe_id` bigint NOT NULL,
	`engine_model_id` bigint NOT NULL,
	`position` varchar(32) NOT NULL,
	`serial_number` varchar(100),
	`installed_at` date NOT NULL,
	`removed_at` date,
	`maintenance_program` varchar(160),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_airframe_engines_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_airframe_engine_position_uq` UNIQUE(`airframe_id`,`position`,`installed_at`)
);
--> statement-breakpoint
CREATE TABLE `av_airframes` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`variant_id` bigint NOT NULL,
	`serial_number` varchar(100) NOT NULL,
	`manufacture_year` int,
	`delivery_date` date,
	`country_of_registry` varchar(2),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `av_airframes_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_airframe_variant_serial_uq` UNIQUE(`variant_id`,`serial_number`)
);
--> statement-breakpoint
CREATE TABLE `av_airports` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`icao_code` varchar(4),
	`iata_code` varchar(3),
	`name` varchar(255) NOT NULL,
	`city` varchar(120),
	`country_code` varchar(2),
	`latitude` decimal(9,6),
	`longitude` decimal(9,6),
	`elevation_ft` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_airports_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_airport_icao_uq` UNIQUE(`icao_code`),
	CONSTRAINT `av_airport_iata_uq` UNIQUE(`iata_code`)
);
--> statement-breakpoint
CREATE TABLE `av_avionics_models` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`manufacturer_id` bigint NOT NULL,
	`model_name` varchar(160) NOT NULL,
	`equipment_type` varchar(80) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_avionics_models_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_avionics_mfr_model_uq` UNIQUE(`manufacturer_id`,`model_name`)
);
--> statement-breakpoint
CREATE TABLE `av_brokers` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`party_id` bigint NOT NULL,
	`license_jurisdiction` varchar(80),
	`license_number` varchar(100),
	`authorization_status` enum('pending','authorized','suspended','expired','revoked') NOT NULL DEFAULT 'pending',
	`authorized_at` timestamp,
	`expires_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_brokers_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_broker_party_license_uq` UNIQUE(`party_id`,`license_jurisdiction`,`license_number`)
);
--> statement-breakpoint
CREATE TABLE `av_cabin_configurations` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`variant_id` bigint NOT NULL,
	`name` varchar(160) NOT NULL,
	`passenger_capacity` int,
	`sleeping_capacity` int,
	`cabin_length_in` decimal(8,2),
	`cabin_width_in` decimal(8,2),
	`cabin_height_in` decimal(8,2),
	`is_manufacturer_standard` boolean NOT NULL DEFAULT false,
	`source_revision_id` bigint,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_cabin_configurations_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_cabin_variant_name_uq` UNIQUE(`variant_id`,`name`)
);
--> statement-breakpoint
CREATE TABLE `av_engine_models` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`manufacturer_id` bigint NOT NULL,
	`model_name` varchar(160) NOT NULL,
	`engine_type` enum('turbofan','turboprop','turboshaft','piston','other') NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_engine_models_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_engine_mfr_model_uq` UNIQUE(`manufacturer_id`,`model_name`)
);
--> statement-breakpoint
CREATE TABLE `av_fbos` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airport_id` bigint NOT NULL,
	`provider_id` bigint NOT NULL,
	`terminal_name` varchar(160),
	`services_description` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_fbos_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_fbo_airport_provider_uq` UNIQUE(`airport_id`,`provider_id`)
);
--> statement-breakpoint
CREATE TABLE `av_maintenance_records` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airframe_id` bigint NOT NULL,
	`record_type` enum('maintenance','inspection','repair','modification','airworthiness_directive','other') NOT NULL,
	`performed_at` date NOT NULL,
	`description` text NOT NULL,
	`facility_provider_id` bigint,
	`airframe_hours` decimal(10,1),
	`landings` int,
	`source_revision_id` bigint,
	`verification_status` enum('unverified','pending','verified','disputed') NOT NULL DEFAULT 'unverified',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_maintenance_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `av_manufacturers` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`country_code` varchar(2),
	`website_url` varchar(500),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_manufacturers_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_manufacturer_name_uq` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `av_market_prices` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airframe_id` bigint NOT NULL,
	`source_revision_id` bigint NOT NULL,
	`price_type` enum('asking','verified_transaction') NOT NULL,
	`amount` decimal(16,2) NOT NULL,
	`currency_code` varchar(3) NOT NULL,
	`observed_at` date NOT NULL,
	`confidentiality` enum('public','restricted','confidential') NOT NULL DEFAULT 'restricted',
	`verification_id` bigint,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_market_prices_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_verified_price_requires_verification` CHECK(price_type <> 'verified_transaction' OR verification_id IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE `av_operating_costs` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`variant_id` bigint NOT NULL,
	`source_revision_id` bigint NOT NULL,
	`cost_name` varchar(120) NOT NULL,
	`currency_code` varchar(3) NOT NULL,
	`annual_fixed_cost` decimal(15,2),
	`hourly_variable_cost` decimal(12,2),
	`annual_hours_basis` int,
	`effective_at` date NOT NULL,
	`assumptions` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_operating_costs_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_cost_variant_source_name_uq` UNIQUE(`variant_id`,`source_revision_id`,`cost_name`)
);
--> statement-breakpoint
CREATE TABLE `av_ownership_periods` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airframe_id` bigint NOT NULL,
	`party_id` bigint NOT NULL,
	`ownership_type` enum('legal_owner','beneficial_owner','operator','trustee','lessee','other') NOT NULL,
	`valid_from` date NOT NULL,
	`valid_to` date,
	`source_revision_id` bigint,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_ownership_periods_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_ownership_period_uq` UNIQUE(`airframe_id`,`party_id`,`ownership_type`,`valid_from`)
);
--> statement-breakpoint
CREATE TABLE `av_ownership_reps` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`ownership_period_id` bigint NOT NULL,
	`representative_party_id` bigint NOT NULL,
	`authority_type` varchar(64) NOT NULL,
	`authority_reference` varchar(500),
	`valid_from` date NOT NULL,
	`valid_to` date,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_ownership_reps_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_owner_rep_period_uq` UNIQUE(`ownership_period_id`,`representative_party_id`,`valid_from`)
);
--> statement-breakpoint
CREATE TABLE `av_parties` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`party_type` enum('individual','company','trust','government','other') NOT NULL,
	`display_name` varchar(255) NOT NULL,
	`country_code` varchar(2),
	`status` enum('active','inactive','restricted') NOT NULL DEFAULT 'active',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `av_parties_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `av_performance_profiles` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`variant_id` bigint NOT NULL,
	`source_revision_id` bigint NOT NULL,
	`profile_name` varchar(120) NOT NULL,
	`range_nm` int,
	`max_cruise_speed_ktas` int,
	`long_range_cruise_speed_ktas` int,
	`max_operating_altitude_ft` int,
	`passenger_count` int,
	`reserve_minutes` int,
	`takeoff_field_length_ft` int,
	`landing_field_length_ft` int,
	`conditions_note` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_performance_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_perf_profile_uq` UNIQUE(`variant_id`,`source_revision_id`,`profile_name`)
);
--> statement-breakpoint
CREATE TABLE `av_registrations` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airframe_id` bigint NOT NULL,
	`registration_mark` varchar(32) NOT NULL,
	`country_code` varchar(2) NOT NULL,
	`valid_from` date NOT NULL,
	`valid_to` date,
	`is_current` boolean NOT NULL DEFAULT false,
	`source_revision_id` bigint,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_registrations_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_registration_period_uq` UNIQUE(`country_code`,`registration_mark`,`valid_from`)
);
--> statement-breakpoint
CREATE TABLE `av_required_spec_fields` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`variant_id` bigint NOT NULL,
	`field_key` varchar(100) NOT NULL,
	`unit` varchar(32),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_required_spec_fields_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_required_field_variant_uq` UNIQUE(`variant_id`,`field_key`)
);
--> statement-breakpoint
CREATE TABLE `av_service_providers` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`provider_type` enum('maintenance','inspection','fbo','operator','broker','escrow','other') NOT NULL,
	`country_code` varchar(2),
	`website_url` varchar(500),
	`status` enum('active','inactive','unverified') NOT NULL DEFAULT 'unverified',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_service_providers_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_provider_name_country_uq` UNIQUE(`name`,`country_code`)
);
--> statement-breakpoint
CREATE TABLE `av_source_revisions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`source_id` bigint NOT NULL,
	`revision_label` varchar(100) NOT NULL,
	`published_at` date,
	`retrieved_at` timestamp NOT NULL DEFAULT (now()),
	`content_sha256` varchar(64),
	`notes` text,
	CONSTRAINT `av_source_revisions_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_source_revision_uq` UNIQUE(`source_id`,`revision_label`)
);
--> statement-breakpoint
CREATE TABLE `av_sources` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`source_type` enum('manufacturer','regulator','operator','inspection','public_listing','verified_transaction','internal_review','other') NOT NULL,
	`source_url` varchar(1000),
	`publisher` varchar(200),
	`rights_note` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_sources_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_source_name_type_uq` UNIQUE(`name`,`source_type`)
);
--> statement-breakpoint
CREATE TABLE `av_specification_values` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`variant_id` bigint NOT NULL,
	`field_key` varchar(100) NOT NULL,
	`value` text NOT NULL,
	`unit` varchar(32),
	`source_revision_id` bigint NOT NULL,
	`revision` int NOT NULL,
	`verification_status` enum('pending','verified','disputed','rejected') NOT NULL DEFAULT 'pending',
	`verified_by` varchar(255),
	`verified_at` timestamp,
	`is_current` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_specification_values_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_spec_value_revision_uq` UNIQUE(`variant_id`,`field_key`,`revision`),
	CONSTRAINT `av_spec_value_source_uq` UNIQUE(`variant_id`,`field_key`,`source_revision_id`),
	CONSTRAINT `av_spec_verified_has_actor_ck` CHECK(verification_status <> 'verified' OR (verified_by IS NOT NULL AND verified_at IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE `av_specifications` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`variant_id` bigint NOT NULL,
	`source_revision_id` bigint NOT NULL,
	`revision` int NOT NULL,
	`effective_from` date,
	`effective_to` date,
	`mtow_lbs` int,
	`max_landing_weight_lbs` int,
	`max_zero_fuel_weight_lbs` int,
	`basic_operating_weight_lbs` int,
	`cabin_length_in` decimal(8,2),
	`cabin_width_in` decimal(8,2),
	`cabin_height_in` decimal(8,2),
	`max_passengers` int,
	`sleeping_capacity` int,
	`service_ceiling_ft` int,
	`takeoff_distance_ft` int,
	`landing_distance_ft` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_specifications_id` PRIMARY KEY(`id`),
	CONSTRAINT `av_spec_variant_rev_uq` UNIQUE(`variant_id`,`revision`)
);
--> statement-breakpoint
CREATE TABLE `av_verification_records` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`airframe_id` bigint NOT NULL,
	`verification_type` enum('identity','registration','ownership','representative_authority','maintenance','inspection','specification','media_rights','other') NOT NULL,
	`outcome` enum('pending','verified','rejected','expired','disputed') NOT NULL DEFAULT 'pending',
	`verifier_name` varchar(255),
	`verifier_organization` varchar(255),
	`verified_at` timestamp,
	`expires_at` timestamp,
	`evidence_reference` varchar(500),
	`source_revision_id` bigint,
	`internal_notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `av_verification_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `aircraft` ADD `airframe_id` bigint;--> statement-breakpoint
ALTER TABLE `exchange_listings` ADD `airframe_id` bigint;--> statement-breakpoint
ALTER TABLE `media_assets` ADD `airframe_id` bigint;--> statement-breakpoint
ALTER TABLE `media_assets` ADD `publication_rights_status` enum('unknown','review-required','approved','restricted','expired','revoked') DEFAULT 'unknown' NOT NULL;--> statement-breakpoint
ALTER TABLE `media_assets` ADD `publication_scope` varchar(120);--> statement-breakpoint
ALTER TABLE `media_assets` ADD `rights_valid_until` timestamp;--> statement-breakpoint
ALTER TABLE `media_assets` ADD `attribution_required` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `media_assets` ADD `rights_evidence_reference` varchar(500);--> statement-breakpoint
ALTER TABLE `media_assets` ADD `rights_verification_id` bigint;--> statement-breakpoint
ALTER TABLE `exchange_listings` ADD CONSTRAINT `exl_id_airframe_uq` UNIQUE(`id`,`airframe_id`);--> statement-breakpoint
ALTER TABLE `av_listing_availability` ADD CONSTRAINT `av_listing_availability_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_listing_availability` ADD CONSTRAINT `av_availability_listing_airframe_fk` FOREIGN KEY (`exchange_listing_id`,`airframe_id`) REFERENCES `exchange_listings`(`id`,`airframe_id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_audit_logs` ADD CONSTRAINT `av_audit_logs_actor_user_id_user_id_fk` FOREIGN KEY (`actor_user_id`) REFERENCES `user`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_buyer_brokers` ADD CONSTRAINT `av_buyer_brokers_buyer_id_exchange_buyers_id_fk` FOREIGN KEY (`buyer_id`) REFERENCES `exchange_buyers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_buyer_brokers` ADD CONSTRAINT `av_buyer_brokers_broker_id_av_brokers_id_fk` FOREIGN KEY (`broker_id`) REFERENCES `av_brokers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_buyer_parties` ADD CONSTRAINT `av_buyer_parties_buyer_id_exchange_buyers_id_fk` FOREIGN KEY (`buyer_id`) REFERENCES `exchange_buyers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_buyer_parties` ADD CONSTRAINT `av_buyer_parties_party_id_av_parties_id_fk` FOREIGN KEY (`party_id`) REFERENCES `av_parties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_floor_plans` ADD CONSTRAINT `av_floor_plans_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_floor_plans` ADD CONSTRAINT `av_floor_plans_media_asset_id_media_assets_id_fk` FOREIGN KEY (`media_asset_id`) REFERENCES `media_assets`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_floor_plans` ADD CONSTRAINT `av_floor_plans_source_revision_id_av_source_revisions_id_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_floor_plans` ADD CONSTRAINT `av_floor_plan_cabin_fk` FOREIGN KEY (`cabin_configuration_id`) REFERENCES `av_cabin_configurations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_mandate_models` ADD CONSTRAINT `av_mandate_models_mandate_id_exchange_mandates_id_fk` FOREIGN KEY (`mandate_id`) REFERENCES `exchange_mandates`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_mandate_models` ADD CONSTRAINT `av_mandate_models_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_market_price_transactions` ADD CONSTRAINT `av_market_price_transactions_transaction_id_exchange_txns_id_fk` FOREIGN KEY (`transaction_id`) REFERENCES `exchange_txns`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_market_price_transactions` ADD CONSTRAINT `av_mpt_price_fk` FOREIGN KEY (`market_price_id`) REFERENCES `av_market_prices`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_protected_introductions` ADD CONSTRAINT `av_protected_introductions_transaction_id_exchange_txns_id_fk` FOREIGN KEY (`transaction_id`) REFERENCES `exchange_txns`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_seller_brokers` ADD CONSTRAINT `av_seller_brokers_seller_id_exchange_sellers_id_fk` FOREIGN KEY (`seller_id`) REFERENCES `exchange_sellers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_seller_brokers` ADD CONSTRAINT `av_seller_brokers_broker_id_av_brokers_id_fk` FOREIGN KEY (`broker_id`) REFERENCES `av_brokers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_seller_parties` ADD CONSTRAINT `av_seller_parties_seller_id_exchange_sellers_id_fk` FOREIGN KEY (`seller_id`) REFERENCES `exchange_sellers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_seller_parties` ADD CONSTRAINT `av_seller_parties_party_id_av_parties_id_fk` FOREIGN KEY (`party_id`) REFERENCES `av_parties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_transaction_room_members` ADD CONSTRAINT `av_transaction_room_members_room_id_av_transaction_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `av_transaction_rooms`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_transaction_room_members` ADD CONSTRAINT `av_transaction_room_members_party_id_av_parties_id_fk` FOREIGN KEY (`party_id`) REFERENCES `av_parties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_transaction_rooms` ADD CONSTRAINT `av_transaction_rooms_transaction_id_exchange_txns_id_fk` FOREIGN KEY (`transaction_id`) REFERENCES `exchange_txns`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_families` ADD CONSTRAINT `av_families_manufacturer_id_av_manufacturers_id_fk` FOREIGN KEY (`manufacturer_id`) REFERENCES `av_manufacturers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_models` ADD CONSTRAINT `av_models_family_id_av_families_id_fk` FOREIGN KEY (`family_id`) REFERENCES `av_families`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_variants` ADD CONSTRAINT `av_variants_model_id_av_models_id_fk` FOREIGN KEY (`model_id`) REFERENCES `av_models`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_airframe_avionics` ADD CONSTRAINT `av_airframe_avionics_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_airframe_avionics` ADD CONSTRAINT `av_airframe_avionics_avionics_model_id_av_avionics_models_id_fk` FOREIGN KEY (`avionics_model_id`) REFERENCES `av_avionics_models`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_airframe_engines` ADD CONSTRAINT `av_airframe_engines_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_airframe_engines` ADD CONSTRAINT `av_airframe_engines_engine_model_id_av_engine_models_id_fk` FOREIGN KEY (`engine_model_id`) REFERENCES `av_engine_models`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_airframes` ADD CONSTRAINT `av_airframes_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_avionics_models` ADD CONSTRAINT `av_avionics_models_manufacturer_id_av_manufacturers_id_fk` FOREIGN KEY (`manufacturer_id`) REFERENCES `av_manufacturers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_brokers` ADD CONSTRAINT `av_brokers_party_id_av_parties_id_fk` FOREIGN KEY (`party_id`) REFERENCES `av_parties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_cabin_configurations` ADD CONSTRAINT `av_cabin_configurations_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_cabin_configurations` ADD CONSTRAINT `av_cabin_source_rev_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_engine_models` ADD CONSTRAINT `av_engine_models_manufacturer_id_av_manufacturers_id_fk` FOREIGN KEY (`manufacturer_id`) REFERENCES `av_manufacturers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_fbos` ADD CONSTRAINT `av_fbos_airport_id_av_airports_id_fk` FOREIGN KEY (`airport_id`) REFERENCES `av_airports`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_fbos` ADD CONSTRAINT `av_fbos_provider_id_av_service_providers_id_fk` FOREIGN KEY (`provider_id`) REFERENCES `av_service_providers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_maintenance_records` ADD CONSTRAINT `av_maintenance_records_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_maintenance_records` ADD CONSTRAINT `av_maint_provider_fk` FOREIGN KEY (`facility_provider_id`) REFERENCES `av_service_providers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_maintenance_records` ADD CONSTRAINT `av_maint_source_rev_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_market_prices` ADD CONSTRAINT `av_market_prices_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_market_prices` ADD CONSTRAINT `av_market_prices_source_revision_id_av_source_revisions_id_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_market_prices` ADD CONSTRAINT `av_market_prices_verification_id_av_verification_records_id_fk` FOREIGN KEY (`verification_id`) REFERENCES `av_verification_records`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_operating_costs` ADD CONSTRAINT `av_operating_costs_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_operating_costs` ADD CONSTRAINT `av_operating_costs_source_revision_id_av_source_revisions_id_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_ownership_periods` ADD CONSTRAINT `av_ownership_periods_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_ownership_periods` ADD CONSTRAINT `av_ownership_periods_party_id_av_parties_id_fk` FOREIGN KEY (`party_id`) REFERENCES `av_parties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_ownership_periods` ADD CONSTRAINT `av_ownership_source_rev_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_ownership_reps` ADD CONSTRAINT `av_ownership_reps_ownership_period_id_av_ownership_periods_id_fk` FOREIGN KEY (`ownership_period_id`) REFERENCES `av_ownership_periods`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_ownership_reps` ADD CONSTRAINT `av_ownership_reps_representative_party_id_av_parties_id_fk` FOREIGN KEY (`representative_party_id`) REFERENCES `av_parties`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_performance_profiles` ADD CONSTRAINT `av_performance_profiles_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_performance_profiles` ADD CONSTRAINT `av_perf_source_rev_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_registrations` ADD CONSTRAINT `av_registrations_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_required_spec_fields` ADD CONSTRAINT `av_required_spec_fields_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_source_revisions` ADD CONSTRAINT `av_source_revisions_source_id_av_sources_id_fk` FOREIGN KEY (`source_id`) REFERENCES `av_sources`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_specification_values` ADD CONSTRAINT `av_specification_values_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_specification_values` ADD CONSTRAINT `av_spec_value_source_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_specifications` ADD CONSTRAINT `av_specifications_variant_id_av_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `av_variants`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_specifications` ADD CONSTRAINT `av_specifications_source_revision_id_av_source_revisions_id_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_verification_records` ADD CONSTRAINT `av_verification_records_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `av_verification_records` ADD CONSTRAINT `av_verify_source_rev_fk` FOREIGN KEY (`source_revision_id`) REFERENCES `av_source_revisions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `av_avail_airframe_status_idx` ON `av_listing_availability` (`airframe_id`,`status`);--> statement-breakpoint
CREATE INDEX `av_avail_type_dates_idx` ON `av_listing_availability` (`availability_type`,`available_from`,`available_to`);--> statement-breakpoint
CREATE INDEX `av_audit_entity_idx` ON `av_audit_logs` (`entity_type`,`entity_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `av_audit_actor_idx` ON `av_audit_logs` (`actor_user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `av_buyer_broker_broker_idx` ON `av_buyer_brokers` (`broker_id`,`valid_to`);--> statement-breakpoint
CREATE INDEX `av_buyer_party_party_idx` ON `av_buyer_parties` (`party_id`);--> statement-breakpoint
CREATE INDEX `av_floor_plan_cabin_idx` ON `av_floor_plans` (`cabin_configuration_id`);--> statement-breakpoint
CREATE INDEX `av_mandate_variant_variant_idx` ON `av_mandate_models` (`variant_id`);--> statement-breakpoint
CREATE INDEX `av_intro_status_expiry_idx` ON `av_protected_introductions` (`status`,`expires_at`);--> statement-breakpoint
CREATE INDEX `av_seller_broker_broker_idx` ON `av_seller_brokers` (`broker_id`,`valid_to`);--> statement-breakpoint
CREATE INDEX `av_seller_party_party_idx` ON `av_seller_parties` (`party_id`);--> statement-breakpoint
CREATE INDEX `av_room_member_party_idx` ON `av_transaction_room_members` (`party_id`,`revoked_at`);--> statement-breakpoint
CREATE INDEX `av_room_status_idx` ON `av_transaction_rooms` (`status`);--> statement-breakpoint
CREATE INDEX `av_avionics_installation_idx` ON `av_airframe_avionics` (`avionics_model_id`,`airframe_id`);--> statement-breakpoint
CREATE INDEX `av_engine_installation_idx` ON `av_airframe_engines` (`engine_model_id`,`airframe_id`);--> statement-breakpoint
CREATE INDEX `av_airframe_serial_idx` ON `av_airframes` (`serial_number`);--> statement-breakpoint
CREATE INDEX `av_airport_country_city_idx` ON `av_airports` (`country_code`,`city`);--> statement-breakpoint
CREATE INDEX `av_broker_status_expiry_idx` ON `av_brokers` (`authorization_status`,`expires_at`);--> statement-breakpoint
CREATE INDEX `av_fbo_provider_idx` ON `av_fbos` (`provider_id`);--> statement-breakpoint
CREATE INDEX `av_maint_airframe_date_idx` ON `av_maintenance_records` (`airframe_id`,`performed_at`);--> statement-breakpoint
CREATE INDEX `av_maint_type_status_idx` ON `av_maintenance_records` (`record_type`,`verification_status`);--> statement-breakpoint
CREATE INDEX `av_price_airframe_date_idx` ON `av_market_prices` (`airframe_id`,`observed_at`);--> statement-breakpoint
CREATE INDEX `av_price_type_confidential_idx` ON `av_market_prices` (`price_type`,`confidentiality`);--> statement-breakpoint
CREATE INDEX `av_cost_effective_idx` ON `av_operating_costs` (`variant_id`,`effective_at`);--> statement-breakpoint
CREATE INDEX `av_ownership_airframe_idx` ON `av_ownership_periods` (`airframe_id`,`valid_to`);--> statement-breakpoint
CREATE INDEX `av_ownership_party_idx` ON `av_ownership_periods` (`party_id`,`valid_to`);--> statement-breakpoint
CREATE INDEX `av_owner_rep_party_idx` ON `av_ownership_reps` (`representative_party_id`,`valid_to`);--> statement-breakpoint
CREATE INDEX `av_party_name_idx` ON `av_parties` (`display_name`);--> statement-breakpoint
CREATE INDEX `av_party_status_idx` ON `av_parties` (`status`);--> statement-breakpoint
CREATE INDEX `av_perf_variant_idx` ON `av_performance_profiles` (`variant_id`);--> statement-breakpoint
CREATE INDEX `av_registration_airframe_idx` ON `av_registrations` (`airframe_id`,`is_current`);--> statement-breakpoint
CREATE INDEX `av_required_field_key_idx` ON `av_required_spec_fields` (`field_key`);--> statement-breakpoint
CREATE INDEX `av_provider_type_status_idx` ON `av_service_providers` (`provider_type`,`status`);--> statement-breakpoint
CREATE INDEX `av_source_type_idx` ON `av_sources` (`source_type`);--> statement-breakpoint
CREATE INDEX `av_spec_value_status_idx` ON `av_specification_values` (`verification_status`,`is_current`);--> statement-breakpoint
CREATE INDEX `av_spec_value_source_idx` ON `av_specification_values` (`source_revision_id`);--> statement-breakpoint
CREATE INDEX `av_spec_source_rev_idx` ON `av_specifications` (`source_revision_id`);--> statement-breakpoint
CREATE INDEX `av_verify_airframe_type_idx` ON `av_verification_records` (`airframe_id`,`verification_type`);--> statement-breakpoint
CREATE INDEX `av_verify_outcome_expiry_idx` ON `av_verification_records` (`outcome`,`expires_at`);--> statement-breakpoint
ALTER TABLE `aircraft` ADD CONSTRAINT `aircraft_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `exchange_listings` ADD CONSTRAINT `exchange_listings_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `media_assets` ADD CONSTRAINT `media_assets_airframe_id_av_airframes_id_fk` FOREIGN KEY (`airframe_id`) REFERENCES `av_airframes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `media_assets` ADD CONSTRAINT `media_rights_verify_fk` FOREIGN KEY (`rights_verification_id`) REFERENCES `av_verification_records`(`id`) ON DELETE no action ON UPDATE no action;