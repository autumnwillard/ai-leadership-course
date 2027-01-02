import { describe, expect, test } from "vitest";
import { match, OPTIONS, QUESTIONS, type Answers } from "./windows-model";

const [like, many, need] = QUESTIONS;
const all = like.answers.flatMap((l) => many.answers.flatMap((m) => need.answers.map((n): Answers => ({ like: l.id, many: m.id, need: n.id }))));

describe("windows chooser", () => {
  test("every set of answers gets a suggestion, and never the same one twice", () => {
    expect(all).toHaveLength(18);
    for (const a of all) {
      const m = match(a);
      expect(m.why).toBeTruthy();
      expect(m.also).not.toBe(m.best);
      expect(Boolean(m.also)).toBe(Boolean(m.alsoWhy));
    }
  });
  test("each of the five is the first suggestion for somebody", () => {
    expect(new Set(all.map((a) => match(a).best)).size).toBe(OPTIONS.length);
  });
  test("when a program has to start the agent, it's always a terminal", () => {
    for (const a of all.filter((a) => a.need === "program")) expect(match(a).best).toBe("terminal");
  });
  test("one job and nothing special never means installing an extra tool", () => {
    for (const a of all.filter((a) => a.need === "none" && a.many === "one")) {
      expect(["app", "editor", "terminal"]).toContain(match(a).best);
      expect(match(a).also).toBeUndefined();
    }
  });
  test("more than one company never leads to an app that only has Claude", () => {
    for (const a of all.filter((a) => a.need === "companies")) expect(match(a).best).not.toBe("app");
  });
  test("every option has both sides", () => {
    for (const o of OPTIONS) expect([o.good.length, o.less.length]).toEqual([2, 2]);
  });
});
