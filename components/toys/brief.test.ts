import { describe, expect, test } from "vitest";
import { FIRST_TRY, MESSAGES, NEEDED, order, run, type Request } from "./brief-model";

const ALL: Request[] = (["messages", "apartments", "alarms"] as const).flatMap((unit) =>
  (["any", "smoke", "broken"] as const).flatMap((scope) => (["silent", "judge", "ask"] as const).flatMap((unclear) => (["number", "double", "show"] as const).map((proof) => ({ unit, scope, unclear, proof })))),
);
const RIGHT: Request = { unit: "alarms", scope: "broken", unclear: "ask", proof: "show" };
const everything = MESSAGES.map((m) => m.id);

describe("brief toy", () => {
  test("only one of the 81 requests wins", () => {
    expect(ALL.filter((r) => order(r, everything).win)).toEqual([RIGHT]);
  });
  test("the right number never comes from the wrong count", () => {
    expect(NEEDED).toBe(6);
    for (const r of ALL) expect(run(r).total === NEEDED).toBe(r.unit === "alarms" && r.scope === "broken" && r.unclear === "ask");
  });
  test("ordering without looking anything up doesn't win, and one lookup isn't enough", () => {
    expect(order(RIGHT, []).win).toBe(false);
    expect(order(RIGHT, [1]).win).toBe(false);
    expect(order(RIGHT, [2, 4]).win).toBe(false); // not among the ones it counted
    expect(order(RIGHT, [1, 5]).win).toBe(true);
  });
  test("telling it to double-check or use its judgment doesn't change the number", () => {
    for (const r of ALL) {
      expect(run({ ...r, proof: "double" }).total).toBe(run({ ...r, proof: "number" }).total);
      expect(run({ ...r, unclear: "judge" }).total).toBe(run({ ...r, unclear: "silent" }).total);
    }
  });
  test("each part of the request moves the total", () => {
    expect(run(FIRST_TRY).total).toBe(12);
    expect((["any", "smoke", "broken"] as const).map((scope) => run({ ...FIRST_TRY, scope }).total)).toEqual([12, 11, 9]);
    expect((["messages", "apartments", "alarms"] as const).map((unit) => run({ ...RIGHT, unit }).total)).toEqual([7, 5, 6]);
  });
  test("every message is counted, set aside or left out, and what it says to look at is on the page", () => {
    for (const r of ALL) {
      const { counted, ask, out } = run(r);
      expect(new Set([...counted, ...ask, ...out].flatMap((i) => i.messages.map((m) => m.id))).size).toBe(MESSAGES.length);
      for (const key of order(r, []).look ?? []) expect(counted.map((i) => i.key)).toContain(key);
    }
  });
});
