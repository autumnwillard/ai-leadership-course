import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { canRead, onDesk } from "./desk-model";
import { BEFORE, BUDGET, BY_TEAM, call, CAUSES, DECEMBER, DOCS, door, doubts, each, ending, GOAL, halfYear, HOURS, known, LESSONS, LINE, NO_CASE, NO_CHANGE, pair, reached, READ, readsForTen, revisit, ROOM, sent, SEPTEMBER, START, VERDICTS, type Case, type CauseId, type Plan, type VerdictId } from "./flood-model";

const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
const findings = DOCS.flatMap((d) => d.findings.map((f) => f.id));
const text = (id: string) => DOCS.flatMap((d) => d.findings).find((f) => f.id === id)!.text;
/** Every plan. Without agents, the other two questions don't matter. */
const PLANS: Plan[] = START.flatMap((s) => (s.id === "off" ? [{ ...NO_CHANGE, start: s.id }] : BEFORE.flatMap((b) => READ.map((r) => ({ start: s.id, before: b.id, read: r.id })))));
const plan = (p: Partial<Plan>): Plan => ({ ...NO_CHANGE, ...p });
/** Every set of documents that eight hours allow. */
const DAYS = new Map<string, string[]>();
(function go(r: string[]) {
  const key = [...r].sort().join();
  if (DAYS.has(key)) return;
  DAYS.set(key, r);
  for (const d of onDesk(DOCS, r)) if (!r.includes(d.id) && canRead(DOCS, HOURS, r, d.id)) go([...r, d.id]);
})([]);

describe("the documents say what the flow of changes says", () => {
  test("September and December", () => {
    expect([sent(SEPTEMBER), sent(DECEMBER)]).toEqual([240, 720]);
    expect([SEPTEMBER.got, DECEMBER.got]).toEqual([43, 53]);
    expect([SEPTEMBER.broke, DECEMBER.broke]).toEqual([2, 8]);
    expect([DECEMBER.bill, BUDGET, DECEMBER.wait]).toEqual([54000, 36000, 6]);
  });
  test("by team", () => {
    expect([sum(BY_TEAM.september), sum(BY_TEAM.december), sum(BY_TEAM.bill), sum(BY_TEAM.broke)]).toEqual([43, 53, 54000, 8]);
    expect(BY_TEAM.december[0]).toBe(Math.round(DECEMBER.door.got));
    expect(BY_TEAM.bill[0]).toBe(DECEMBER.door.bill);
    expect([sum(BY_TEAM.first), sum(BY_TEAM.again)]).toEqual([DECEMBER.pair.fresh + DECEMBER.door.fresh, 260]);
    expect(DECEMBER.pair.back + DECEMBER.door.back).toBeCloseTo(260, -1);
    // Two readers on each team, nine or ten a day.
    expect([DECEMBER.door.reads / 20, DECEMBER.pair.reads / 40].map(Math.round)).toEqual([9, 10]);
  });
  test("four days' wait on average, because one team hardly waits and two wait six", () => {
    const { pair: p, door: d } = DECEMBER;
    expect((p.reads * 6 + d.reads * 0.25) / (p.reads + d.reads)).toBeCloseTo(4.2, 0);
  });
  test("the share sent back is the one on the Door team's card", () => {
    expect(DECEMBER.door.back / DECEMBER.door.reads).toBeCloseTo(0.1);
    expect(DECEMBER.pair.back / DECEMBER.pair.reads).toBeCloseTo(0.6);
    expect(text("ten")).toMatch(/1 in 10.+6 in 10/);
  });
});

