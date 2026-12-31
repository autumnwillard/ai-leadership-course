import { describe, expect, test } from "vitest";
import { asked, IDEAS, quarter, ROOM, WEEKS, weeksOf, type Choice, type Plan } from "./legalplan-model";

const ways: Choice[] = ["start", "change", "ask"];
const every = IDEAS.reduce<Plan[]>((all, i) => all.flatMap((p) => ways.map((c) => ({ ...p, [i.id]: c }))), [{} as Plan]);
const all = (c: Choice) => Object.fromEntries(IDEAS.map((i) => [i.id, c])) as Plan;
const good: Plan = { credit: "ask", france: "ask", slots: "ask", kate: "change", posters: "change", attack: "start", help: "start" };

describe("seven ideas and one lawyer", () => {
  test("doing the same with every idea never works", () => {
    for (const c of ways) expect(quarter(all(c)).good).toBe(false);
    expect(quarter(all("ask")).id).toBe("queue");
  });

  test("asking about the ideas that sound worst doesn't work", () => {
    expect(quarter({ ...all("start"), credit: "ask", attack: "ask", kate: "ask" }).id).toBe("pulled");
    expect(quarter({ ...good, attack: "ask", slots: "change" }).id).toBe("careful");
  });

  test("every good plan asks about credit, starts what's fine and leaves nothing hidden", () => {
    const wins = every.filter((p) => quarter(p).good);
    expect(wins.length).toBe(11); // of 2,187
    for (const p of wins) {
      expect(p.credit).toBe("ask");
      expect([p.attack, p.help]).toEqual(["start", "start"]);
      for (const id of ["france", "kate", "slots", "posters"] as const) expect(p[id]).not.toBe("start");
      expect(asked(p).length).toBeLessThanOrEqual(ROOM);
      expect(quarter(p).cost).toMatch(/^Finance spends/);
    }
  });

  test("all five endings can be reached", () => {
    expect(new Set(every.map((p) => quarter(p).id))).toEqual(new Set(["pulled", "queue", "careful", "small", "holds"]));
    expect(quarter(good).id).toBe("holds");
    expect(quarter({ ...good, france: "change", slots: "change" }).id).toBe("small");
  });

  test("the weeks add up, and a queue costs five weeks", () => {
    for (const i of IDEAS) for (const c of ways) {
      const { ready } = weeksOf(i, c, ROOM);
      expect(ready).toBeLessThanOrEqual(WEEKS);
      const { week } = i.then[c];
      if (week) expect(week).toBeGreaterThan(ready);
    }
    for (const i of IDEAS) expect(weeksOf(i, "ask", ROOM + 1).ready - weeksOf(i, "ask", ROOM).ready).toBe(5);
    expect(Math.max(...IDEAS.map((i) => weeksOf(i, "ask", ROOM + 1).ready))).toBeLessThanOrEqual(WEEKS);
  });
});
