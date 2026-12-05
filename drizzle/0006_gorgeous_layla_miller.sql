CREATE TABLE `tx_documents` (
	`room_id` varchar(36) NOT NULL,
	`id` varchar(16) NOT NULL,
	`kind` varchar(32) NOT NULL,
	`status` enum('requested','provided','accepted','rejected') NOT NULL DEFAULT 'requested',
	`file_name` varchar(80),
	`mime_type` varchar(32),
	`size_bytes` int,
	`shared_with` json NOT NULL,
	`ciphertext` mediumblob,
	`iv` varchar(24),
	`auth_tag` varchar(32),
	`key_version` int,
	`sha256` varchar(64),
	`uploaded_at` timestamp,
	CONSTRAINT `tx_documents_room_id_id_pk` PRIMARY KEY(`room_id`,`id`)
);
--> statement-breakpoint
CREATE TABLE `tx_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`room_id` varchar(36) NOT NULL,
	`at` varchar(32) NOT NULL,
	`actor` varchar(80) NOT NULL,
	`action` varchar(160) NOT NULL,
	CONSTRAINT `tx_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tx_handoffs` (
	`room_id` varchar(36) NOT NULL,
	`target` enum('insurance-intake','counsel','escrow-provider','title-provider') NOT NULL,
	`status` enum('not-started','requested','acknowledged','in-progress','completed','declined') NOT NULL DEFAULT 'not-started',
	`consented` boolean NOT NULL DEFAULT false,
	CONSTRAINT `tx_handoffs_room_id_target_pk` PRIMARY KEY(`room_id`,`target`)
);
--> statement-breakpoint
CREATE TABLE `tx_participants` (
	`room_id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`role` enum('insurance-intake','counsel','escrow-provider','title-provider') NOT NULL,
	`assigned_by` varchar(36) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `tx_participants_room_id_user_id_pk` PRIMARY KEY(`room_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `tx_rooms` (
	`id` varchar(36) NOT NULL,
	`owner_user_id` varchar(36) NOT NULL,
	`aircraft_label` varchar(120) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `tx_rooms_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `tx_documents` ADD CONSTRAINT `tx_documents_room_id_tx_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `tx_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tx_events` ADD CONSTRAINT `tx_events_room_id_tx_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `tx_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tx_handoffs` ADD CONSTRAINT `tx_handoffs_room_id_tx_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `tx_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tx_participants` ADD CONSTRAINT `tx_participants_room_id_tx_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `tx_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tx_participants` ADD CONSTRAINT `tx_participants_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `tx_rooms` ADD CONSTRAINT `tx_rooms_owner_user_id_user_id_fk` FOREIGN KEY (`owner_user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `tx_events_room_idx` ON `tx_events` (`room_id`,`id`);--> statement-breakpoint
CREATE INDEX `tx_rooms_owner_idx` ON `tx_rooms` (`owner_user_id`);