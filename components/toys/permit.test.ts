import { describe, expect, test } from "vitest";
import { FINE, halves, LINES, night, refuse, ROOM, type LineId, type Terms } from "./permit-model";

const every = LINES.reduce<Terms[]>((all, l) => all.flatMap((t) => [FINE, ...l.replies.map((r) => r.id)].map((id) => ({ ...t, [l.id]: id }))), [{}]);
const same = (ids: Partial<Record<LineId, string>>): Terms => ({ change: FINE, account: FINE, built: FINE, place: FINE, email: FINE, stop: FINE, ...ids });
const good = same({ change: "only", account: "own", built: "maker", email: "draft", stop: "switch" });

describe("agree on terms with Wes", () => {
  test("saying yes to everything, or no to everything, doesn't work", () => {
    expect(night(same({})).good).toBe(false);
    expect(refuse().good).toBe(false);
  });

  test("instructions, summaries and approving every step don't protect anything", () => {
    expect(night(same({ change: "tell", account: "yours", built: "check", place: "ask", email: "draft", stop: "report" })).good).toBe(false);
    for (const t of every) {
      const e = night(t);
      if (!e.good) continue;
      expect(t.change === "only" || t.change === "list" || t.account === "own").toBe(true);
      expect(t.built === "maker" || t.place === "box").toBe(true);
      expect(t.email).not.toBe(FINE);
      expect(t.stop).toBe("switch");
      expect(halves(t)).toBeLessThanOrEqual(ROOM);
    }
  });

  test("asking for everything at once takes too long", () => {
    expect(night({ ...good, place: "box" }).id).toBe("late");
  });

  test("there's more than one way to a good yes, each with something left over", () => {
    expect(night(good)).toMatchObject({ id: "yes", good: true });
    expect(night(same({ account: "own", place: "box", email: "draft", stop: "switch" }))).toMatchObject({ id: "yes", good: true });
    expect(night({ ...good, change: "list" })).toMatchObject({ id: "small", good: true });
    for (const t of every) if (night(t).good) expect(night(t).still).toBeTruthy();
  });

  test("every bad ending can be reached, says what to change, and guessing rarely works", () => {
    expect(new Set(every.map((t) => night(t).id))).toEqual(new Set(["late", "yes", "small", "gone", "leak", "told", "running"]));
    for (const t of every) { const e = night(t); if (!e.good && e.id !== "late") expect(e.fix!.length).toBeGreaterThan(0); }
    expect(every.filter((t) => night(t).good).length / every.length).toBeLessThan(0.12);
  });

  test("the strong reply isn't always in the same place", () => {
    const strong = { change: "only", account: "own", built: "maker", place: "box", email: "draft", stop: "switch" } as const;
    expect(new Set(LINES.map((l) => l.replies.findIndex((r) => r.id === strong[l.id]))).size).toBeGreaterThan(1);
  });
});
