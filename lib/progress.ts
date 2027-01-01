import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db, dbReady, schema } from "./db";
import { getAllLabs, getCourse, getDiagnostic, getDiagnosticModules, getOutline, getQuiz } from "./content";
import { inTrack, isTrackChoice, quizQuestions, type TrackChoice } from "./path";
import { quizStanding } from "./quiz";
import { computeMastery, labEvidence, type Evidence, type MasteryResult } from "./mastery";
import { isSavedJob, type SavedJob } from "./job";
import { suggestModules, type DiagnosticAnswer, type Suggestion } from "./diagnostic";

/** Progress reads are per-request: opt out of prerendering, then make sure the DB is migrated. */
async function ready() {
  await connection();
  await dbReady();
}

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

/** Every lesson's progress by lesson key. Cached per request: the course map reads it once per module. */
export const getLessonProgressMap = cache(async () => {
  await ready();
  const rows = await db.select().from(schema.lessonProgress);
  return Object.fromEntries(rows.map((r) => [r.lessonKey, r]));
});

export async function getLessonProgress(lessonKey: string) {
  await ready();
  const [row] = await db
    .select()
    .from(schema.lessonProgress)
    .where(eq(schema.lessonProgress.lessonKey, lessonKey));
  return row;
}

export async function getLabReflections(labId: string) {
  await ready();
  return db
    .select()
    .from(schema.labReflections)
    .where(eq(schema.labReflections.labId, labId))
    .orderBy(desc(schema.labReflections.at));
}

export async function getCompletedLabIds() {
  await ready();
  const rows = await db
    .selectDistinct({ labId: schema.labReflections.labId })
    .from(schema.labReflections);
  return new Set(rows.map((r) => r.labId));
}

/** Each reflected lab's latest check-back outcome, by lab id (the /labs index). */
export async function getLabOutcomes() {
  await ready();
  const rows = await db
    .select({ labId: schema.labReflections.labId, outcome: schema.labReflections.outcome })
    .from(schema.labReflections)
    .orderBy(asc(schema.labReflections.at));
  return new Map(rows.map((r) => [r.labId, r.outcome])); // later rows win
}

export async function getRecentActivity(days = 7) {
  await ready();
  return db.select().from(schema.activity).orderBy(desc(schema.activity.date)).limit(days);
}

export type SavedAttempt = {
  answer: unknown;
  correct: boolean | null;
  confidence: "guess" | "unsure" | "sure" | null;
  at: Date;
};

/** The most recent answer for each of the given check/predict items. */
export async function getLatestAttempts(itemIds: string[]): Promise<Record<string, SavedAttempt>> {
  await ready();
  if (!itemIds.length) return {};
  const rows = await db
    .select()
    .from(schema.attempts)
    .where(and(inArray(schema.attempts.itemId, itemIds), inArray(schema.attempts.source, ["check", "predict"])))
    .orderBy(asc(schema.attempts.at), asc(schema.attempts.id));
  const latest: Record<string, SavedAttempt> = {};
  for (const r of rows) {
    latest[r.itemId] = { answer: r.answer, correct: r.correct, confidence: r.confidence, at: r.at };
  }
  return latest;
}

/** What a page read from the saved answers, and when, so a newer save in the browser wins over it. */
export type WrittenRead = { readAt: number; answers: Record<string, string> };

/** The saved answer to each of the given "write, then compare" exercises. */
export async function getWrittenAnswers(exerciseIds: string[]): Promise<WrittenRead> {
  await ready();
  const readAt = Date.now();
  if (!exerciseIds.length) return { readAt, answers: {} };
  const rows = await db.select().from(schema.writtenAnswers).where(inArray(schema.writtenAnswers.exerciseId, exerciseIds));
  return { readAt, answers: Object.fromEntries(rows.map((r) => [r.exerciseId, r.answer])) };
}

/** Everything the learner has written. */
export const getAllWrittenAnswers = cache(async () => {
  await ready();
  const readAt = Date.now();
  return { readAt, rows: await db.select().from(schema.writtenAnswers).orderBy(asc(schema.writtenAnswers.updatedAt)) };
});

/**
 * Mastery for every objective in the course, computed from the attempt log on read (see
 * lib/mastery.ts for why). Lab check-backs count toward the objectives their lesson lists.
 */
export async function getMasteryMap(at?: Date): Promise<Record<string, MasteryResult>> {
  await ready(); // before reading the clock, so it isn't read during prerendering
  const now = at ?? new Date();
  const [course, labs, rows, reflections] = await Promise.all([
    getCourse(),
    getAllLabs(),
    db
      .select()
      .from(schema.attempts)
      .where(
        and(
          isNotNull(schema.attempts.objectiveId),
          isNotNull(schema.attempts.correct),
          inArray(schema.attempts.source, ["check", "quiz", "review", "scenario"]),
        ),
      ),
    db.select().from(schema.labReflections),
  ]);

  const evidence: Record<string, Evidence[]> = {};
  const add = (objective: string, e: Evidence) => (evidence[objective] ??= []).push(e);
  for (const r of rows) {
    add(r.objectiveId!, {
      at: r.at,
      correct: r.correct!,
      confidence: r.confidence,
      source: r.source as Evidence["source"],
    });
  }
  const labObjectives = new Map(labs.map((l) => [l.lab.id, l.lesson.objectives]));
  for (const r of reflections) {
    const e = labEvidence(r.outcome, r.at);
    if (e) for (const o of labObjectives.get(r.labId) ?? []) add(o, e);
  }

  const out: Record<string, MasteryResult> = {};
  for (const m of Object.values(course.moduleMap)) {
    for (const o of m.objectives) out[o.id] = computeMastery(evidence[o.id] ?? [], now);
  }
  return out;
}

