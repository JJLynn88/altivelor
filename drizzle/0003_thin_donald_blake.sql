CREATE TABLE `verification_grants` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`subject_public_id` varchar(40) NOT NULL,
	`subject_type` enum('listing','broker','buyer','partner') NOT NULL,
	`dimension` enum('identity','authority','aircraft_identity','records_reviewed','funds_verified') NOT NULL,
	`scope` varchar(120) NOT NULL,
	`criteria_version` varchar(32) NOT NULL,
	`reviewer_id` varchar(64) NOT NULL,
	`evidence_reference` varchar(500) NOT NULL,
	`issued_at` timestamp NOT NULL,
	`expires_at` timestamp NOT NULL,
	`revoked_at` timestamp,
	`revocation_reason` varchar(500),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `verification_grants_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `verification_subject_idx` ON `verification_grants` (`subject_public_id`,`dimension`);