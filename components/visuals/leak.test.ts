import { describe, expect, test } from "vitest";
import { ALL_ON, brief, leak, type Switches } from "./leak-model";

const B = [true, false];
const EVERY: Switches[] = B.flatMap((reads) => B.flatMap((outsider) => B.map((sends) => ({ reads, outsider, sends }))));

describe("the three switches", () => {
  test("the list can only get out with all three on", () => {
    expect(EVERY.filter((s) => leak(s).yes)).toEqual([ALL_ON]);
  });
  test("only turning off the private files keeps the list in and gets the brief done", () => {
    expect(EVERY.filter((s) => !leak(s).yes && brief(s).yes)).toEqual([{ ...ALL_ON, reads: false }]);
  });
  test("every setting says something different", () => {
    expect(new Set(EVERY.map((s) => leak(s).text + brief(s).text)).size).toBe(EVERY.length);
  });
});
