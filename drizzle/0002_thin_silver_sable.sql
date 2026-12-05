CREATE TABLE `member_consent_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`consent_type` enum('service_updates','monthly_digest','lifecycle_reminders') NOT NULL,
	`enabled` boolean NOT NULL,
	`policy_version` varchar(32) NOT NULL,
	`source` varchar(32) NOT NULL DEFAULT 'member-settings',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `member_consent_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `member_preferences` (
	`user_id` varchar(36) NOT NULL,
	`home_airport_iata` varchar(3),
	`distance_units` enum('imperial','metric') NOT NULL DEFAULT 'imperial',
	`service_updates_enabled` boolean NOT NULL DEFAULT false,
	`monthly_digest_enabled` boolean NOT NULL DEFAULT false,
	`lifecycle_reminders_enabled` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `member_preferences_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
ALTER TABLE `member_consent_events` ADD CONSTRAINT `member_consent_events_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `member_preferences` ADD CONSTRAINT `member_preferences_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `member_consent_user_created_idx` ON `member_consent_events` (`user_id`,`created_at`);