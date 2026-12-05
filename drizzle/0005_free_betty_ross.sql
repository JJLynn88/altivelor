ALTER TABLE `verification_grants` MODIFY COLUMN `subject_type` enum('listing','seller','broker','buyer','partner') NOT NULL;--> statement-breakpoint
ALTER TABLE `exchange_buyers` ADD `public_verification_id` varchar(40);--> statement-breakpoint
ALTER TABLE `exchange_sellers` ADD `public_verification_id` varchar(40);--> statement-breakpoint
ALTER TABLE `exchange_buyers` ADD CONSTRAINT `exb_public_verification_uq` UNIQUE(`public_verification_id`);--> statement-breakpoint
ALTER TABLE `exchange_sellers` ADD CONSTRAINT `exs_public_verification_uq` UNIQUE(`public_verification_id`);