import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { canRead, EMPTY_DESK, hoursLeft, onDesk, readDoc, togglePin, type DeskState } from "./desk-model";
import { add, DAYS, daysOf, DOCS, hearing, HOURS, KINDS, LESSONS, MARKS, MEASURES, missing, month, MOVES, movesFor, NO_PLAN, NO_PROOF, NOW, PLAN, POINTS, review, rescore, REVISIT, ROOM, TEXTS, toggleMove, TRIES, type KindId, type Measure, type MoveId } from "./mostly-model";

const facts = parse(readFileSync("content/data/larkspur.yaml", "utf8")).suggested_replies;
const kinds = Object.keys(KINDS) as KindId[];
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const read = (...ids: string[]) => ids.reduce((s, id) => readDoc(DOCS, HOURS, s, id), EMPTY_DESK).read;
const allFindings = DOCS.flatMap((d) => d.findings.map((f) => f.id));

/** Every set of changes that fits in the ten days. */
const PLANS: MoveId[][] = [];
for (let mask = 1; mask < 1 << MOVES.length; mask++) {
  const moves = MOVES.filter((_, i) => mask & (1 << i)).map((m) => m.id);
  if (daysOf(moves) <= DAYS && (!moves.includes("off") || moves.length === 1)) PLANS.push(moves);
}
/** Every set of documents that eight hours allow. */
const DAYSOUT = new Map<string, string[]>();
(function go(r: string[]) {
  const key = [...r].sort().join();
  if (DAYSOUT.has(key)) return;
  DAYSOUT.set(key, r);
  for (const d of onDesk(DOCS, r)) if (!r.includes(d.id) && canRead(DOCS, HOURS, r, d.id)) go([...r, d.id]);
})([]);

describe("the numbers", () => {
  test("fit Larkspur's fact sheet", () => {
    expect([NOW.bill, PLAN, NOW.score]).toEqual([facts.bill, facts.planned_bill, facts.score]);
    expect(sum(Object.values(TEXTS))).toBe(facts.texts_a_month);
  });
  test("the bill is three times the plan, and the parts are the ones on the invoice", () => {
    expect(NOW.bill).toBe(PLAN * 3);
    expect(Object.values(NOW.parts).map(Math.round)).toEqual([6000, 2400, 2400, 7200]);
  });
  test("the list by customer adds up to the same bill", () => {
    // Brightpath has a tenth of the texts, half of the rewrites, and the other 39 have the same again.
    const share = (18000 - 7200) / 10 + 7200 / 2;
    expect(share).toBe(4680);
    expect(share / 39).toBe(120);
    expect((18000 - 2 * share) / 960).toBe(9);
    expect(1 + 39 + 960).toBe(facts.customers);
  });
  test("the 1,000 marks make 91%, and marking the health replies properly still does", () => {
    expect(rescore([])).toEqual({ passed: 910, marked: 1000 });
    expect(rescore(["health"])).toEqual({ passed: 906, marked: 1000 });
    expect(rescore(["several"])).toEqual({ passed: 952, marked: 1000 });
    expect(rescore(["thanks"])).toEqual({ passed: 514, marked: 600 });
    // 100 texts a month for every reply that was marked.
    expect(kinds.map((k) => add([MARKS[k].one, MARKS[k].several])[1] * 100)).toEqual([TEXTS.thanks, TEXTS.hours, TEXTS.moveOne + TEXTS.moveSeveral, TEXTS.health]);
  });
  test("ten tries cost $1.64", () => expect(sum(TRIES)).toBeCloseTo(1.64));
});

describe("the desk", () => {
  test("there's time for about half of it, and never for everything", () => {
    expect(sum(DOCS.map((d) => d.hours))).toBe(14);
    expect([...DAYSOUT.values()].every((r) => r.length < DOCS.length && hoursLeft(DOCS, HOURS, r) >= 0)).toBe(true);
  });
  test("leads turn up only after the document that points to them", () => {
    expect(onDesk(DOCS, []).map((d) => d.id)).not.toContain("health");
    expect(readDoc(DOCS, HOURS, EMPTY_DESK, "health")).toBe(EMPTY_DESK);
    expect(read("marks", "health")).toEqual(["marks", "health"]);
    expect(onDesk(DOCS, ["complaints"]).map((d) => d.id)).toContain("follow");
  });
  test("the board holds six, and only what you've read", () => {
    const s: DeskState = { read: read("bill", "invoice", "complaints"), pins: [] };
    expect(togglePin(DOCS, ROOM, s, "advice")).toBe(s);
    const full = ["big", "forty", "rewrites", "thanks", "history", "love"].reduce((a, f) => togglePin(DOCS, ROOM, a, f), s);
    expect(full.pins).toHaveLength(6);
    expect(togglePin(DOCS, ROOM, full, "quicker")).toBe(full);
    expect(togglePin(DOCS, ROOM, full, "big").pins).toHaveLength(5);
  });
});

