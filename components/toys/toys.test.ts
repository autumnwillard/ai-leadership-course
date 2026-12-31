import { describe, expect, test } from "vitest";
import { LINES, score as triggerScore } from "./trigger-model";
import { DAY, queueAt, queueSolved, simulateQueue } from "./queue-model";
import { draft, notesFor, problems, type Places } from "./notes-model";
import { cheapest, cost } from "./trust-model";

const end = (a: number, m: number, l: boolean) => queueAt(simulateQueue(a, m, l), DAY);

describe("queue toy", () => {
  test("adding agents grows the pile, not what ships", () => {
    expect(end(4, 20, false).shipped).toHaveLength(end(2, 20, false).shipped.length);
    expect(end(4, 20, false).waiting).toBeGreaterThan(end(2, 20, false).waiting);
  });
  test("rushing lets mistakes through", () => expect(end(3, 5, false).missed).toBeGreaterThan(0));
  test("only the lighter lane reaches the goal", () => {
    const wins = [];
    for (let a = 1; a <= 8; a++) for (let m = 5; m <= 30; m += 5) for (const l of [false, true]) if (queueSolved(end(a, m, l))) wins.push(l);
    expect(wins.length).toBeGreaterThan(0);
    expect(wins).not.toContain(false);
  });
});

describe("notes toy", () => {
  const best: Places = { point: "claude", names: "claude", dates: "claude", raj: "prompt", steps: "skill" };
  test("one arrangement, and only one, has no problems", () => {
    const at = ["prompt", "claude", "skill"] as const;
    const clean: Places[] = [];
    for (const point of at) for (const names of at) for (const dates of at) for (const raj of at) for (const steps of at) {
      const p = { point, names, dates, raj, steps };
      if (problems(p) === 0) clean.push(p);
    }
    expect(clean).toEqual([best]);
  });
  test("a prompt is gone by the next session", () => {
    expect(notesFor({ ...best, names: "prompt" }, 0)).toContain("names");
    expect(draft({ ...best, names: "prompt" }, 1).some((l) => l.problem === "Named a customer")).toBe(true);
  });
});

describe("trust toy", () => {
  test("the best setting depends on the task", () => {
    expect(cheapest("digest")).toBe("sampled");
    expect(cheapest("tickets")).toBe("filtered");
    expect(cheapest("emails")).toBe("checked");
  });
  test("not looking always costs more than a sample", () => {
    for (const t of ["digest", "tickets", "emails"] as const) expect(cost(t, "alone").total).toBeGreaterThan(cost(t, "sampled").total);
  });
  test("the script stops known mistakes and lets a new kind through", () => {
    expect(cost("emails", "filtered").caught).toEqual([9, 23]);
    expect(cost("emails", "filtered").cleanup).toBeGreaterThan(0);
  });
});

describe("skill trigger", () => {
  test("has exactly one description that opens the skill for follow-ups and nothing else", () => {
    const wins: string[][] = [];
    for (let mask = 0; mask < 1 << LINES.length; mask++) {
      const on = LINES.filter((_, i) => mask & (1 << i)).map((l) => l.id);
      const s = triggerScore(new Set(on));
      if (!s.missed && !s.barged) wins.push(on);
    }
    expect(wins).toEqual([["what", "when", "nick", "not"]]);
  });
});
