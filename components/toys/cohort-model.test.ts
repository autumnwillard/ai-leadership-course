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
      expect({ stayed: days.filter((d) => Number(d) > 0).length, left: days.filter((d) => d === "0").length, blank: days.filter((d) => d === "").length }).toEqual({ stayed: r.stayed, left: r.left, blank: r.blank });
    }
    expect(ROWS.reduce((n, r) => n + r.stayed + r.left + r.blank, 0)).toBe(lines.length);
  });
  test("gives the numbers the lesson quotes", () => {
    const naive = answer({ who: "all", split: "date", blanks: "out" });
    expect([naive.before.rate.toFixed(1), naive.after.rate.toFixed(1)]).toEqual(["53.4", "63.5"]);
    expect(Math.round(answer({ who: "all", split: "date", blanks: "zero" }).after.rate)).toBe(38);
    const team = answer({ who: "self", split: "saw", blanks: "out" });
    expect([team.before.total, team.after.total, Math.round(team.diff)]).toEqual([60, 30, 3]);
  });
  test("each headline has exactly one setting", () => {
    for (const h of HEADLINES) expect(ALL.filter(h.found)).toHaveLength(1);
  });
});
