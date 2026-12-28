import { describe, expect, test } from "vitest";
import { LABELS, NOTES, problems, won, write, type Keep, type Keeps } from "./keepers-model";

const KEEPS: Keep[] = ["same", "wide", "out"];
const every = NOTES.reduce<Keeps[]>((all, n) => all.flatMap((k) => KEEPS.map((v) => ({ ...k, [n.id]: v }))), [{}]);
const BEST: Keeps = { headings: "same", ben: "out", milk: "wide", oven: "out", cake: "wide", phone: "same" };

describe("keepers toy", () => {
  test("one set of notes under one label wins, out of all of them", () => {
    const wins = every.flatMap((k) => LABELS.filter((l) => won(write(k, l.id))).map((l) => ({ k, label: l.id })));
    expect(wins).toEqual([{ k: BEST, label: "job" }]);
  });
  test("treating every note the same way loses", () => {
    for (const v of KEEPS) expect(problems(write(Object.fromEntries(NOTES.map((n) => [n.id, v])), "job")).length).toBeGreaterThanOrEqual(3);
  });
  test("each wrong choice shows up on the page, and points at its own note", () => {
    for (const n of NOTES)
      for (const v of KEEPS.filter((x) => x !== BEST[n.id])) {
        const bad = problems(write({ ...BEST, [n.id]: v }, "job"));
        expect(bad.length).toBeGreaterThan(0);
        expect(new Set(bad.map((b) => b.note))).toEqual(new Set([n.id]));
      }
  });
  test("under a label that doesn't name the job, good notes make no difference", () => {
    expect(write(BEST, "notes")).toEqual(write({}, "notes"));
    expect(problems(write(BEST, "week")).length).toBeGreaterThan(3);
  });
});
