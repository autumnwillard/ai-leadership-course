import { expect, it } from "vitest";
import { BOOKINGS, MAX, result, seen, TESTS, WRONG } from "./fork-model";

it("can only tell the two apart by counting many corrections, with a limit between them", () => {
  const good = TESTS.flatMap((t) => Array.from({ length: MAX + 1 }, (_, n) => ({ id: t.id, n, r: result(t.id, n) }))).filter((x) => x.r === "tells");
  expect(good.map((x) => `${x.id} ${x.n}`)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `sixty ${n}`));
});
it("is too strict at zero, and lets everything through at eight", () => {
  expect([result("sixty", 0), result("sixty", 8)]).toEqual(["strict", "same"]);
});
it("sees nothing wrong in the last five of either", () => {
  expect([seen("five", "ready"), seen("five", "early"), seen("sixty", "early")]).toEqual([0, 0, 8]);
  expect(Math.max(...WRONG.ready, ...WRONG.early)).toBeLessThan(BOOKINGS);
});
