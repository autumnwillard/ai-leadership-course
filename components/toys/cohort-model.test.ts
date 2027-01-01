import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { ALL, answer, HEADLINES, ROWS } from "./cohort-model";

describe("cohort toy", () => {
  test("counts match the lab's export", () => {
    const [head, ...lines] = readFileSync("labs/u2-2-data-analysis/usage-export.csv", "utf8").trim().split(/\r?\n/).map((l) => l.split(","));
    const col = (l: string[], k: string) => l[head.indexOf(k)];
    for (const r of ROWS) {
      const days = lines
        .filter((l) => col(l, "created") >= "2026-09-14" === r.late && (col(l, "signup_source") === "self_serve") === r.self && (col(l, "onboarding") === "checklist") === r.saw)
        .map((l) => col(l, "active_days_d22_28"));
      expect({ stayed: days.filter((d) => Number(d) > 1).length, once: days.filter((d) => d === "1").length, left: days.filter((d) => d === "0").length }).toEqual({ stayed: r.stayed, once: r.once, left: r.left });
    }
    const hadWeekFour = lines.filter((l) => col(l, "active_days_d22_28") !== "").length;
    expect(hadWeekFour).toBe(110); // the toy and the lesson say so
    expect(ROWS.reduce((n, r) => n + r.stayed + r.once + r.left, 0)).toBe(hadWeekFour);
  });
  test("gives the numbers the lesson quotes", () => {
    const oneDay = answer({ who: "self", split: "saw", days: "one" });
    expect([oneDay.before.stayed, oneDay.before.total, oneDay.after.stayed, oneDay.after.total, Math.round(oneDay.diff)]).toEqual([30, 60, 18, 30, 10]);
    const team = answer({ who: "self", split: "saw", days: "two" });
    expect([team.before.stayed, team.before.total, team.after.stayed, team.after.total, Math.round(team.diff)]).toEqual([30, 60, 16, 30, 3]);
  });
  test("two settings give Gwen's number, and one gives each of the others", () => {
    expect(HEADLINES.map((h) => ALL.filter(h.found).length)).toEqual([2, 1, 1]);
  });
});
