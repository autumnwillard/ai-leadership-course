import { describe, expect, test } from "vitest";
import { halves, night, PARTS, ROOM, SAME, switchOff, type PartId, type Setup } from "./badnight-model";

const every = PARTS.reduce<Setup[]>((all, p) => all.flatMap((s) => [SAME, ...p.options.map((o) => o.id)].map((id) => ({ ...s, [p.id]: id }))), [{}]);
const good: Setup = { change: "only", account: "own", built: "maker", email: "draft", stop: "switch" };

describe("run the bad night again", () => {
  test("the first night breaks everything, and switching the agent off doesn't win", () => {
    expect(night({}).good).toBe(false);
    expect(night({}).tiles.every((t) => !t.ok)).toBe(true);
    expect(switchOff().good).toBe(false);
  });

  test("instructions, summaries and approving every step don't protect anything", () => {
    const soft = night({ change: "tell", account: "yours", built: "check", place: "ask", stop: "report" });
    expect(soft.tiles.every((t) => !t.ok)).toBe(true);
    for (const s of every) {
      if (!night(s).good) continue;
      expect(s.change === "only" || s.change === "list" || s.account === "own" || s.place === "auto").toBe(true);
      expect(s.built === "maker" || s.built === "read" || s.place === "box").toBe(true);
      expect(s.email).not.toBe(SAME);
      expect(s.stop).toBe("switch");
      expect(halves(s)).toBeLessThanOrEqual(ROOM);
    }
  });

  test("a second model stops the deleting, and not the mislabeled bugs, the emails or what happens inside BugBee", () => {
    expect(night({ place: "auto" }).tiles.filter((t) => t.ok).map((t) => t.id)).toEqual(["deleted"]);
    const judged = night({ place: "auto", built: "maker", email: "draft", stop: "switch" });
    expect([judged.id, judged.good]).toEqual(["judged", true]);
    expect(judged.still).toContain("If the second model misses it one night");
    // With the delete tool gone as well, it's an extra pair of eyes.
    expect(night({ ...good, place: "auto" }).id).toBe("good");
  });

  test("changing everything takes too long", () => {
    expect(night({ ...good, place: "box" }).id).toBe("late");
  });

  test("there's more than one good ending, each with a cost and something left over", () => {
    expect(night(good).id).toBe("good");
    expect(night({ account: "own", place: "box", email: "draft", stop: "switch" }).id).toBe("good");
    expect(night({ change: "only", built: "read", email: "draft", stop: "switch" }).id).toBe("good");
    expect(night({ ...good, change: "list" }).id).toBe("small");
    for (const s of every) {
      const e = night(s);
      if (!e.good) continue;
      expect(e.still).toBeTruthy();
      expect(e.cost).toBeTruthy();
      expect(e.tiles.every((t) => t.ok)).toBe(true);
    }
  });

  test("every bad ending can be reached, says where to look, and guessing rarely works", () => {
    expect(new Set(every.map((s) => night(s).id))).toEqual(new Set(["late", "good", "judged", "small", "gone", "leak", "told", "running"]));
    for (const s of every) { const e = night(s); if (!e.good && e.id !== "late") expect(e.fix!.length).toBeGreaterThan(0); }
    expect(every.filter((s) => night(s).good).length / every.length).toBeLessThan(0.12);
  });

  test("the strong option isn't always in the same place", () => {
    const strong: Record<PartId, string> = { change: "only", account: "own", built: "maker", place: "box", email: "draft", stop: "switch" };
    expect(new Set(PARTS.map((p) => p.options.findIndex((o) => o.id === strong[p.id]))).size).toBeGreaterThan(1);
  });
});
