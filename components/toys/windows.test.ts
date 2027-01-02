import { describe, expect, test } from "vitest";
import { match, OPTIONS, QUESTIONS, type Answers } from "./windows-model";

const [day, help, many, ai] = QUESTIONS;
const all = day.answers.flatMap((d) =>
  help.answers.flatMap((h) => many.answers.flatMap((m) => ai.answers.map((a): Answers => ({ day: d.id, help: h.id, many: m.id, ai: a.id })))),
);
const where = (a: Partial<Answers>) => all.filter((x) => Object.entries(a).every(([k, v]) => x[k as keyof Answers] === v));
const named = (a: Answers) => [match(a).best, match(a).also];

describe("windows chooser", () => {
  test("every set of answers gets a suggestion, and never the same one twice", () => {
    expect(all).toHaveLength(36);
    for (const a of all) {
      const m = match(a);
      expect(m.why).toBeTruthy();
      expect(m.also).not.toBe(m.best);
      expect(Boolean(m.also)).toBe(Boolean(m.alsoWhy));
    }
  });
  test("each of the six is the first suggestion for somebody", () => {
    expect(new Set(all.map((a) => match(a).best)).size).toBe(OPTIONS.length);
  });
  test("when something has to start without you, it's a terminal", () => {
    for (const a of where({ help: "auto" })) expect(match(a).best).toBe("terminal");
  });
  test("somebody who works in documents is only sent to a terminal for that", () => {
    for (const a of where({ day: "docs" }).filter((a) => a.help !== "auto")) for (const id of named(a)) expect(["terminal", "herdr", "editor"]).not.toContain(id);
  });
  test("one job with just Claude never means installing an extra tool", () => {
    for (const a of where({ many: "one", ai: "claude" })) for (const id of named(a)) expect(["t3", "herdr"]).not.toContain(id);
  });
  test("building with two companies' agents never starts in a tab that only has Claude", () => {
    for (const a of where({ help: "build", ai: "both" })) expect(match(a).best).not.toBe("code");
  });
  test("every option has both sides", () => {
    for (const o of OPTIONS) expect([o.good.length, o.less.length]).toEqual([2, 2]);
  });
});
