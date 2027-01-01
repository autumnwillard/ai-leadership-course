"use server";

import { refresh } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, dbReady, schema } from "@/lib/db";
import { bumpActivity, getJob, getJobCheckins, getQuizState } from "@/lib/progress";
import { answeredLately, cleanFix, cleanJob } from "@/lib/job";
import { getDiagnostic, getQuiz, getWritingExercises } from "@/lib/content";
import { gradeQuestion, type QuizAnswer } from "@/lib/quiz";
import { isTrackChoice, type TrackChoice } from "@/lib/path";
import { getScenario } from "@/lib/scenario-loader";
import { replay, scoreRun } from "@/lib/scenarios";
import { applyReview, noteConfidentMiss } from "@/lib/review";
import type { Grade } from "@/lib/srs";
import { MAX_ANSWER } from "@/lib/written";

export async function saveLessonStep(lessonKey: string, step: number, completed: boolean) {
  await dbReady();
  const now = new Date();
  const [existing] = await db
    .select()
    .from(schema.lessonProgress)
    .where(eq(schema.lessonProgress.lessonKey, lessonKey));

  if (!existing) {
    await db.insert(schema.lessonProgress).values({
      lessonKey,
      step,
      status: completed ? "completed" : "started",
      startedAt: now,
      completedAt: completed ? now : null,
    });
  } else {
    const wasCompleted = existing.status === "completed";
    await db
      .update(schema.lessonProgress)
      .set({
        step: Math.max(step, existing.step),
        status: wasCompleted || completed ? "completed" : "started",
        completedAt: existing.completedAt ?? (completed ? now : null),
      })
      .where(eq(schema.lessonProgress.lessonKey, lessonKey));
  }
  if (completed) await bumpActivity();
  refresh();
}

/** Undoes "Mark complete". The furthest step reached is kept. */
export async function reopenLesson(lessonKey: string) {
  await dbReady();
  await db
    .update(schema.lessonProgress)
    .set({ status: "started", completedAt: null })
    .where(eq(schema.lessonProgress.lessonKey, lessonKey));
  refresh();
}

export async function recordAttempt(input: {
  itemId: string;
  objectiveId?: string;
  source: "check" | "predict";
  correct: boolean | null;
  confidence?: "guess" | "unsure" | "sure";
  answer: unknown;
}) {
  await dbReady();
  await db.insert(schema.attempts).values({ ...input, at: new Date() });
  await noteConfidentMiss(input); // wrong + "Sure" pulls that objective's review cards forward
  await bumpActivity();
  refresh();
}

/** Grades one quiz answer on the server (content is the source of truth) and records it. */
export async function recordQuizAnswer(input: {
  moduleId: string;
  questionId: string;
  /** Groups the answers from one pass through the quiz. */
  run: string;
  value: QuizAnswer;
  confidence: "guess" | "unsure" | "sure";
}) {
  const quiz = await getQuiz(input.moduleId);
  const q = quiz?.questions.find((x) => x.id === input.questionId);
  if (!q) throw new Error(`Unknown quiz question ${input.moduleId}/${input.questionId}`);
  const correct = gradeQuestion(q, input.value);
  const of = (await getQuizState(input.moduleId))?.questions.length;
  await db.insert(schema.attempts).values({
    itemId: q.id,
    objectiveId: q.objective,
    source: "quiz",
    correct,
    confidence: input.confidence,
    answer: { run: input.run, value: input.value, of },
    at: new Date(),
  });
  await noteConfidentMiss({ objectiveId: q.objective, correct, confidence: input.confidence });
  await bumpActivity();
  refresh();
  return { correct };
}

/** Self-grade for a review card: FSRS reschedules it, and it counts as a `review` attempt. */
export async function gradeReview(input: { cardId: string; grade: Grade }) {
  if (![1, 2, 3, 4].includes(input.grade)) throw new Error(`Invalid grade ${input.grade}`);
  const result = await applyReview(input.cardId, input.grade);
  await bumpActivity();
  refresh();
  return result;
}

/** Grades one U0 diagnostic answer and records it as source "diagnostic", which mastery ignores. */
export async function recordDiagnosticAnswer(input: {
  questionId: string;
  run: string;
  value: QuizAnswer;
  confidence: "guess" | "unsure" | "sure";
}) {
  const q = (await getDiagnostic())?.questions.find((x) => x.id === input.questionId);
  if (!q) throw new Error(`Unknown diagnostic question ${input.questionId}`);
  const correct = gradeQuestion(q, input.value);
  await dbReady();
  await db.insert(schema.attempts).values({
    itemId: q.id,
    source: "diagnostic",
    correct,
    confidence: input.confidence,
    answer: { run: input.run, value: input.value },
    at: new Date(),
  });
  await bumpActivity();
  refresh();
  return { correct };
}

export async function saveLabReflection(input: {
  labId: string;
  outcome: "worked" | "partly" | "failed" | "skipped";
  answers: Record<string, string>;
}) {
  await dbReady();
  await db.insert(schema.labReflections).values({ ...input, at: new Date() });
  await bumpActivity();
  refresh();
}

/** Saves which role track counts as core for this learner. */
export async function saveTrack(track: TrackChoice) {
  if (!isTrackChoice(track)) throw new Error(`Unknown track ${track}`);
  await dbReady();
  await db.insert(schema.settings).values({ key: "track", value: track }).onConflictDoUpdate({ target: schema.settings.key, set: { value: track } });
  refresh();
}

