import { describe, expect, test } from "vitest";
import { FILE, fileSize, JOBS, right, ROOM, run, START, verdict, won, type Fate, type Fates, type LineId } from "./prune-model";

const all = (fate: Fate) => Object.fromEntries(FILE.map((l) => [l.id, fate])) as Fates;
const GOOD: Fates = { folders: "delete", good: "delete", price: "delete", nora: "delete", short: 1, lights: "keep", seats: "keep", steps: "skill" };
const every: Fates[] = FILE.reduce<Partial<Fates>[]>((xs, l) => xs.flatMap((x) => (["keep", "delete", "skill", ...l.rewordings.keys()] as Fate[]).map((v) => ({ ...x, [l.id]: v }))), [{}]) as Fates[];
const bad = (f: Fates) => run(f).filter((w) => !right(w)).map((w) => w.job);

describe("prune toy", () => {
  test("you can only win by treating each line the way it needs", () => {
    const wins = every.filter((f) => won(run(f)));
    expect(wins.length).toBeGreaterThan(0);
    for (const w of wins) {
      expect(w.short).toBe(1); // a number you can check
      expect(["keep", 0]).toContain(w.lights);
      expect(w.seats).toBe("keep");
      expect(w.steps).toBe("skill");
      expect(w.nora).toBe("delete");
      expect(["delete", 0]).toContain(w.price); // gone, or pointing at the price list
      expect(["delete", "skill"]).toContain(w.folders);
      expect(fileSize(w)).toBeLessThanOrEqual(ROOM);
    }
    expect(won(run(GOOD))).toBe(true);
  });
  test("keeping, deleting or moving everything loses all three jobs", () => {
    for (const fate of ["keep", "delete", "skill"] as Fate[]) expect(bad(all(fate)).length).toBeGreaterThanOrEqual(2);
    expect(bad(all("keep"))).toHaveLength(3);
    expect(bad(all("delete"))).toHaveLength(3);
  });
  test("cutting the dull line about the seating plan breaks one job", () => expect(bad({ ...GOOD, seats: "delete" })).toEqual(["school"]));
  test("moving a rule to the skill hides it from the other jobs", () => {
    expect(bad({ ...GOOD, lights: "skill" })).toEqual(["email", "school"]);
    expect(bad({ ...GOOD, nora: "skill" })).toEqual(["program"]);
  });
  test("an @ link is as heavy as what it links to, and IMPORTANT doesn't help", () => {
    expect(fileSize({ ...START, steps: 0, folders: 0 })).toBe(fileSize(START));
    expect(bad({ ...START, lights: 0 })).toEqual(bad(START));
    expect(bad({ ...GOOD, short: 0 })).toEqual(["email"]);
  });
  test("the crowded file starts at 25 lines, and every fate has a verdict", () => {
    expect(fileSize(START)).toBe(25);
    expect(JOBS.map((j) => j.id)).toEqual(run(START).map((w) => w.job));
    expect(verdict(all("delete"), run(all("delete")))).toContain("empty");
    expect((Object.keys(START) as LineId[]).length).toBe(FILE.length);
  });
});
