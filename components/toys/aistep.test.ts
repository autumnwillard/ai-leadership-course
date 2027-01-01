import { describe, expect, test } from "vitest";
import { advice, agreed, allChosen, BAR, BY_HAND, CHANGES, disputed, EXAMPLES, goodEnough, left, MARKED, MOST_CHANGES, NEW, recheck, right, SET, settled, STEPS, ticket, tomas, TOPIC_IDS, UNSEEN, wrongSteps, type Change, type Choice, type Mark, type Marks, type Rules } from "./aistep-model";

const mark = (open: Mark): Marks => Object.fromEntries(EXAMPLES.map((e) => [e.id, e.truth ?? open]));
const everyRules = (choices: Choice[]): Rules[] => choices.flatMap((guess) => choices.flatMap((mood) => choices.map((also) => ({ guess, mood, also }))));
const board = (r: Rules) => NEW.map((m) => [ticket(m, r).base, ...ticket(m, r).extra.map((x) => x.text)].join(" "));
const pairs: Change[][] = [[], ...CHANGES.map((c) => [c.id]), ...CHANGES.flatMap((a, i) => CHANGES.slice(i + 1).map((b) => [a.id, b.id]))];

describe("which part needs AI", () => {
  test("one step does, and both extremes go wrong", () => {
    expect(STEPS.filter((s) => s.best === "ai").map((s) => s.id)).toEqual(["write"]);
    const all = (w: "ai" | "program") => wrongSteps(Object.fromEntries(STEPS.map((s) => [s.id, w]))).length;
    expect([all("ai"), all("program")]).toEqual([3, 1]);
  });
});

describe("what a good ticket is", () => {
  test("Tomas disagrees about the same three, whatever you think of them", () => {
    for (const open of ["good", "bad"] as const) {
      const marks = mark(open);
      expect(recheck(marks)).toEqual([]);
      expect(EXAMPLES.filter((e) => tomas(e, marks) !== marks[e.id]).map((e) => e.id)).toEqual([2, 4, 6]);
    }
    expect(new Set(disputed.map((e) => e.topic)).size).toBe(3);
  });
  test("marking everything good doesn't get past the clear mistakes", () => {
    expect(recheck(Object.fromEntries(EXAMPLES.map((e) => [e.id, "good" as const]))).map((e) => e.id)).toEqual([3, 5]);
    for (const e of EXAMPLES) expect(!!e.truth).toBe(!!e.why);
  });
  test("leaving it to the AI settles nothing", () => {
    expect(allChosen({ guess: "in", mood: "out" })).toBe(false);
    for (const r of everyRules(["in", "out", "ask"])) {
      const asks = TOPIC_IDS.filter((t) => r[t] === "ask").length;
      expect(settled(r)).toBe(asks === 0);
      expect(EXAMPLES.filter((e) => !agreed(e, r))).toHaveLength(asks);
    }
  });
  test("a settled rule marks its own example to match", () => {
    expect([2, 4, 6].map((id) => agreed(EXAMPLES[id - 1], { guess: "in", mood: "in", also: "in" }))).toEqual(["good", "bad", "good"]);
    expect([2, 4, 6].map((id) => agreed(EXAMPLES[id - 1], { guess: "out", mood: "out", also: "out" }))).toEqual(["bad", "good", "bad"]);
  });
  test("eight sets of rules make eight different boards", () => {
    expect(new Set(everyRules(["in", "out"]).map((r) => board(r).join("|"))).size).toBe(8);
  });
  test("left to decide, the AI treats two messages with the same thing in them differently", () => {
    for (const t of TOPIC_IDS) {
      const has = NEW.filter((m) => m.extra[t]);
      const shown = has.filter((m) => ticket(m, { [t]: "ask" }).extra.length);
      expect(shown.length).toBeGreaterThan(0);
      expect(shown.length).toBeLessThan(has.length);
    }
  });
});

describe("reading the misses", () => {
  test("starts below what you do by hand, and only one pair of changes is good enough", () => {
    expect([right(MARKED, []), BY_HAND, BAR, SET]).toEqual([6, 8, 9, 10]);
    const ok = pairs.filter((p) => p.length <= MOST_CHANGES && goodEnough(p));
    expect(ok.map((p) => [...p].sort())).toEqual([["history", "rules"]]);
    expect(right(MARKED, ok[0])).toBe(10);
    expect(right(UNSEEN, ok[0])).toBe(9);
  });
  test("pasting the answers looks perfect, and does nothing for new messages", () => {
    expect(right(MARKED, ["paste"])).toBe(10);
    expect(right(UNSEEN, ["paste"])).toBe(right(UNSEEN, []));
  });
  test("asking it to be careful changes nothing", () => expect(left(MARKED, ["careful"])).toEqual(MARKED));
  test("every result that isn't good enough says what to look at", () => {
    for (const p of pairs.filter((p) => !goodEnough(p))) expect(advice(p).length).toBeGreaterThan(40);
  });
});
