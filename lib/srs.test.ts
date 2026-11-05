import { describe, expect, it } from "vitest";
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
  reviveCard,
  selectDue,
  type CardContent,
  type QueueRow,
  type StoredCard,
} from "./srs";

const T0 = new Date("2026-11-05T09:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const at = (days: number) => new Date(T0.getTime() + days * DAY);

describe("FSRS scheduling", () => {
  it("schedules a new card: Again within the session, Good in days, Easy in weeks", async () => {
    const s = await getScheduler();
    const card = newCardState(s, "c1", T0);
    expect(card.dueAt).toEqual(T0);
    const iv = previewIntervals(s, card, T0);
    expect(iv[1]).toBeLessThan(10 * 60_000);
    expect(iv[2]).toBeLessThan(DAY);
    expect(iv[3]).toBeGreaterThanOrEqual(DAY);
    expect(iv[4]).toBeGreaterThan(iv[3]);
    expect(iv[4]).toBeLessThanOrEqual(365 * DAY);
  });

  it("grows the interval with each successful review, and survives a JSON round trip", async () => {
    const s = await getScheduler();
    let card = newCardState(s, "c1", T0);
    let now = T0;
    let last = 0;
    for (let i = 0; i < 4; i++) {
      const r = gradeCard(s, card, 3, now);
      expect(r.correct).toBe(true);
      const interval = r.card.dueAt.getTime() - now.getTime();
      expect(interval).toBeGreaterThan(last);
      last = interval;
      card = reviveCard(JSON.parse(JSON.stringify(r.card)));
      now = card.dueAt;
    }
    expect(card.reps).toBe(4);
  });

  it("counts Again and Hard as wrong, Good and Easy as right", async () => {
    const s = await getScheduler();
    const card = newCardState(s, "c1", T0);
    expect([1, 2, 3, 4].map((g) => gradeCard(s, card, g as 1 | 2 | 3 | 4, T0).correct)).toEqual([false, false, true, true]);
  });
});

describe("formatInterval", () => {
  it.each([
    [3_000, "<10m", "under 10 minutes"],
    [30 * 60_000, "30m", "30 minutes"],
    [14 * 3_600_000, "14h", "14 hours"],
    [1 * DAY, "1d", "1 day"],
    [4.7 * DAY, "5d", "5 days"],
    [60 * DAY, "2mo", "2 months"],
    [365 * DAY, "1y", "1 year"],
  ])("%d ms → %s", (ms, short, long) => {
    expect(formatInterval(ms)).toEqual({ short, long });
  });
});

describe("queue", () => {
  const row = (id: string, dueDays: number, extra: Partial<QueueRow> = {}): QueueRow => ({
    id,
    due: at(dueDays),
    lessonKey: "m/l1",
    retired: false,
    missedAt: null,
    ...extra,
  });
  const done = new Set(["m/l1"]);

  it("only includes cards whose lesson is completed, that are due and not retired", () => {
    const rows = [
      row("a", -1),
      row("b", 1),
      row("c", -1, { lessonKey: "m/l2" }),
      row("d", -1, { retired: true }),
      row("e", 0),
    ];
    expect(selectDue(rows, done, T0).map((r) => r.id)).toEqual(["a", "e"]);
    expect(queueStats(rows, done, T0)).toEqual({ due: 2, eligible: 3, nextDue: at(1) });
  });

  it("puts confident misses first, then the most overdue, and caps the session", () => {
    const rows = [row("a", -1), row("b", -5), row("c", 0, { missedAt: T0 })];
    expect(selectDue(rows, done, T0).map((r) => r.id)).toEqual(["c", "b", "a"]);
    expect(selectDue(rows, done, T0, 2)).toHaveLength(2);
  });
});

describe("confident-wrong rule", () => {
  it("applies only to wrong answers marked Sure", () => {
    expect(isConfidentMiss({ correct: false, confidence: "sure" })).toBe(true);
    expect(isConfidentMiss({ correct: false, confidence: "unsure" })).toBe(false);
    expect(isConfidentMiss({ correct: true, confidence: "sure" })).toBe(false);
    expect(isConfidentMiss({ correct: null, confidence: "sure" })).toBe(false);
  });

  it("makes a future card due now, and never pushes an overdue card later", () => {
    expect(pullForward({ due: at(10) }, T0)).toEqual({ due: T0, missedAt: T0 });
    expect(pullForward({ due: at(-2) }, T0)).toEqual({ due: at(-2), missedAt: T0 });
  });
});

describe("planSync", () => {
  const card = (id: string, front = "Q"): CardContent => ({
    id,
    source: "m/cards.yaml",
    front,
    back: "A",
    rubric: ["r1"],
    objectiveId: "o1",
    lessonKey: "m/l1",
  });
  const stored = (c: CardContent, retired = false): StoredCard => ({ ...c, retired });

  it("inserts new cards, updates edited ones, retires removed ones", () => {
    const plan = planSync([card("a", "edited"), card("b")], [stored(card("a")), stored(card("gone"))]);
    expect(plan.insert.map((c) => c.id)).toEqual(["b"]);
    expect(plan.update).toEqual([card("a", "edited")]);
    expect(plan.retire).toEqual(["gone"]);
  });

  it("is idempotent: a synced table needs no writes", () => {
    const content = [card("a"), card("b")];
    expect(planSync(content, content.map((c) => stored(c)))).toEqual({ insert: [], update: [], retire: [] });
  });

  it("brings back a retired card with its content, and leaves retired cards retired", () => {
    expect(planSync([card("a")], [stored(card("a"), true)]).update).toEqual([card("a")]);
    expect(planSync([], [stored(card("a"), true)]).retire).toEqual([]);
  });

  it("notices rubric, objective and lesson changes", () => {
    const base = stored(card("a"));
    expect(planSync([{ ...card("a"), rubric: ["r1", "r2"] }], [base]).update).toHaveLength(1);
    expect(planSync([{ ...card("a"), objectiveId: "o2" }], [base]).update).toHaveLength(1);
    expect(planSync([{ ...card("a"), lessonKey: "m/l2" }], [base]).update).toHaveLength(1);
  });
});
