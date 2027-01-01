import { describe, expect, test } from "vitest";
import { FIRST_TRY, MESSAGES, NEEDED, order, run, type Request } from "./brief-model";

const ALL: Request[] = (["messages", "apartments", "alarms"] as const).flatMap((unit) =>
  (["any", "smoke", "broken"] as const).flatMap((scope) => (["silent", "judge", "ask"] as const).flatMap((unclear) => (["silent", "vague", "told"] as const).flatMap((known) => (["number", "double", "show"] as const).map((proof) => ({ unit, scope, unclear, known, proof }))))),
);
const RIGHT: Request = { unit: "alarms", scope: "broken", unclear: "ask", known: "told", proof: "show" };
const everything = MESSAGES.map((m) => m.id);

describe("brief toy", () => {
  test("only one of the 243 requests wins", () => {
    expect(ALL.filter((r) => order(r, everything).win)).toEqual([RIGHT]);
  });
  test("the right number never comes from the wrong count", () => {
    expect(NEEDED).toBe(4);
    for (const r of ALL) expect(run(r).total === NEEDED).toBe(r.unit === "alarms" && r.scope === "broken" && r.unclear === "ask" && r.known === "told");
  });
  test("ordering without looking anything up doesn't win, and one lookup isn't enough", () => {
    expect(order(RIGHT, []).win).toBe(false);
    expect(order(RIGHT, [5]).win).toBe(false);
    expect(order(RIGHT, [1, 3]).win).toBe(false); // not among the ones it counted
    expect(order(RIGHT, [5, 8]).win).toBe(true);
  });
  test("telling it to double-check or use its judgment doesn't change the number", () => {
    for (const r of ALL) {
      expect(run({ ...r, proof: "double" }).total).toBe(run({ ...r, proof: "number" }).total);
      expect(run({ ...r, unclear: "judge" }).total).toBe(run({ ...r, unclear: "silent" }).total);
    }
  });
  test("the agent can't work out which alarms you replaced unless you tell it", () => {
    for (const r of ALL) expect(run({ ...r, known: "vague" }).total).toBe(run({ ...r, known: "silent" }).total);
    expect(run({ ...RIGHT, known: "silent" }).total).toBe(6);
    const untold = order({ ...RIGHT, known: "silent" }, everything);
    expect(untold).toMatchObject({ win: false, look: ["a1"] });
    expect(untold.say).toContain("How would the agent know?");
  });
  test("each part of the request moves the total", () => {
    expect(run(FIRST_TRY).total).toBe(12);
    expect((["any", "smoke", "broken"] as const).map((scope) => run({ ...FIRST_TRY, scope }).total)).toEqual([12, 11, 9]);
    expect((["messages", "apartments", "alarms"] as const).map((unit) => run({ ...RIGHT, unit }).total)).toEqual([3, 3, 4]);
  });
  test("every message is counted, set aside or left out, and what it says to look at is on the page", () => {
    for (const r of ALL) {
      const { counted, ask, out } = run(r);
      expect(new Set([...counted, ...ask, ...out].flatMap((i) => i.messages.map((m) => m.id))).size).toBe(MESSAGES.length);
      for (const key of order(r, []).look ?? []) expect(counted.map((i) => i.key)).toContain(key);
    }
  });
});
