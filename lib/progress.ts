import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db, dbReady, schema } from "./db";

/** Progress reads are per-request: opt out of prerendering, then make sure the DB is migrated. */
async function ready() {
  await connection();
  await dbReady();
}

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

export async function getLessonProgressMap() {
  await ready();
  const rows = await db.select().from(schema.lessonProgress);
  return Object.fromEntries(rows.map((r) => [r.lessonKey, r]));
}

export async function getLessonProgress(lessonKey: string) {
  await ready();
  const [row] = await db
    .select()
    .from(schema.lessonProgress)
    .where(eq(schema.lessonProgress.lessonKey, lessonKey));
  return row;
}

export async function getLastOpenedLesson() {
  await ready();
  const [row] = await db
    .select()
    .from(schema.lessonProgress)
    .orderBy(desc(schema.lessonProgress.startedAt))
    .limit(1);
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

export async function getRecentActivity(days = 7) {
  await ready();
  return db.select().from(schema.activity).orderBy(desc(schema.activity.date)).limit(days);
}

export async function bumpActivity(items = 1) {
  await db
    .insert(schema.activity)
    .values({ date: today(), items })
    .onConflictDoUpdate({
      target: schema.activity.date,
      set: { items: sql`${schema.activity.items} + ${items}` },
    });
}
