import { describe, expect, it } from "vitest";
import { AGENTS, lost, next, onPage, press, saved, start, words, type AgentId, type Mode } from "./copies-model";

const play = (mode: Mode, ...who: AgentId[]) => who.reduce(press, start(mode));

describe("two agents, one web page", () => {
  it("loses whoever saves first in a shared folder", () => {
    for (const [a, b] of [AGENTS, [...AGENTS].reverse()]) {
      expect(lost(play("shared", a))).toBeNull();
      const s = play("shared", a, b);
      expect(onPage(s)).toEqual([b]);
      expect(lost(s)).toBe(a);
      expect(next(s, a)).toBeNull();
      expect(words(s)).toEqual([]);
    }
  });
  it("changes the main copy only on a merge", () => {
    const s = play("copies", "raffle", "parking");
    expect(saved(s)).toEqual(["raffle", "parking"]);
    expect(onPage(s)).toEqual([]);
    expect(onPage(press(s, "parking"))).toEqual(["parking"]);
  });
  it("keeps both changes with a copy each, in any order", () => {
    for (const order of [["raffle", "raffle", "parking", "parking"], ["raffle", "parking", "raffle", "parking"], ["parking", "raffle", "raffle", "parking"]] as AgentId[][]) {
      const s = play("copies", ...order);
      expect([...onPage(s)].sort()).toEqual(["parking", "raffle"]);
      expect(lost(s)).toBeNull();
      expect(press(s, "raffle")).toBe(s);
    }
  });
  it("brings in each git word when it's needed", () => {
    expect(words(start("copies"))).toEqual(["worktree"]);
    expect(words(play("copies", "raffle"))).toEqual(["worktree", "commit", "branch"]);
    expect(words(play("copies", "raffle", "raffle"))).toEqual(["worktree", "commit", "branch", "merge"]);
  });
});