describe("the desk", () => {
  test("there's time for more than half of it, and never for everything", () => {
    expect(sum(DOCS.map((d) => d.hours))).toBe(13);
    expect([...DAYS.values()].every((r) => r.length < DOCS.length)).toBe(true);
    expect(ROOM).toBeLessThan(findings.length);
  });
  test("a day spent only on the papers that were there from the start doesn't settle it", () => {
    const start = onDesk(DOCS, []).map((d) => d.id);
    const pins = DOCS.filter((d) => start.includes(d.id)).flatMap((d) => d.findings.map((f) => f.id));
    expect(solves(pins)).toBe(false);
  });
  test("there are several ways to settle it in a day, and most days don't", () => {
    const good = [...DAYS.values()].filter((r) => solves(DOCS.filter((d) => r.includes(d.id)).flatMap((d) => d.findings.map((f) => f.id))));
    expect(good.length).toBeGreaterThan(10);
    expect(good.length / DAYS.size).toBeLessThan(0.4);
    expect(good.every((r) => r.includes("theaters") && r.length >= 3)).toBe(true);
  });
});

/** Whether any answer built from these findings convinces Odile. */
function solves(pins: string[]) {
  return pins.some((working) => pins.some((one) => pins.some((two) => doubts({ verdict: "some", cause: "untried", proof: { working, one, two } }, pins).length === 0)));
}

describe("what Odile accepts", () => {
  const good: Case = { verdict: "some", cause: "untried", proof: { working: "byteam", one: "eight", two: "practice" } };
  test("one answer to each question, backed up from two documents", () => {
    expect(doubts(good, findings)).toEqual([]);
    expect(doubts({ ...good, proof: { ...good.proof, two: "eight" } }, findings)).toHaveLength(1);
    expect(doubts({ ...good, proof: { ...good.proof, two: null } }, findings)).toHaveLength(1);
    expect(doubts({ ...good, proof: { ...good.proof, two: "ten" } }, findings)).toHaveLength(1);
    expect(doubts(good, [])).toHaveLength(2);
    expect(doubts(NO_CASE, [])).toHaveLength(2);
  });
  test("every other answer runs into something, whatever backs it up", () => {
    for (const verdict of Object.keys(VERDICTS) as VerdictId[])
      for (const cause of Object.keys(CAUSES) as CauseId[]) {
        const d = doubts({ ...good, verdict, cause }, findings);
        expect(d).toHaveLength(+(verdict !== "some") + +(cause !== "untried"));
        for (const a of d) expect(a.says).toMatch(/^“.+”$/);
        expect(revisit({ ...good, verdict, cause }).length).toBeGreaterThan(0);
      }
    for (const f of findings) expect(doubts({ ...good, proof: { working: f, one: f, two: null } }, findings).every((a) => /^“.+”$/.test(a.says))).toBe(true);
  });
  test("the right reason isn't the longest or the shortest", () => {
    const l = Object.values(CAUSES).map((c) => c.length);
    expect(CAUSES.untried.length).toBeLessThan(Math.max(...l));
    expect(CAUSES.untried.length).toBeGreaterThan(Math.min(...l));
  });
});