describe("Gwen's questions", () => {
  const ok = (money: string | null, why: string | null, harm: string | null) => hearing({ money, why, harm }, allFindings).map((a) => a.ok);
  test("the obvious culprits don't hold up", () => {
    expect(ok("big", "worse", "wrongtime")).toEqual([false, false, false]);
    expect(ok("rewrites", "nobody", "advice")).toEqual([true, true, true]);
    expect(ok("forty", "ten", "sixty")).toEqual([true, false, false]);
  });
  test("one finding each for why and harm, and every other one gets an answer", () => {
    for (const p of Object.keys(POINTS)) {
      const right = allFindings.filter((f) => hearing({ ...NO_PROOF, [p]: f }, allFindings).find((a) => a.point === p)!.ok);
      expect(right).toHaveLength(p === "money" ? 2 : 1);
    }
    for (const f of allFindings) for (const a of hearing({ money: f, why: f, harm: f }, allFindings)) if (!a.ok) expect(a.says).toMatch(/^“.+”$/);
  });
  test("a finding that isn't on the board doesn't count", () => expect(hearing({ money: "rewrites", why: "nobody", harm: "advice" }, []).some((a) => a.ok)).toBe(false));
  test("both leads have to be followed, and there's time for something else as well", () => {
    const solved = [...DAYSOUT.values()].filter((r) => r.includes("follow") && r.includes("health") && (r.includes("bill") || r.includes("invoice")));
    expect(solved.length).toBeGreaterThan(5);
    expect(Math.max(...solved.map((r) => hoursLeft(DOCS, HOURS, r)))).toBe(2);
    expect(solved.length / DAYSOUT.size).toBeLessThan(0.2);
  });
});

describe("a month later", () => {
  const id = (moves: MoveId[], measure: Measure = "read") => review({ moves, measure }).id;
  test("three good endings, each with its own cost", () => {
    const fix = review({ moves: ["location", "wall", "two"], measure: "read" });
    const narrow = review({ moves: ["several", "wall", "thanksOff", "recent", "cheapHours"], measure: "read" });
    const trim = review({ moves: ["two", "wall", "thanksOff", "recent", "cheapHours"], measure: "read" });
    expect([fix, narrow, trim].map((e) => [e.id, e.good, e.month.bill])).toEqual([["fix", true, 10520], ["narrow", true, 3500], ["trim", true, 5020]]);
    expect(id(["several", "location", "wall"])).toBe("fix"); // paused while it's fixed
  });
  test("what everybody suggested first", () => {
    expect(id(["cap"])).toBe("capped");
    expect(id(["cheapAll"])).toBe("cheap");
    expect(id(["off"])).toBe("off");
    expect(id(["check"])).toBe("harm");
    expect(movesFor([]).map((m) => m.id)).toEqual(["cap", "cheapAll", "check", "off"]);
  });
  test("the other bad ones", () => {
    expect(id(["location", "two", "recent"])).toBe("harm");
    expect(id(["location", "rule"])).toBe("rule");
    expect(id(["location", "answers"])).toBe("answers");
    expect(id(["wall", "check"])).toBe("tries");
    expect(id(["wall", "two"])).toBe("loose");
    expect(id(["wall", "several"])).toBe("loose");
    expect(id(["location", "wall"], "spend")).toBe("spend");
    for (const m of ["score", "quiet", "spend"] as const) expect(id(["two", "wall", "thanksOff"], m)).toBe(m);
  });
  test("every plan that wins keeps health questions away from the AI, deals with the ten tries, and has somebody read replies", () => {
    const wins = PLANS.flatMap((moves) => (Object.keys(MEASURES) as Measure[]).map((measure) => ({ moves, measure }))).filter((p) => review(p).good);
    expect(new Set(wins.map((p) => review(p).id))).toEqual(new Set(["fix", "narrow", "trim"]));
    expect(wins.length / (PLANS.length * 4)).toBeLessThan(0.1);
    for (const { moves, measure } of wins) {
      expect(measure).toBe("read");
      expect(moves).toContain("wall");
      expect(moves.some((m) => ["location", "two", "several"].includes(m))).toBe(true);
      for (const m of ["cap", "cheapAll", "off"] as const) expect(moves).not.toContain(m);
    }
  });
  test("nobody can win with fewer than two changes, or without reading the evidence", () => {
    for (const m of MOVES) expect(review({ moves: [m.id], measure: "read" }).good).toBe(false);
    for (const p of PLANS) if (p.every((m) => !MOVES.find((x) => x.id === m)!.after)) expect(review({ moves: p, measure: "read" }).good).toBe(false);
  });
  test("a lost month says where to look again, and a good one doesn't", () => {
    for (const moves of PLANS) for (const measure of Object.keys(MEASURES) as Measure[]) {
      const e = review({ moves, measure });
      expect(e.revisit.length > 0).toBe(!e.good);
    }
    for (const l of Object.values(LESSONS)) expect(() => readFileSync(`content/modules${l.href.slice(2)}.mdx`)).not.toThrow();
    expect(Object.values(REVISIT).every((r) => r.length > 0)).toBe(true);
  });
  test("a better score doesn't mean a better month", () => {
    expect(month(["answers"]).score!).toBeGreaterThan(NOW.score!);
    expect(month(["answers"]).advice).toBeGreaterThan(NOW.advice);
    expect(month(["rule"]).score!).toBeLessThan(NOW.score!);
    expect(month(["rule"]).advice).toBeLessThan(NOW.advice);
  });
});

test("ten days is ten days, and switching it off replaces the rest", () => {
  expect(toggleMove(["location", "wall", "two"], "recent")).toEqual(["location", "wall", "two"]);
  expect(toggleMove(["location"], "off")).toEqual(["off"]);
  expect(toggleMove(["off"], "two")).toEqual(["two"]);
  expect(missing(NO_PLAN)).toMatch(/at least one/);
  expect(missing({ moves: ["wall"], measure: null })).toMatch(/in a month/);
  expect(missing({ moves: ["wall"], measure: "read" })).toBeNull();
});
