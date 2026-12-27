import { describe, expect, test } from "vitest";
import { PARTS, result, SITUATIONS, solved } from "./picker-model";

describe("picker toy", () => {
  test("each part is the best fit exactly once", () => {
    expect(SITUATIONS.map((s) => s.best).sort()).toEqual(PARTS.map((p) => p.id).sort());
  });
  test("only the best fit gets through all five moments without trouble", () => {
    for (const s of SITUATIONS) {
      const clean = PARTS.filter((p) => result(s, p.id).went.every((w) => w === "ok" || w === "none"));
      expect(clean.map((p) => p.id), s.id).toEqual([s.best]);
    }
  });
  test("every outcome has five known moments and its own explanation", () => {
    const texts = SITUATIONS.flatMap((s) => PARTS.map((p) => result(s, p.id)));
    for (const r of texts) {
      expect(r.went).toHaveLength(5);
      expect(r.went).not.toContain(undefined);
    }
    expect(new Set(texts.map((r) => r.text)).size).toBe(36);
  });
  test("solved counts only the best fits", () => {
    expect(solved({})).toBe(0);
    expect(solved({ plain: "claude", news: "claude" })).toBe(1);
    expect(solved(Object.fromEntries(SITUATIONS.map((s) => [s.id, s.best])))).toBe(6);
  });
});
