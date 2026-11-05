"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { db, dbReady, schema } from "@/lib/db";
import { bumpActivity } from "@/lib/progress";
import { getQuiz } from "@/lib/content";
import { gradeQuestion, type QuizAnswer } from "@/lib/quiz";
import { applyReview, noteConfidentMiss } from "@/lib/review";
import type { Grade } from "@/lib/srs";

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
  await dbReady();
  await db.insert(schema.attempts).values({
    itemId: q.id,
    objectiveId: q.objective,
    source: "quiz",
    correct,
    confidence: input.confidence,
    answer: { run: input.run, value: input.value },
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
