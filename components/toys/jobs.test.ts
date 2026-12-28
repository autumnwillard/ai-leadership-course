import { describe, expect, test } from "vitest";
import { BEFORE, BY_HAND, firstMonth, goodPlan, hours, IDS, planOf, report, verdict, type Plan, type Setup } from "./jobs-model";

const SETUPS: Setup[] = ["person", "draft", "sample"];
const ALL = IDS.reduce<Partial<Plan>[]>((plans, id) => plans.flatMap((p) => SETUPS.map((s) => ({ ...p, [id]: s }))), [{}]) as Plan[];
const GOOD = ALL.filter(goodPlan);
const OURS = planOf((id) => (id === "build" ? "person" : ["status", "notes", "reports"].includes(id) ? "draft" : "sample"));

describe("jobs toy", () => {
  test("the lesson's answer wins, and so do some close calls", () => {
    expect(BEFORE).toBe(33 * 60);
    expect(goodPlan(OURS)).toBe(true);
    expect(goodPlan({ ...OURS, recaps: "draft" })).toBe(true);
    expect(goodPlan({ ...OURS, feedback: "draft" })).toBe(true);
    expect(goodPlan({ ...OURS, status: "person" })).toBe(true);
    expect(ALL).toHaveLength(3 ** 7);
    expect(GOOD.length).toBeGreaterThan(4);
    expect(GOOD.length).toBeLessThan(ALL.length / 100);
  });
  test("treating every job the same never wins", () => {
    for (const s of SETUPS) expect(goodPlan(planOf(() => s))).toBe(false);
  });
  test("checking everything costs too much time", () => {
    const p = planOf((id) => (id === "build" ? "person" : "draft"));
    expect(report(p).every((r) => r.level === "stopped")).toBe(true);
    expect(goodPlan(p)).toBe(false);
  });
  test("every winning sort keeps the big decision and reads what could do real harm", () => {
    for (const p of GOOD) {
      expect(p.build).toBe("person");
      for (const id of ["status", "notes", "reports"] as const) expect(p[id]).not.toBe("sample");
      expect(p.feedback).not.toBe("person"); // so the job to start with is always on offer
    }
  });
  test("only sorting feedback answers both of Priya's questions, whichever way it was set up", () => {
    for (const p of GOOD) expect(IDS.filter((id) => p[id] !== "person" && firstMonth(p, id).win)).toEqual(["feedback"]);
  });
  test("every result says what happened", () => {
    expect(hours(BY_HAND).saved).toBe(0);
    for (const p of ALL) expect(verdict(p).length).toBeGreaterThan(20);
    expect(report(planOf(() => "sample")).map((r) => r.level)).toEqual(["serious", "serious", "serious", "serious", "small", "small", "small"]);
  });
});