/** Saves where the learner is in a scenario so it can be resumed. An empty path restarts it. */
export async function saveScenarioProgress(input: { scenarioId: string; run: string; picks: string[] }) {
  const { scenario } = await getScenario(input.scenarioId);
  const picks = replay(scenario, input.picks).picks;
  await dbReady();
  const key = `scenario:${scenario.id}`;
  const value = { run: input.run, picks };
  await db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } });
}

/**
 * Scores a finished scenario run on the server (content is the source of truth) and records
 * one attempt per scenario objective (rule: `scoreRun` in lib/scenarios.ts).
 */
export async function finishScenario(input: { scenarioId: string; run: string; picks: string[] }) {
  const { scenario } = await getScenario(input.scenarioId);
  const score = scoreRun(scenario, input.picks);
  if (!score) throw new Error(`Scenario ${input.scenarioId}: the path doesn't reach an ending`);
  await saveScenarioProgress(input);
  // One record per run, even if the finish is sent twice.
  const prior = await db
    .select({ answer: schema.attempts.answer })
    .from(schema.attempts)
    .where(and(eq(schema.attempts.itemId, scenario.id), eq(schema.attempts.source, "scenario")));
  if (prior.some((r) => (r.answer as { run?: string } | null)?.run === input.run)) return score;
  const at = new Date();
  await db.insert(schema.attempts).values(
    score.objectives.map((o) => ({
      itemId: scenario.id,
      objectiveId: o.objective,
      source: "scenario" as const,
      correct: o.correct,
      answer: { run: input.run, picks: input.picks, ending: score.ending },
      at,
    })),
  );
  await bumpActivity();
  refresh();
  return score;
}

/**
 * Saves what the learner wrote in a "write, then compare" exercise, replacing what was there.
 * An emptied box removes the row. It doesn't `refresh()`: this runs while they type, and the
 * lesson already shows the text. `at` is when it was saved.
 */
export async function saveWrittenAnswer(input: { id: string; text: string }): Promise<{ ok: true; at: number } | { ok: false }> {
  const { id, text } = input;
  if (typeof id !== "string" || typeof text !== "string" || text.length > MAX_ANSWER) return { ok: false };
  const exercise = (await getWritingExercises()).find((e) => e.id === id);
  if (!exercise) return { ok: false };
  await dbReady();
  const updatedAt = new Date();
  if (!text.trim()) {
    await db.delete(schema.writtenAnswers).where(eq(schema.writtenAnswers.exerciseId, id));
  } else {
    const row = { lessonKey: exercise.lessonKey, prompt: exercise.prompt, answer: text, updatedAt };
    await db
      .insert(schema.writtenAnswers)
      .values({ exerciseId: id, ...row })
      .onConflictDoUpdate({ target: schema.writtenAnswers.exerciseId, set: row });
  }
  return { ok: true, at: updatedAt.getTime() };
}

/** Deletes one written answer for good. Works for exercises that are no longer in the course. */
export async function deleteWrittenAnswer(id: string) {
  if (typeof id !== "string") throw new Error("Invalid exercise id");
  await dbReady();
  await db.delete(schema.writtenAnswers).where(eq(schema.writtenAnswers.exerciseId, id));
  refresh();
  return { at: Date.now() };
}

const setSetting = (key: string, value: unknown) =>
  db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } });

/** Saves the job they do every week. Saving the same text again doesn't restart the weekly question. */
export async function saveJob(input: string) {
  const text = cleanJob(input);
  if (!text) throw new Error("Invalid job");
  await dbReady();
  if ((await getJob())?.text !== text) await setSetting("job", { text, since: Date.now() });
  refresh();
}

/** Forgets the job. What they've answered about it stays on /answers, and home doesn't offer to pick another. */
export async function removeJob() {
  await dbReady();
  await setSetting("job-offer", "dismissed");
  await db.delete(schema.settings).where(eq(schema.settings.key, "job"));
  refresh();
}

/** Hides home's offer to pick a job, for good. */
export async function dismissJobOffer() {
  await dbReady();
  await setSetting("job-offer", "dismissed");
  refresh();
}

/**
 * Records this week's answer about their job. A second answer in the same week (another tab)
 * replaces the first one. Returns the answer's id, for `saveJobFix`.
 */
export async function answerJob(used: boolean) {
  if (typeof used !== "boolean") throw new Error("Invalid answer");
  const [job, [last]] = await Promise.all([getJob(), getJobCheckins()]);
  if (!job) throw new Error("No job to answer about");
  const at = new Date();
  let id: number;
  if (last && answeredLately(last.at, at)) {
    id = last.id;
    await db
      .update(schema.jobCheckins)
      .set({ used, fixed: used ? last.fixed : null })
      .where(eq(schema.jobCheckins.id, id));
  } else {
    [{ id }] = await db.insert(schema.jobCheckins).values({ job: job.text, used, at }).returning({ id: schema.jobCheckins.id });
  }
  if (used && !(last?.id === id && last.used)) await bumpActivity();
  refresh();
  return { id };
}

/** Adds what they had to fix to an answer of yes. */
export async function saveJobFix(input: { id: number; fixed: string }) {
  const fixed = cleanFix(input.fixed);
  if (!Number.isInteger(input.id) || !fixed) throw new Error("Invalid note");
  await dbReady();
  await db
    .update(schema.jobCheckins)
    .set({ fixed })
    .where(and(eq(schema.jobCheckins.id, input.id), eq(schema.jobCheckins.used, true)));
  refresh();
}

/** Deletes one answer about their job for good. */
export async function deleteJobCheckin(id: number) {
  if (!Number.isInteger(id)) throw new Error("Invalid answer id");
  await dbReady();
  await db.delete(schema.jobCheckins).where(eq(schema.jobCheckins.id, id));
  refresh();
}
