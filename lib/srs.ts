/**
 * Review queue scheduling (SPEC §4.4), pure and DB-free so it can be unit-tested.
 * lib/review.ts does the database work around these functions.
 *
 * - **FSRS** (ts-fsrs v6, FSRS-7 model with its default weights): 90% target retention,
 *   intervals capped at a year, no fuzz, and no short-term learning steps, so a "Good" on a
 *   new card means days, not minutes. "Again" comes back within seconds, so the session
 *   shows it once more at the end.
 * - **Grades → mastery:** a review is an attempt with source `review`. Good and Easy count as
 *   correct, Again and Hard as wrong. Easy is recorded as "sure"; the rest carry no
 *   confidence (mastery treats that as "unsure").
 * - **Confident-wrong rule** (SPEC §4.3): a graded check or quiz answer that is wrong *and*
 *   marked "Sure" makes every card on that objective due now (never later than it already
 *   was) and flags it "Missed with confidence" until it's next reviewed. The FSRS memory state
 *   is untouched: reviewing early is something FSRS already accounts for.
 * - **Eligibility:** a card can be reviewed once its lesson is completed. Retired cards
 *   (removed from content) never show.
 */
import { DefaultScheduler } from "ts-fsrs";

export const FSRS_CONFIG = {
  desiredRetention: 0.9,
  maximumInterval: 365,
  enableFuzz: false,
  enableShortTerm: false,
} as const;

const makeScheduler = () => DefaultScheduler({ ...FSRS_CONFIG });
export type Scheduler = Awaited<ReturnType<typeof makeScheduler>>;
export type FsrsCard = ReturnType<Scheduler["newCard"]>;

let scheduler: Promise<Scheduler> | undefined;
/** One scheduler per process; ts-fsrs builds it asynchronously. */
export const getScheduler = () => (scheduler ??= makeScheduler());

export type Grade = 1 | 2 | 3 | 4;
export const GRADES: { grade: Grade; label: "Again" | "Hard" | "Good" | "Easy" }[] = [
  { grade: 1, label: "Again" },
  { grade: 2, label: "Hard" },
  { grade: 3, label: "Good" },
  { grade: 4, label: "Easy" },
];

export const isCorrect = (grade: Grade) => grade >= 3;
export const reviewConfidence = (grade: Grade): "sure" | null => (grade === 4 ? "sure" : null);

/** At most this many cards per session, so a backlog doesn't become a wall. */
export const SESSION_SIZE = 20;

// --- FSRS state ------------------------------------------------------------------------------

export function newCardState(s: Scheduler, id: string, now: Date): FsrsCard {
  return s.newCard({ now, cardId: id });
}

/** The DB stores the card as JSON, so its dates come back as strings. */
export function reviveCard(json: unknown): FsrsCard {
  const c = json as FsrsCard & { dueAt: string | Date; lastReviewAt: string | Date | null };
  return { ...c, dueAt: new Date(c.dueAt), lastReviewAt: c.lastReviewAt ? new Date(c.lastReviewAt) : null };
}

export function gradeCard(s: Scheduler, card: FsrsCard, grade: Grade, now: Date) {
  const { card: next, revlog } = s.review({ card, grade, now });
  return { card: next, revlog, correct: isCorrect(grade) };
}

/** Milliseconds until the card would be due again, for each grade. */
export function previewIntervals(s: Scheduler, card: FsrsCard, now: Date): Record<Grade, number> {
  const out = {} as Record<Grade, number>;
  for (const p of s.preview({ card, now })) {
    out[p.grade as Grade] = Math.max(0, p.card.dueAt.getTime() - now.getTime());
  }
  return out;
}

// --- Display -----------------------------------------------------------------------------------

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/** An interval as a short label for a grade button ("4d") and a spoken one ("4 days"). */
export function formatInterval(ms: number): { short: string; long: string } {
  if (ms < 10 * MIN) return { short: "<10m", long: "under 10 minutes" };
  if (ms < HOUR) {
    const m = Math.round(ms / MIN);
    return { short: `${m}m`, long: plural(m, "minute") };
  }
  if (ms < DAY) {
    const h = Math.round(ms / HOUR);
    return { short: `${h}h`, long: plural(h, "hour") };
  }
  const d = Math.round(ms / DAY);
  if (d < 31) return { short: `${d}d`, long: plural(d, "day") };
  if (d < 365) {
    const mo = Math.round(d / 30.4);
    return { short: `${mo}mo`, long: plural(mo, "month") };
  }
  const y = Math.round((d / 365) * 10) / 10;
  return { short: `${y}y`, long: `${y} year${y === 1 ? "" : "s"}` };
}

