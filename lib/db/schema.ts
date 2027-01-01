import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** One row per lesson the learner has opened. `lessonKey` is "<module>/<slug>". */
export const lessonProgress = sqliteTable("lesson_progress", {
  lessonKey: text("lesson_key").primaryKey(),
  status: text("status", { enum: ["started", "completed"] }).notNull(),
  step: integer("step").notNull().default(0),
  startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});

/**
 * Every answer to a check, quiz item, review card or capstone rubric row.
 * Quiz answers store `{ run, value, of }` in `answer`: `run` groups one pass through the quiz, and
 * `of` is how many questions it had.
 * Scenario runs store `{ run, picks, ending }`, one row per scenario objective (lib/scenarios.ts).
 * Diagnostic answers (U0) use the quiz shape with source "diagnostic" and no objective, so they
 * never count toward mastery.
 */
export const attempts = sqliteTable(
  "attempts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    itemId: text("item_id").notNull(),
    objectiveId: text("objective_id"),
    source: text("source", { enum: ["check", "predict", "quiz", "diagnostic", "lab", "review", "capstone", "scenario"] }).notNull(),
    correct: integer("correct", { mode: "boolean" }),
    confidence: text("confidence", { enum: ["guess", "unsure", "sure"] }),
    answer: text("answer", { mode: "json" }),
    at: integer("at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [
    // Latest answer per check item (restoring checks), and evidence per objective (mastery).
    index("attempts_item_at_idx").on(t.itemId, t.at),
    index("attempts_objective_idx").on(t.objectiveId),
  ],
);

export const mastery = sqliteTable("mastery", {
  objectiveId: text("objective_id").primaryKey(),
  level: integer("level").notNull().default(0), // 0 not started … 4 mastered
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

/**
 * Spaced-repetition cards, synced from `content/modules/<id>/cards.yaml` (lib/review.ts).
 * A sync overwrites the content fields (front, back, rubric, objective, lesson) and never
 * touches scheduling (`fsrs`, `due`). `fsrs` holds the ts-fsrs card state.
 */
export const cards = sqliteTable(
  "cards",
  {
    id: text("id").primaryKey(),
    /** Where the card is authored, e.g. "u1-agent-craft/cards.yaml". */
    source: text("source").notNull(),
    front: text("front").notNull(),
    back: text("back").notNull(),
    rubric: text("rubric", { mode: "json" }).$type<string[]>(),
    objectiveId: text("objective_id"),
    /** "<module>/<slug>": the card is eligible once this lesson is completed. */
    lessonKey: text("lesson_key"),
    /** Removed from content. Kept, with its schedule, in case it comes back. */
    retired: integer("retired", { mode: "boolean" }).notNull().default(false),
    /** When a confident-wrong answer on this card's objective pulled it forward (SPEC §4.3). */
    missedAt: integer("missed_at", { mode: "timestamp_ms" }),
    fsrs: text("fsrs", { mode: "json" }).notNull(),
    due: integer("due", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("cards_objective_idx").on(t.objectiveId)],
);

export const reviewLog = sqliteTable("review_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  cardId: text("card_id").notNull(),
  rating: integer("rating").notNull(),
  log: text("log", { mode: "json" }),
  at: integer("at", { mode: "timestamp_ms" }).notNull(),
});

/** Check-back answers after an agent lab. */
export const labReflections = sqliteTable("lab_reflections", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  labId: text("lab_id").notNull(),
  outcome: text("outcome", { enum: ["worked", "partly", "failed", "skipped"] }).notNull(),
  answers: text("answers", { mode: "json" }).notNull(),
  at: integer("at", { mode: "timestamp_ms" }).notNull(),
});

/**
 * What the learner wrote in a lesson's "write, then compare" exercise: one row per exercise,
 * updated in place. `prompt` is the question as it was when they last changed their answer, so
 * the answer still makes sense if the lesson changes or goes away.
 */
export const writtenAnswers = sqliteTable("written_answers", {
  /** The exercise's `id`, e.g. "p1-4.write-no". */
  exerciseId: text("exercise_id").primaryKey(),
  /** "<module>/<slug>" */
  lessonKey: text("lesson_key").notNull(),
  prompt: text("prompt").notNull(),
  answer: text("answer").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

/**
 * Answers to home's weekly question about the learner's job (lib/job.ts). The job itself is in
 * `settings` under `job`. `job` here is its text when they answered, so the log still makes sense
 * after they change it.
 */
export const jobCheckins = sqliteTable("job_checkins", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  job: text("job").notNull(),
  /** Whether they used AI for it that week. */
  used: integer("used", { mode: "boolean" }).notNull(),
  /** What they had to fix, if they said. */
  fixed: text("fixed"),
  at: integer("at", { mode: "timestamp_ms" }).notNull(),
});

/** Daily activity for the weekly-rhythm view. `date` is YYYY-MM-DD local. */
export const activity = sqliteTable("activity", {
  date: text("date").primaryKey(),
  seconds: real("seconds").notNull().default(0),
  items: integer("items").notNull().default(0),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }),
});
