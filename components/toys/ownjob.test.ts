import { describe, expect, it } from "vitest";
import { draftFor, isGood, JOBS, LINES, marked, MOST_LINES, PARTS, pieces, requestText, type LineId } from "./ownjob-model";

const ids = LINES.map((l) => l.id);
const messages: LineId[][] = [[], ...ids.map((a) => [a]), ...ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b]))];

describe("the requests", () => {
  it("each say what you need, who it's for, what to know and to ask, with places to fill in", () => {
    for (const j of JOBS) {
      expect(j.request.map((r) => r.part).filter((p) => p !== "paste"), j.id).toEqual(["need", "who", "know", "ask"]);
      expect(j.request.every((r) => PARTS[r.part])).toBe(true);
      expect(pieces(requestText(j)).filter((p) => p.blank).length, j.id).toBeGreaterThanOrEqual(3);
      expect(requestText(j).split(/\s+/).length, `${j.id} is short`).toBeLessThan(100);
      expect(j.checks).toHaveLength(2);
    }
  });
  it("lose nothing when they're split", () => {
    for (const j of JOBS) expect(pieces(requestText(j)).map((p) => p.text).join("")).toBe(requestText(j));
  });
});

describe("the reply to Ines", () => {
  it("is only good when you tell it both things that only you know", () => {
    expect(messages.filter((m) => isGood(m))).toEqual([["date", "paul"]]);
    expect(MOST_LINES).toBe(2);
  });
  it("has a draft for every message, whatever the order", () => {
    expect(new Set(messages.map((m) => draftFor(m))).size).toBe(messages.length);
    for (const m of messages) {
      expect(draftFor(m)?.reply, m.join()).toMatch(/Ines/);
      expect(draftFor([...m].reverse())).toBe(draftFor(m));
    }
  });
  it("promises something you didn't say exactly when you told it nothing", () => {
    for (const m of messages) {
      const told = m.some((id) => LINES.find((l) => l.id === id)!.tells);
      expect(!!draftFor(m).guess, m.join()).toBe(!told);
      expect(!!draftFor(m).yours, m.join()).toBe(told);
      expect(draftFor(m).reply.includes("Thursday"), m.join()).toBe(m.includes("date"));
      expect(draftFor(m).reply.includes("$8,400"), m.join()).toBe(m.includes("paul"));
    }
  });
  it("marks those words without changing the reply", () => {
    for (const m of messages) {
      const d = draftFor(m);
      const parts = marked(d);
      expect(parts.map((p) => p.text).join("")).toBe(d.reply);
      expect(parts.filter((p) => p.mark)).toHaveLength((d.yours?.length ?? 0) + (d.guess ? 1 : 0));
    }
  });
});
