import { describe, expect, it } from "vitest";
import { briefOf, callOf, MOVES, NEEDED, NONE, THEOS, type Shared } from "./habit-model";

const every = MOVES.reduce<Shared[]>((all, m) => all.flatMap((s) => [s, { ...s, [m.id]: true }]), [NONE]);

describe("habit", () => {
  it("works only with the three things that matter, and says so if you added one that doesn't", () => {
    expect(every).toHaveLength(32);
    const ready = every.filter((s) => callOf(s) === "ready");
    expect(ready).toHaveLength(1);
    expect(MOVES.filter((m) => ready[0][m.id]).map((m) => m.id).sort()).toEqual([...NEEDED].sort());
    expect(every.filter((s) => callOf(s) === "heavy")).toHaveLength(1);
  });
  it("doesn't work if you share nothing, or everything", () => {
    expect(callOf(NONE)).toBe("extra");
    expect(callOf(every.at(-1)!)).toBe("half");
  });
  it("changes at least one line for every move except the one that does nothing", () => {
    for (const m of MOVES) expect(JSON.stringify(briefOf({ ...NONE, [m.id]: true })) === JSON.stringify(briefOf(NONE))).toBe(m.id === "expert");
  });
  it("ends with the same brief as Theo's", () => expect(THEOS.every((l) => l.same)).toBe(true));
});
