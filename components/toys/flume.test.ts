import { describe, expect, it } from "vitest";
import { LIMIT, run, STEPS, week, WEEKS, type Setup, type StepId } from "./flume-model";

const subsets = <T,>(all: readonly T[]): T[][] => all.reduce<T[][]>((sets, x) => sets.flatMap((s) => [s, [...s, x]]), [[]]);
const STEP_SETS = subsets(STEPS.map((s) => s.id));
const FULL: StepId[] = ["say", "plan", "copy", "show"];
const BASE: StepId[] = ["copy", "show"];
const ids = (n: number, ...flaws: string[]) => WEEKS[n].filter((t) => flaws.includes(t.flaw)).map((t) => t.id);

describe.each([0, 1])("flume, week %i", (n) => {
  const every = STEP_SETS.flatMap((quick) => STEP_SETS.flatMap((careful) => subsets(WEEKS[n].map((t) => t.id)).map((picked) => ({ setup: { quick, careful } as Setup, picked, end: week(n, { quick, careful }, picked) }))));

  it("goes wrong four times in six if you only say “just fix it”", () => {
    const end = week(n, { quick: [], careful: [] }, []);
    expect([end.kind, end.wrong, end.before, end.mins]).toEqual(["wrong", 4, 0, 120]);
  });

  it("can't be won by treating every ticket the same", () => {
    for (const steps of STEP_SETS) expect(["wrong", "slow"]).toContain(week(n, { quick: steps, careful: steps }, []).kind);
    expect(week(n, { quick: FULL, careful: FULL }, []).kind).toBe("slow");
  });

  it("has three good endings that trade your minutes for waiting", () => {
    const ends = [FULL, ["plan", ...BASE] as StepId[], ["say", ...BASE] as StepId[]].map((careful) => week(n, { quick: BASE, careful }, ids(n, "vague", "cause")));
    expect(ends.map((e) => [e.kind, e.mins, e.days])).toEqual([["good", 60, 1], ["good", 54, 2], ["good", 46, 3]]);
  });

  it("is only won with a copy and proof on every ticket, and more than that on the one without a known cause", () => {
    const cause = ids(n, "cause")[0];
    const good = every.filter((e) => e.end.kind === "good");
    expect(good.length).toBeGreaterThan(10);
    for (const { setup, picked, end } of good) {
      expect(end.mins).toBeLessThanOrEqual(LIMIT);
      for (const t of WEEKS[n]) expect(setup[picked.includes(t.id) ? "careful" : "quick"]).toEqual(expect.arrayContaining(BASE));
      expect(setup[picked.includes(cause) ? "careful" : "quick"].length).toBeGreaterThan(2);
    }
    expect(good.length / every.length).toBeLessThan(0.02);
  });

  it("calls it luck when a ticket had no copy or no proof and nothing happened", () => {
    const end = week(n, { quick: ["copy"], careful: ["plan", ...BASE] }, ids(n, "vague", "cause", "slip"));
    expect([end.kind, end.wrong]).toEqual(["lucky", 0]);
  });

  it("has something to say for every result", () => {
    for (const t of WEEKS[n]) for (const s of STEP_SETS) expect(run(t, s).text, `${t.id} ${s}`).toBeTruthy();
  });
});
