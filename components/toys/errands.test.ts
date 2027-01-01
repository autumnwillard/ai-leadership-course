import { describe, expect, test } from "vitest";
import { ALL_HERE, clock, conversation, ending, JOBS, NOON, pages, reasons, slots, spare, TALK, wins, wrong, type Plan, type Where } from "./errands-model";

const WHERE: Where[] = ["here", "subagent", "fork"];
const all = (where: Where) => Object.fromEntries(JOBS.map((j) => [j.id, where])) as Plan;
const everyPlan = JOBS.reduce<Plan[]>((plans, j) => plans.flatMap((p) => WHERE.map((w) => ({ ...p, [j.id]: w }))), [ALL_HERE]);
const best: Plan = { invite: "here", tickets: "subagent", calls: "fork", opening: "here", rivals: "subagent", check: "subagent" };
const tags = (p: Plan) => slots(p).map(wrong);

describe("errands toy", () => {
  test("each place is right for something, and no plan wins with only one or two of them", () => {
    expect(wins(best)).toBe(true);
    const good = everyPlan.filter(wins);
    for (const p of good) {
      expect([p.opening, p.calls, p.check]).toEqual(["here", "fork", "subagent"]);
      expect(p.tickets).not.toBe("here");
      expect(p.rivals).not.toBe("here");
      expect(p.invite).not.toBe("subagent");
    }
    expect(good).toHaveLength(8);
    expect(good.filter((p) => spare(p).length === 0).every((p) => p.tickets === "subagent" && p.rivals === "subagent")).toBe(true);
  });
  test("keeping everything loses because it's too slow, with the reading piled up", () => {
    expect(tags(ALL_HERE)).toEqual([undefined, undefined, "Unfinished", "Not started", "Not started", "Not started"]);
    expect(reasons(ALL_HERE)).toHaveLength(1);
    expect(reasons(ALL_HERE)[0]).toContain("still reading the call notes, and 3 jobs hadn't been started");
    expect(pages(ALL_HERE, NOON)).toBeGreaterThan(500);
  });
  test("a new subagent for everything finishes in time, but three jobs come back wrong", () => {
    expect(ending(all("subagent"))).toBeLessThan(NOON);
    expect(tags(all("subagent"))).toEqual(["Wrong meeting", undefined, "Wrong clinics", "Only one version", undefined, undefined]);
    expect(reasons(all("subagent"))).toHaveLength(3);
  });
  test("a fork for everything gets the context right, and loses the back-and-forth and the fresh look", () => {
    expect(tags(all("fork"))).toEqual([undefined, undefined, undefined, "Only one version", undefined, "Mistake missed"]);
  });
  test("with time to spare, your own agent still misses its own mistake", () => {
    expect(tags({ ...best, check: "here" })).toEqual([undefined, undefined, undefined, undefined, undefined, "Mistake missed"]);
  });
  test("a fork works where a new subagent would do, and the toy can say so", () => {
    expect(spare({ ...best, tickets: "fork" }).map((s) => s.id)).toEqual(["tickets"]);
    expect(wins({ ...best, tickets: "fork" })).toBe(true);
    expect(spare(best)).toEqual([]);
  });
  test("what's read elsewhere never reaches the conversation, only the report", () => {
    expect(pages(best, NOON)).toBe(TALK + 1 + 3 + 4);
    const reports = (t: number) => conversation(best, t).filter((l) => l.kind === "report").map((l) => l.id);
    expect(reports(4)).toEqual([]);
    expect(reports(8)).toEqual(["check", "tickets", "calls"]);
  });
  test("the times are ones an agent could manage: a one-line fix takes a minute, and no read takes ten", () => {
    for (const j of JOBS) if (j.id !== "opening") expect(j.mins).toBeLessThan(10);
    expect(slots(all("subagent"))[0].end).toBeLessThanOrEqual(2);
    expect([clock(0), clock(ending(best)), clock(NOON)]).toEqual(["11:45", "11:56", "12:00"]);
  });
  test("every losing plan says why", () => {
    for (const p of everyPlan) expect(reasons(p).length > 0).toBe(!wins(p));
  });
});
