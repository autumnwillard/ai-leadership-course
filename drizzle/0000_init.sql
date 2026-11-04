CREATE TABLE `activity` (
	`date` text PRIMARY KEY NOT NULL,
	`seconds` real DEFAULT 0 NOT NULL,
	`items` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `attempts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` text NOT NULL,
	`objective_id` text,
	`source` text NOT NULL,
	`correct` integer,
	`confidence` text,
	`answer` text,
	`at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cards` (
	`id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`front` text NOT NULL,
	`back` text NOT NULL,
	`fsrs` text NOT NULL,
	`due` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lab_reflections` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lab_id` text NOT NULL,
	`outcome` text NOT NULL,
	`answers` text NOT NULL,
	`at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lesson_progress` (
	`lesson_key` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`step` integer DEFAULT 0 NOT NULL,
	`started_at` integer NOT NULL,
	`completed_at` integer
);
--> statement-breakpoint
CREATE TABLE `mastery` (
	`objective_id` text PRIMARY KEY NOT NULL,
	`level` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `review_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`card_id` text NOT NULL,
	`rating` integer NOT NULL,
	`log` text,
	`at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
