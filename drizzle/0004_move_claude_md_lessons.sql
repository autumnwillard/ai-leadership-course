-- The two lessons on CLAUDE.md moved from U2 to U3. Keep the learner's progress and written answers with them.
UPDATE OR IGNORE `lesson_progress` SET `lesson_key` = 'u3-scaling-yourself/08-shorten-claude-md' WHERE `lesson_key` = 'u2-your-work-with-agents/08-shorten-claude-md';
--> statement-breakpoint
UPDATE OR IGNORE `lesson_progress` SET `lesson_key` = 'u3-scaling-yourself/09-share-claude-md' WHERE `lesson_key` = 'u2-your-work-with-agents/09-share-claude-md';
--> statement-breakpoint
UPDATE `written_answers` SET `lesson_key` = replace(`lesson_key`, 'u2-your-work-with-agents/', 'u3-scaling-yourself/') WHERE `lesson_key` IN ('u2-your-work-with-agents/08-shorten-claude-md', 'u2-your-work-with-agents/09-share-claude-md');
