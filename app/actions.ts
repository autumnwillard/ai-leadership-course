"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { db, dbReady, schema } from "@/lib/db";
import { bumpActivity } from "@/lib/progress";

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
