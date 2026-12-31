import { describe, expect, it } from "vitest";
import { result, START, type Split } from "./cut-model";

const all: Split[] = Array.from({ length: 3 ** 9 }, (_, n) => Array.from({ length: 9 }, (_, i) => Math.floor(n / 3 ** i) % 3));

describe("cut", () => {
  it("is no quicker than one agent when you split by the kind of work", () => {
    expect(result(START)).toMatchObject({ asks: 6, hours: 9, won: false });
    expect(result(Array(9).fill(0))).toMatchObject({ kind: "alone", hours: 9, won: false });
  });
  it("is quickest with one agent for each change, who then share one decision", () => {
    expect(result([0, 0, 0, 1, 1, 1, 2, 2, 2])).toMatchObject({ kind: "agree", asks: 1, hours: 4, won: true });
    expect(Math.min(...all.map((s) => result(s).hours))).toBe(4);
    expect(all.filter((s) => result(s).hours === 4)).toHaveLength(6);
  });
  it("has one split with no questions at all, and it takes longer", () => {
    expect(result([0, 0, 0, 0, 0, 0, 1, 1, 1])).toMatchObject({ kind: "apart", asks: 0, hours: 6, won: true });
    expect(all.filter((s) => result(s).kind === "apart")).toHaveLength(6);
  });
  it("rarely works by luck", () => expect(all.filter((s) => result(s).won).length / all.length).toBeLessThan(0.05));
});
