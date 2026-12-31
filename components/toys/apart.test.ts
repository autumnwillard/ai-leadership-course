import { expect, it } from "vitest";
import { score } from "./apart-model";

const both = (joss: boolean, tiny: boolean) => [score("Kite", { joss, tiny }), score("Wren", { joss, tiny })].map((s) => [s.held, s.of, s.percent]);

it("Kite's lead goes once you compare the same kind of job", () => {
  expect(both(false, false)).toEqual([[16, 20, 80], [12, 20, 60]]);
  expect(both(true, false)).toEqual([[8, 12, 67], [12, 20, 60]]);
  expect(both(false, true)).toEqual([[5, 9, 56], [10, 18, 56]]);
  expect(both(true, true)).toEqual([[4, 8, 50], [10, 18, 56]]);
});
