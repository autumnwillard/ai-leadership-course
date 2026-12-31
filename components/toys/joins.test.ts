import { describe, expect, it } from "vitest";
import { AFTER, darkAt, JOBS, JOINERS, whoCan, type Leaver } from "./joins-model";

const LEAVERS: Leaver[] = ["Ruth", "Kofi"];
const lit = (l: Leaver) => JOINERS.filter((j) => !darkAt(2, l, j.id).length).map((j) => j.id);

describe("who joins next", () => {
  it("looks fine today, whoever leaves later and whoever joins", () => {
    for (const l of LEAVERS) for (const j of [undefined, ...JOINERS.map((x) => x.id)]) expect(darkAt(0, l, j)).toEqual([]);
  });
  it("has a different answer for each team", () => {
    expect(lit("Ruth")).toEqual(["amir"]);
    expect(lit("Kofi")).toEqual(["jo"]);
  });
  it("shows the gap if nobody joins", () => {
    expect(darkAt(1, "Ruth").map((j) => j.id)).toEqual(["kitchens", "odd"]);
    expect(darkAt(1, "Kofi").map((j) => j.id)).toEqual(["agents"]);
  });
  it("makes the most experienced person the best for one year and not for two", () => {
    expect(darkAt(1, "Ruth", "vera")).toEqual([]);
    expect(darkAt(2, "Ruth", "vera")).toHaveLength(2);
    expect(JOBS.filter((j) => whoCan(j.id, 1, "Kofi", "vera").includes("Vera"))).toHaveLength(3);
  });
  it("says what each choice means", () => {
    for (const l of LEAVERS) for (const j of JOINERS) expect(AFTER[l][j.id].length).toBeGreaterThan(40);
  });
});
