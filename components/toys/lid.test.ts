import { expect, it } from "vitest";
import { CHANGES, easiest, fixed, result, type ChangeId } from "./lid-model";

const ids = CHANGES.map((c) => c.id);
const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b): ChangeId[] => [a, b]));

it("starts with everything on the piano, and no single change is enough", () => {
  expect(easiest([])).toBe("piano");
  for (const id of ids) expect(fixed([id])).toBe(false);
});
it("has two answers, and both bring the shelves closer", () => {
  expect(pairs).toHaveLength(10);
  expect(pairs.filter(fixed)).toEqual([["lock", "near"], ["near", "shapes"]]);
  expect(result(["lock", "near"])).toMatch(/costs the pianist/);
  expect(result(["near", "shapes"])).toMatch(/cost you some space/);
});
it("sends people to the floor when you only close the shortcut", () => {
  for (const id of ["sign", "sheet", "shapes"] as const) expect(easiest(["lock", id])).toBe("floor");
});
