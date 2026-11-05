"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { db, dbReady, schema } from "@/lib/db";
import { bumpActivity } from "@/lib/progress";
import { getDiagnostic, getQuiz } from "@/lib/content";
import { gradeQuestion, type QuizAnswer } from "@/lib/quiz";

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
  await bumpActivity();
  refresh();
  return { correct };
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
