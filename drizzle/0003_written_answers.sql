CREATE TABLE `written_answers` (
	`exercise_id` text PRIMARY KEY NOT NULL,
	`lesson_key` text NOT NULL,
	`prompt` text NOT NULL,
	`answer` text NOT NULL,
	`updated_at` integer NOT NULL
);
