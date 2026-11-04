import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** One row per lesson the learner has opened. `lessonKey` is "<module>/<slug>". */
export const lessonProgress = sqliteTable("lesson_progress", {
  lessonKey: text("lesson_key").primaryKey(),
  status: text("status", { enum: ["started", "completed"] }).notNull(),
  step: integer("step").notNull().default(0),
  startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});

/** Every answer to a check, quiz item or capstone rubric row. */
export const attempts = sqliteTable("attempts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  itemId: text("item_id").notNull(),
  objectiveId: text("objective_id"),
  source: text("source", { enum: ["check", "predict", "quiz", "lab", "capstone"] }).notNull(),
  correct: integer("correct", { mode: "boolean" }),
  confidence: text("confidence", { enum: ["guess", "unsure", "sure"] }),
  answer: text("answer", { mode: "json" }),
  at: integer("at", { mode: "timestamp_ms" }).notNull(),
});

export const mastery = sqliteTable("mastery", {
  objectiveId: text("objective_id").primaryKey(),
  level: integer("level").notNull().default(0), // 0 not started … 4 mastered
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

/** Spaced-repetition cards; `fsrs` holds the ts-fsrs Card state. */
export const cards = sqliteTable("cards", {
  id: text("id").primaryKey(),
  source: text("source").notNull(),
  front: text("front").notNull(),
  back: text("back").notNull(),
  fsrs: text("fsrs", { mode: "json" }).notNull(),
  due: integer("due", { mode: "timestamp_ms" }).notNull(),
});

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