describe("six months", () => {
  const id = (a: Partial<Plan>, b?: Partial<Plan>) => ending(plan(a), b && plan(b)).id;
  test("changing nothing makes the wait longer and nothing else better", () => {
    const y = halfYear(NO_CHANGE);
    expect(y.map((m) => m.got)).toEqual(Array(6).fill(DECEMBER.got));
    expect(y[5].wait).toBeGreaterThan(40);
    expect(id({})).toBe("nothing");
  });
  test("each popular fix does something, and none of them is enough", () => {
    expect(id({ read: "four" })).toBe("readers");
    expect(id({ read: "ai" })).toBe("aiFirst");
    expect(id({ read: "aiOnly" })).toBe("alone");
    expect(id({ start: "same" })).toBe("same");
    expect(id({ start: "off" })).toBe("off");
    expect(id({ start: "two" })).toBe("limit");
    const june = (p: Partial<Plan>) => halfYear(plan(p))[5];
    expect([june({ read: "four" }).got > 60, june({ read: "four" }).broke]).toEqual([true, 13]);
    expect(june({ read: "ai" }).got).toBeGreaterThan(DECEMBER.got);
    expect(june({ read: "aiOnly" }).broke).toBeGreaterThan(15);
    expect(june({ start: "same" }).got).toBeLessThan(DECEMBER.got);
    expect(june({ start: "off" }).got).toBe(SEPTEMBER.got);
    expect(june({ start: "two" }).wait).toBeLessThan(june({}).wait);
  });
  test("two good plans: one is quick and stays small, the other is expensive, slow and gets further", () => {
    const hand = ending(plan({ before: "hand" })), build = ending(plan({ before: "build", start: "two" }));
    expect([hand.id, hand.good, build.id, build.good]).toEqual(["hand", true, "build", true]);
    expect(build.months[5].got).toBeGreaterThan(hand.months[5].got + 20);
    expect(build.months[5].bill).toBeGreaterThan(hand.months[5].bill * 1.5);
    expect(build.months[1].got).toBeLessThan(DECEMBER.got);
    expect(hand.months[1].got).toBeGreaterThan(DECEMBER.got);
    expect(each(build.months[5])).toBeLessThan(each(DECEMBER));
  });
  test("building without a limit leaves a long line, and giving up in February loses the work", () => {
    expect(id({ before: "build" })).toBe("late");
    expect(ending(plan({ before: "build", start: "two" }), plan({ start: "two" })).cost).toMatch(/a few days before they were ready/);
    expect(id({ before: "build", start: "two" }, { before: "build", start: "two" })).toBe("build");
  });
  test("a bad start can still be put right in March", () => {
    expect(ending(NO_CHANGE, plan({ before: "hand" })).good).toBe(true);
    expect(ending(plan({ start: "two" }), plan({ start: "two", before: "build" })).good).toBe(true);
  });
  test("whatever you do, no plan wins unless somebody or something tries the changes first, and people go on reading", () => {
    const all = PLANS.flatMap((a) => PLANS.map((b) => ({ a, b, e: ending(a, b) })));
    expect(all).toHaveLength(37 ** 2);
    const wins = all.filter((x) => x.e.good);
    expect(new Set(wins.map((x) => x.e.id))).toEqual(new Set(["hand", "build"]));
    expect(wins.length / all.length).toBeLessThan(0.25);
    for (const { b, e } of wins) {
      expect(b.before).not.toBe("none");
      expect(["same", "off"]).not.toContain(b.start);
      expect(b.read).not.toBe("aiOnly");
      expect(e.cost.length).toBeGreaterThan(60);
      expect(reached(e.months[5])).toBe(true);
    }
    for (const { e } of all) {
      expect(["hand", "build"].includes(e.id)).toBe(e.good);
      expect(e.revisit.length > 0).toBe(!e.good);
      expect(e.title + e.text + e.cost).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
  test("the best numbers in February don't tell you who wins in June", () => {
    const feb = (p: Partial<Plan>) => halfYear(plan(p))[1].got;
    expect(feb({ read: "four" })).toBeGreaterThan(feb({ before: "build", start: "two" }));
    expect(feb({ read: "four" })).toBeGreaterThanOrEqual(GOAL.got);
    for (const p of PLANS) expect(call(p)).toMatch(/^“.+”$/);
  });
  test("nobody appears or gets lost between months", () => {
    for (const p of PLANS) {
      let line = LINE;
      for (const m of halfYear(p)) {
        expect(m.pair.line).toBeCloseTo(line + m.pair.fresh - m.pair.done);
        line = m.pair.line;
      }
    }
    expect(pair(LINE, NO_CHANGE, false).back).toBe(240);
    expect(door(NO_CHANGE).line).toBe(0);
  });
});

test("some ideas only come from the evidence", () => {
  expect(known(BEFORE, []).map((o) => o.id)).toEqual(["none", "hand"]);
  expect(known(BEFORE, ["door"]).map((o) => o.id)).toContain("build");
  expect(known(START, []).map((o) => o.id)).toEqual(["free", "same", "off"]);
});
test("ten finished changes take 25 readings when six in ten come back", () => {
  expect([0, 1, 2, 6, 8].map(readsForTen)).toEqual([10, 11, 13, 25, 50]);
});
test("every lesson it points to exists", () => {
  for (const l of Object.values(LESSONS)) expect(() => readFileSync(`content/modules${l.href.slice(2)}.mdx`)).not.toThrow();
});
