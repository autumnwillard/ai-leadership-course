import { expect, test } from "vitest";
import { likelyRange } from "./p5-model";

test("the ranges P5.6 quotes, and more answers make a narrower one", () => {
  expect(likelyRange(18, 20)).toEqual([70, 97]);
  expect(likelyRange(57, 60)).toEqual([86, 98]);
  expect(likelyRange(90, 100)).toEqual([83, 94]);
});