const RELATIVE = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** When the next card is due, as a phrase: "in 5 minutes", "in 3 hours", "tomorrow", "in 4 days". */
export function formatDueIn(due: Date, now: Date = new Date()) {
  const ms = due.getTime() - now.getTime();
  if (ms < HOUR) return RELATIVE.format(Math.max(1, Math.round(ms / MIN)), "minute");
  if (ms < DAY) return RELATIVE.format(Math.round(ms / HOUR), "hour");
  return RELATIVE.format(Math.round(ms / DAY), "day");
}

// --- Queue -------------------------------------------------------------------------------------

export type QueueRow = {
  id: string;
  due: Date;
  lessonKey: string | null;
  retired: boolean;
  missedAt: Date | null;
};

export const isEligible = (row: QueueRow, completedLessons: Set<string>) =>
  !row.retired && row.lessonKey !== null && completedLessons.has(row.lessonKey);

/** Cards to review now: confident misses first, then the most overdue. */
export function selectDue<T extends QueueRow>(rows: T[], completedLessons: Set<string>, now: Date, limit = SESSION_SIZE): T[] {
  return rows
    .filter((r) => isEligible(r, completedLessons) && r.due.getTime() <= now.getTime())
    .sort(
      (a, b) =>
        Number(b.missedAt !== null) - Number(a.missedAt !== null) ||
        a.due.getTime() - b.due.getTime() ||
        a.id.localeCompare(b.id),
    )
    .slice(0, limit);
}

/** Due-now count and the next due time after now, over eligible cards. */
export function queueStats(rows: QueueRow[], completedLessons: Set<string>, now: Date) {
  let due = 0;
  let eligible = 0;
  let nextDue: Date | null = null;
  for (const r of rows) {
    if (!isEligible(r, completedLessons)) continue;
    eligible++;
    if (r.due.getTime() <= now.getTime()) due++;
    else if (!nextDue || r.due < nextDue) nextDue = r.due;
  }
  return { due, eligible, nextDue };
}

// --- Confident-wrong ---------------------------------------------------------------------------

export const isConfidentMiss = (a: { correct: boolean | null; confidence?: string | null }) =>
  a.correct === false && a.confidence === "sure";

/** The new schedule for a card whose objective was just missed with confidence. */
export function pullForward(card: { due: Date }, now: Date): { due: Date; missedAt: Date } {
  return { due: card.due.getTime() > now.getTime() ? now : card.due, missedAt: now };
}

// --- Sync from content -------------------------------------------------------------------------

/** The content-owned fields of a card row. A sync writes these and nothing else. */
export type CardContent = {
  id: string;
  source: string;
  front: string;
  back: string;
  rubric: string[];
  objectiveId: string;
  lessonKey: string;
};
export type StoredCard = Omit<CardContent, "rubric"> & { rubric: string[] | null; retired: boolean };

const sameContent = (a: CardContent, b: StoredCard) =>
  a.source === b.source &&
  a.front === b.front &&
  a.back === b.back &&
  a.objectiveId === b.objectiveId &&
  a.lessonKey === b.lessonKey &&
  JSON.stringify(a.rubric) === JSON.stringify(b.rubric ?? null);

/**
 * What to write so the table matches content. New ids are inserted (with a fresh schedule,
 * added by the caller), changed or returning cards get their content fields updated (their
 * schedule is kept), and ids no longer in content are retired, not deleted. Running it on an
 * already-synced table returns an empty plan.
 */
export function planSync(content: CardContent[], stored: StoredCard[]) {
  const byId = new Map(stored.map((s) => [s.id, s]));
  const ids = new Set(content.map((c) => c.id));
  const insert: CardContent[] = [];
  const update: CardContent[] = [];
  for (const c of content) {
    const s = byId.get(c.id);
    if (!s) insert.push(c);
    else if (s.retired || !sameContent(c, s)) update.push(c);
  }
  const retire = stored.filter((s) => !s.retired && !ids.has(s.id)).map((s) => s.id);
  return { insert, update, retire };
}
