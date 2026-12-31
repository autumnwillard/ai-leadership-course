import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { and, count, eq, inArray } from "drizzle-orm";
import { connection } from "next/server";
import { db, dbReady, schema } from "./db";
import { getAllCards, getCourse, lessonKey } from "./content";
import {
  formatInterval,
  getScheduler,
  gradeCard,
  isConfidentMiss,
  newCardState,
  planSync,
  previewIntervals,
  pullForward,
  queueStats,
  reviewConfidence,
  reviveCard,
  selectDue,
  type CardContent,
  type Grade,
} from "./srs";

/** Review-queue reads are per-request: opt out of prerendering, then make sure the DB is migrated. */
async function ready() {
  await connection();
  await dbReady();
}

/** The card content from `content/modules/<id>/cards.yaml`, in the shape the `cards` table stores. */
async function cardContent(): Promise<CardContent[]> {
  return (await getAllCards()).map((c) => ({
    id: c.id,
    source: `${c.moduleId}/cards.yaml`,
    front: c.prompt,
    back: c.answer,
    rubric: c.rubric,
    objectiveId: c.objective,
    lessonKey: lessonKey(c.moduleId, c.lesson),
  }));
}

/**
 * Makes the `cards` table match `content/modules/<id>/cards.yaml`: inserts new cards, updates
 * edited ones and retires removed ones. Inserts are insert-or-ignore on the primary key, so two
 * syncs racing (e.g. two server instances in dev) can't duplicate or fail on a card.
 * Most callers want `ensureCardsSynced`, which skips the work when nothing changed.
 */
export async function syncCards(now = new Date(), content?: CardContent[]) {
  content ??= await cardContent();
  const stored = await db
    .select({
      id: schema.cards.id,
      source: schema.cards.source,
      front: schema.cards.front,
      back: schema.cards.back,
      rubric: schema.cards.rubric,
      objectiveId: schema.cards.objectiveId,
      lessonKey: schema.cards.lessonKey,
      retired: schema.cards.retired,
    })
    .from(schema.cards);
  const plan = planSync(
    content,
    stored.map((s) => ({ ...s, objectiveId: s.objectiveId ?? "", lessonKey: s.lessonKey ?? "" })),
  );
  if (plan.insert.length) {
    const s = await getScheduler();
    await db
      .insert(schema.cards)
      .values(plan.insert.map((c) => ({ ...c, fsrs: newCardState(s, c.id, now), due: now })))
      .onConflictDoNothing();
  }
  for (const c of plan.update) {
    const { id, ...fields } = c;
    await db.update(schema.cards).set({ ...fields, retired: false }).where(eq(schema.cards.id, id));
  }
  if (plan.retire.length) {
    await db.update(schema.cards).set({ retired: true }).where(inArray(schema.cards.id, plan.retire));
  }
}

/**
 * What this process last synced: a fingerprint of the card content and the table's row count
 * afterwards. Content only changes on an edit (a new `getAllCards` result), and only a sync
 * adds rows, so when both match there is nothing to do. The count catches the table being
 * emptied or trimmed behind the app's back (a DB reset, the e2e tests).
 */
let lastSync: { fingerprint: string; rows: number } | undefined;
/** Syncs run one at a time per process; concurrent callers wait for the one in flight. */
let syncing: Promise<void> = Promise.resolve();

const fingerprint = (content: CardContent[]) => createHash("sha1").update(JSON.stringify(content)).digest("hex");

async function countCards() {
  const [row] = await db.select({ n: count() }).from(schema.cards);
  return row?.n ?? 0;
}

/**
 * Brings the `cards` table up to date with the content, doing the full sync only when the
 * content changed since this process last synced, or the table lost rows. Otherwise it costs
 * one `count(*)`. Callers in one render share a single call (React `cache`).
 */
export const ensureCardsSynced = cache((): Promise<void> => {
  const run = syncing.then(async () => {
    const content = await cardContent();
    const fp = fingerprint(content);
    if (lastSync?.fingerprint === fp && lastSync.rows === (await countCards())) return;
    await syncCards(new Date(), content);
    lastSync = { fingerprint: fp, rows: await countCards() };
  });
  syncing = run.catch(() => {});
  return run;
});

async function completedLessons() {
  const rows = await db
    .select({ key: schema.lessonProgress.lessonKey })
    .from(schema.lessonProgress)
    .where(eq(schema.lessonProgress.status, "completed"));
  return new Set(rows.map((r) => r.key));
}

