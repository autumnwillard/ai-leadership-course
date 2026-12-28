import { describe, expect, test } from "vitest";
import { FIRST, HEADLINE, LINES, MENUS, passed, TOOLS, tryOut, WHENS, type Build, type Line, type Tool } from "./reviewer-model";

const subsets = <T,>(xs: T[]): T[][] => xs.reduce<T[][]>((all, x) => [...all, ...all.map((s) => [...s, x])], [[]]);
const BUILDS: Build[] = WHENS.flatMap(({ id }) => subsets(TOOLS.map((t) => t.id)).flatMap((tools) => subsets(LINES.map((l) => l.id)).map((lines) => ({ when: id, tools, lines }))));
const GOOD: Line[] = ["compare", "proof", "skip", "clean"];
const good: Build = { when: "print", tools: ["read"], lines: GOOD };

describe("reviewer toy", () => {
  test("only the right moment, reading alone and the four useful lines pass both menus", () => {
    const wins = BUILDS.filter((b) => passed(tryOut(b)) === 2);
    // "Don't change any files" does no harm once it can't, so it may be there or not.
    expect(wins).toHaveLength(2);
    for (const w of wins) {
      expect(w.when).toBe("print");
      expect(w.tools).toEqual(["read"]);
      expect(w.lines.filter((l) => l !== "careful").sort()).toEqual([...GOOD].sort());
    }
  });
  test("the first version, nothing, and everything all lose", () => {
    const all = { tools: TOOLS.map((t) => t.id), lines: LINES.map((l) => l.id) };
    for (const b of [FIRST, { ...good, ...all }, { ...good, lines: all.lines }, { ...good, tools: [] }, { ...good, lines: [] }]) expect(passed(tryOut(b))).toBeLessThan(2);
  });
  test("each part you leave wrong shows its own problem", () => {
    const without = (l: Line) => tryOut({ ...good, lines: GOOD.filter((x) => x !== l) }).problem;
    expect(tryOut(FIRST).problem).toBe("unused");
    expect(tryOut({ ...good, when: "customer" }).problem).toBe("late");
    expect(tryOut({ ...good, tools: ["change"] }).problem).toBe("blind");
    expect(GOOD.map(without)).toEqual(["vague", "unproven", "buried", "stretch"]);
  });
  test("asking it not to change files isn't enough while it can", () => {
    for (const extra of ["change", "run"] as Tool[]) {
      const r = tryOut({ ...good, tools: ["read", extra], lines: [...GOOD, "careful"] });
      expect(r.old.pass).toBe(true);
      expect(r.new.edits).toBeDefined();
    }
  });
  test("the buried mistakes are where the text says they are", () => {
    const { says } = tryOut({ ...good, lines: [...GOOD, "thorough"] }).old;
    expect(says).toHaveLength(14);
    expect(says.flatMap((c, i) => (c.real ? [i + 1] : []))).toEqual([9, 12]);
  });
  test("a menu that fails always has a headline, and the mistakes are only on the old menu", () => {
    for (const b of BUILDS) {
      const r = tryOut(b);
      if (passed(r) < 2) expect(HEADLINE[r.problem!]).toBeTruthy();
      else expect(r.problem).toBeNull();
    }
    expect(MENUS.old.dishes.filter((d) => d.missing)).toHaveLength(2);
    expect(MENUS.new.dishes.some((d) => d.missing)).toBe(false);
  });
});
