import { expect, test } from "vitest";
import { ACTIONS, CHECK_HOURS, december, MAX_CHANGES, NOVEMBER, OCTOBER, PARTS, perPiece, toggle, verdict, VIEWS, type ActionId } from "./bill-model";

const sets: ActionId[][] = [[]];
for (const a of ACTIONS) for (const s of [...sets]) if (s.length < MAX_CHANGES && !s.some((x) => ACTIONS.find((b) => b.id === x)!.at === a.at)) sets.push([...s, a.id]);
const good = sets.filter((s) => verdict(s).good);

test("every view adds up to the same bill, part by part", () => {
  expect(PARTS.reduce((n, p) => n + p.cost, 0)).toBe(NOVEMBER.bill);
  expect(PARTS.reduce((n, p) => n + p.finished, 0)).toBe(NOVEMBER.finished);
  for (const v of Object.values(VIEWS))
    for (const p of PARTS) expect(v.rows.flatMap((r) => r.of).filter(([id]) => id === p.id).reduce((n, [, c]) => n + c, 0), `${v.label}: ${p.name}`).toBe(p.cost);
});
test("the numbers in the lesson are right", () => {
  expect([OCTOBER, NOVEMBER].map(perPiece)).toEqual([233, 250]);
  expect(NOVEMBER.finished * CHECK_HOURS + 20).toBe(NOVEMBER.hours);
  expect(OCTOBER.finished * CHECK_HOURS + 12).toBe(OCTOBER.hours);
  const m = december(["limit", "ask", "brief"]);
  expect([m.bill, m.finished, perPiece(m)]).toEqual([5150, 81, 191]);
});
test("doing nothing, cutting everybody or capping the heavy users never works", () => {
  expect(verdict([]).title).toContain("holiday");
  for (const bad of ["capAll", "half", "capLong", "ban", "pause"] as const) for (const s of sets.filter((x) => x.includes(bad))) expect(verdict(s).good, s.join()).toBe(false);
});
test("good results always deal with the runaway job, and there are several", () => {
  for (const s of good) expect(s.includes("limit") || s.includes("alert"), s.join()).toBe(true);
  expect(new Set(good.map((s) => verdict(s).title)).size).toBe(2);
  expect(good.length).toBeGreaterThan(3);
  expect(good.length / sets.length).toBeLessThan(0.12);
});
test("the limit alone isn't enough", () => expect(verdict(["limit"]).title).toContain("still paying"));
test("you can make three changes, one for each part", () => {
  expect(toggle(["limit"], "ban")).toEqual(["ban"]);
  expect(toggle(["limit"], "limit")).toEqual([]);
  expect(toggle(["limit", "ask", "brief"], "share")).toEqual(["limit", "ask", "brief"]);
});