/** Cards due now, the next due time, and how many cards are unlocked at all. */
export const getReviewSummary = cache(async () => {
  await ready();
  await ensureCardsSynced();
  const now = new Date();
  const [rows, done] = await Promise.all([db.select().from(schema.cards), completedLessons()]);
  const due = selectDue(rows, done, now, Infinity);
  return {
    ...queueStats(rows, done, now),
    /** Lessons with a card due now (the home network marks them). */
    dueLessons: [...new Set(due.map((r) => r.lessonKey ?? ""))].filter(Boolean),
    /** The first few due cards in session order, for the home readout. */
    upNext: due.slice(0, 3).map((r) => ({ id: r.id, prompt: r.front, lessonKey: r.lessonKey ?? "", missed: r.missedAt !== null })),
  };
});

export type IntervalLabel = { short: string; long: string };
export type ReviewItem = {
  id: string;
  prompt: string;
  answer: string;
  rubric: string[];
  objectiveId: string;
  /** "U1.4 Check an agent's work in ten minutes" */
  from: string;
  missed: boolean;
  intervals: Record<Grade, IntervalLabel>;
};

const labels = (iv: Record<Grade, number>) =>
  Object.fromEntries(Object.entries(iv).map(([g, ms]) => [g, formatInterval(ms)])) as Record<Grade, IntervalLabel>;

/** This session's cards, in order, with the interval each grade would give. */
export async function getReviewQueue(): Promise<ReviewItem[]> {
  await ready();
  await ensureCardsSynced();
  const now = new Date();
  const [rows, done, course, s] = await Promise.all([
    db.select().from(schema.cards),
    completedLessons(),
    getCourse(),
    getScheduler(),
  ]);
  const lessonLabel = new Map<string, string>();
  for (const m of Object.values(course.moduleMap)) {
    m.lessons.forEach((l, i) => lessonLabel.set(lessonKey(m.id, l.slug), `${m.code}.${i + 1} ${l.title}`));
  }
  return selectDue(rows, done, now).map((r) => ({
    id: r.id,
    prompt: r.front,
    answer: r.back,
    rubric: r.rubric ?? [],
    objectiveId: r.objectiveId ?? "",
    from: lessonLabel.get(r.lessonKey ?? "") ?? "",
    missed: r.missedAt !== null,
    intervals: labels(previewIntervals(s, reviveCard(r.fsrs), now)),
  }));
}

/**
 * Applies a self-grade: FSRS reschedules the card, the review is logged, and it's recorded as
 * an attempt with source `review` so mastery sees it. Returns the new due time and the
 * intervals for grading the card again (the session repeats "Again" cards once).
 */
export async function applyReview(cardId: string, grade: Grade) {
  await dbReady();
  const now = new Date();
  const [row] = await db.select().from(schema.cards).where(eq(schema.cards.id, cardId));
  if (!row || row.retired) throw new Error(`Unknown review card ${cardId}`);
  const s = await getScheduler();
  const { card, revlog, correct } = gradeCard(s, reviveCard(row.fsrs), grade, now);
  await db
    .update(schema.cards)
    .set({ fsrs: card, due: card.dueAt, missedAt: null })
    .where(eq(schema.cards.id, cardId));
  await db.insert(schema.reviewLog).values({ cardId, rating: grade, log: revlog, at: now });
  await db.insert(schema.attempts).values({
    itemId: cardId,
    objectiveId: row.objectiveId,
    source: "review",
    correct,
    confidence: reviewConfidence(grade),
    answer: { grade },
    at: now,
  });
  return {
    due: card.dueAt.toISOString(),
    intervals: labels(previewIntervals(s, card, now)),
  };
}

/**
 * The confident-wrong coupling (SPEC §4.3; rule in lib/srs.ts): called by the check and quiz
 * actions after every graded answer. Does nothing unless the answer was wrong and marked
 * "Sure"; then that objective's cards become due now and show "Missed with confidence".
 */
export async function noteConfidentMiss(answer: {
  objectiveId?: string | null;
  correct: boolean | null;
  confidence?: string | null;
}) {
  if (!answer.objectiveId || !isConfidentMiss(answer)) return;
  await dbReady();
  await ensureCardsSynced();
  const now = new Date();
  const rows = await db
    .select({ id: schema.cards.id, due: schema.cards.due })
    .from(schema.cards)
    .where(and(eq(schema.cards.objectiveId, answer.objectiveId), eq(schema.cards.retired, false)));
  for (const r of rows) {
    await db.update(schema.cards).set(pullForward(r, now)).where(eq(schema.cards.id, r.id));
  }
}
