CREATE TABLE `job_checkins` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`job` text NOT NULL,
	`used` integer NOT NULL,
	`fixed` text,
	`at` integer NOT NULL
);
--> statement-breakpoint
-- Learners who started before the weekly job existed. Home offers them one (showOffer in lib/job.ts).
INSERT OR IGNORE INTO `settings` (`key`, `value`) SELECT 'job-offer', '"open"' WHERE EXISTS (SELECT 1 FROM `lesson_progress`);