export type QuizRunSummary = {
  run: string;
  correct: number;
  answered: number;
  /** How many questions the quiz had in this run. Missing on runs from before quizzes could vary. */
  of?: number;
  at: Date;
};

/** Past runs through a quiz, most recent first, from attempts tagged with a run id. */
export async function getQuizRuns(questionIds: string[]): Promise<QuizRunSummary[]> {
  await ready();
  if (!questionIds.length) return [];
  const rows = await db
    .select()
    .from(schema.attempts)
    .where(and(eq(schema.attempts.source, "quiz"), inArray(schema.attempts.itemId, questionIds)));
  const runs = new Map<string, QuizRunSummary>();
  for (const r of rows) {
    const { run, of } = (r.answer ?? {}) as { run?: string; of?: number };
    if (!run) continue;
    const s = runs.get(run) ?? { run, of, correct: 0, answered: 0, at: r.at };
    s.answered++;
    if (r.correct) s.correct++;
    if (r.at > s.at) s.at = r.at;
    runs.set(run, s);
  }
  return [...runs.values()].sort((a, b) => b.at.getTime() - a.at.getTime());
}

/**
 * A module's quiz for this learner: the questions they're asked (lib/path.ts), their last and
 * best finished runs, and whether any of those passed (lib/quiz.ts). A pass stands after a worse
 * retake, and when finishing a deeper lesson adds questions.
 */
export const getQuizState = cache(async (moduleId: string) => {
  const quiz = await getQuiz(moduleId);
  if (!quiz) return undefined;
  const [outline, progress, runs] = await Promise.all([getOutline(), getLessonProgressMap(), getQuizRuns(quiz.questions.map((q) => q.id))]);
  const questions = quizQuestions(quiz.questions, outline.filter((l) => l.module.id === moduleId), progress);
  const finished = runs.filter((r) => r.answered >= (r.of ?? quiz.questions.length)).map((r) => ({ correct: r.correct, total: r.answered }));
  return { quiz, questions, ...quizStanding(finished, quiz.pass) };
});

export type DiagnosticResult = {
  at: Date;
  correct: number;
  total: number;
  /** Three modules at most, in course order. */
  suggestions: Suggestion[];
};

/**
 * The suggestions from the latest complete diagnostic run, or undefined if there is none.
 * Stored as the attempt log itself (source "diagnostic") and recomputed on read, like mastery,
 * so a content change to `informs` applies to past runs. Cached per request: the course map
 * asks once per module.
 */
export const getDiagnosticResult = cache(async (): Promise<DiagnosticResult | undefined> => {
  await ready();
  const [diagnostic, modules, track] = await Promise.all([getDiagnostic(), getDiagnosticModules(), getTrack()]);
  if (!diagnostic) return undefined;
  const ids = diagnostic.questions.map((q) => q.id);
  const rows = await db
    .select()
    .from(schema.attempts)
    .where(and(eq(schema.attempts.source, "diagnostic"), inArray(schema.attempts.itemId, ids)))
    .orderBy(asc(schema.attempts.at), asc(schema.attempts.id));

  const runs = new Map<string, { at: Date; answers: Record<string, DiagnosticAnswer> }>();
  for (const r of rows) {
    const run = (r.answer as { run?: string } | null)?.run;
    if (!run) continue;
    const s = runs.get(run) ?? { at: r.at, answers: {} };
    s.answers[r.itemId] = { correct: !!r.correct, confidence: r.confidence };
    if (r.at > s.at) s.at = r.at;
    runs.set(run, s);
  }
  const latest = [...runs.values()]
    .filter((s) => ids.every((id) => s.answers[id]))
    .sort((a, b) => b.at.getTime() - a.at.getTime())[0];
  if (!latest) return undefined;

  return {
    at: latest.at,
    correct: Object.values(latest.answers).filter((a) => a.correct).length,
    total: ids.length,
    suggestions: suggestModules(diagnostic.questions, latest.answers, inTrack(modules, track)),
  };
});

export async function bumpActivity(items = 1) {
  await db
    .insert(schema.activity)
    .values({ date: today(), items })
    .onConflictDoUpdate({
      target: schema.activity.date,
      set: { items: sql`${schema.activity.items} + ${items}` },
    });
}

export type ScenarioProgress = { run: string; picks: string[] };

/** Where the learner is in a scenario (`settings` key `scenario:<id>`), for resuming. */
export async function getScenarioProgress(id: string): Promise<ScenarioProgress | null> {
  await ready();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, `scenario:${id}`));
  const v = row?.value as Partial<ScenarioProgress> | undefined;
  return v && typeof v.run === "string" && Array.isArray(v.picks) ? { run: v.run, picks: v.picks.map(String) } : null;
}

/** The role track the learner chose (`settings` key `track`), or null before they have. Cached per request. */
export const getTrack = cache(async (): Promise<TrackChoice | null> => {
  await ready();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "track"));
  return isTrackChoice(row?.value) ? row.value : null;
});

/** The job they do every week (`settings` key `job`), or null. Cached per request. */
export const getJob = cache(async (): Promise<SavedJob | null> => {
  await ready();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "job"));
  return isSavedJob(row?.value) ? row.value : null;
});

/** Whether home may offer to pick a job (`settings` key `job-offer`; see `showOffer` in lib/job.ts). */
export async function getJobOffer() {
  await ready();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "job-offer"));
  return row?.value ?? null;
}

/** Every answer to home's weekly question, newest first. Cached per request. */
export const getJobCheckins = cache(async () => {
  await ready();
  return db.select().from(schema.jobCheckins).orderBy(desc(schema.jobCheckins.at), desc(schema.jobCheckins.id));
});
