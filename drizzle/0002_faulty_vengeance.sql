ALTER TABLE `cards` ADD `rubric` text;--> statement-breakpoint
ALTER TABLE `cards` ADD `objective_id` text;--> statement-breakpoint
ALTER TABLE `cards` ADD `lesson_key` text;--> statement-breakpoint
ALTER TABLE `cards` ADD `retired` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `cards` ADD `missed_at` integer;--> statement-breakpoint
CREATE INDEX `cards_objective_idx` ON `cards` (`objective_id`);