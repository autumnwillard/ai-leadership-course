import { describe, expect, test } from "vitest";
import { canFind, canMake, canSet, clueOf, CLUES, freeHours, friday, JOBS, known, LAST_WEEK, SCREENS, START, strip, WEEK, type ClueId, type Jobs, type Way, type Week } from "./week-model";

const WAYS: Way[] = ["keep", "hand", "drop"];
const everyJobs = JOBS.reduce<Jobs[]>((all, j) => all.flatMap((jobs) => WAYS.map((way) => ({ ...jobs, [j.id]: way }))), [LAST_WEEK]);
const pairs = CLUES.flatMap((a, i) => CLUES.slice(i).map((b) => [a.id, b.id] as ClueId[]));
const find = (w: Week, id: ClueId): Week => {
  expect(canFind(w, clueOf(id))).toBe(true);
  return { ...w, found: [...w.found, id] };
};
/** Everything you could have found out by Friday with these jobs. */
function reach(w: Week): Week[] {
  return [w, ...CLUES.filter((c) => canFind(w, c)).flatMap((c) => reach({ ...w, found: [...w.found, c.id] }))];
}

describe("week toy", () => {
  test("the week starts with one free hour", () => {
    expect(freeHours(START)).toBe(1);
    expect(strip(START)).toHaveLength(WEEK);
  });
  test("only one pair of clues ever answers Gwen, and only once both are found", () => {
    const wins = new Set<string>();
    for (const jobs of everyJobs) for (const w of reach({ ...START, jobs })) for (const told of pairs) if (friday(w, told).solved) wins.add(`${told}:${told.every((id) => known(w, id))}`);
    expect([...wins]).toEqual(["ellis,again:true"]);
  });
  test("last week's jobs leave no time to find out, and dropping what matters doesn't win", () => {
    const winning = everyJobs.filter((jobs) => reach({ ...START, jobs }).some((w) => friday(w, ["ellis", "again"]).win));
    expect(winning.length).toBeGreaterThan(1);
    expect(winning).not.toContainEqual(LAST_WEEK);
    for (const jobs of winning) {
      expect(jobs.choose).toBe("keep");
      for (const id of ["feedback", "plan", "update"] as const) expect(jobs[id]).not.toBe("drop");
      expect(JOBS.some((j) => jobs[j.id] === "hand")).toBe(true); // dropping alone never frees enough
    }
  });
  test("a careful week has time for every clue", () => {
    let w: Week = { ...START, jobs: { ...LAST_WEEK, feedback: "hand", plan: "hand", update: "hand", rivals: "hand", meeting: "drop" } };
    expect(freeHours(w)).toBe(8);
    for (const id of ["dara", "wren", "try", "ellis", "again"] as const) w = find(w, id);
    expect(friday(w, ["again", "ellis"]).win).toBe(true);
  });
  test("a week filled with new screens ends with plenty made and no answer", () => {
    let w: Week = { ...START, jobs: { ...LAST_WEEK, feedback: "hand", plan: "hand", update: "hand", rivals: "hand", meeting: "drop" } };
    while (canMake(w)) w = { ...w, made: w.made + 1 };
    expect(w.made).toBe(SCREENS.length);
    expect(freeHours(w)).toBe(0);
    expect(CLUES.some((c) => canFind(w, c))).toBe(false);
    expect(friday(w, []).solved).toBe(false);
  });
  test("hours you've spent can't be taken back for a job", () => {
    const w = find(START, "ellis");
    expect(canSet({ ...w, jobs: { ...w.jobs, plan: "hand" }, found: ["ellis", "try"] }, JOBS[1], "keep")).toBe(false);
    expect(canSet(w, JOBS[1], "hand")).toBe(true);
  });
  test("trying it Ellis's way needs the call and a first try", () => {
    const w: Week = { ...START, jobs: { ...LAST_WEEK, plan: "drop" } };
    expect(canFind({ ...w, found: ["try"] }, clueOf("again"))).toBe(false);
    expect(canFind({ ...w, found: ["ellis"] }, clueOf("again"))).toBe(false);
    expect(canFind({ ...w, found: ["ellis", "try"] }, clueOf("again"))).toBe(true);
  });
});
