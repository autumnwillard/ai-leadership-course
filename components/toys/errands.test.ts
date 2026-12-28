import { describe, expect, test } from "vitest";
import { ALL_HERE, conversation, ending, JOBS, NOON, pages, reasons, slots, TALK, wins, wrong, type JobId, type Plan } from "./errands-model";

const sending = (...ids: JobId[]): Plan => ({ ...ALL_HERE, ...Object.fromEntries(ids.map((id) => [id, "subagent"])) });
const everyPlan = Array.from({ length: 2 ** JOBS.length }, (_, n) => sending(...JOBS.filter((_, i) => n & (1 << i)).map((j) => j.id)));
const best = sending("tickets", "calls", "rivals");
const everything = sending(...JOBS.map((j) => j.id));

describe("errands toy", () => {
  test("only one plan wins: send the three long reads and keep the rest", () => {
    expect(everyPlan.filter(wins)).toEqual([best]);
    expect(ending(best)).toBeLessThan(NOON);
  });
  test("keeping everything loses because it's too slow, with the reading piled up", () => {
    expect(slots(ALL_HERE).map(wrong)).toEqual([undefined, undefined, undefined, "Unfinished", "Not started", "Not started"]);
    expect(reasons(ALL_HERE)).toHaveLength(1);
    expect(reasons(ALL_HERE)[0]).toContain("still reading the call notes, and 2 jobs hadn't been started");
    expect(pages(ALL_HERE, NOON)).toBeGreaterThan(500);
  });
  test("sending everything finishes in time, but three jobs come back wrong", () => {
    expect(ending(everything)).toBeLessThan(NOON);
    expect(slots(everything).map(wrong)).toEqual(["Too late", undefined, "Wrong plan", undefined, "Only one version", undefined]);
    expect(reasons(everything)).toHaveLength(3);
  });
  test("a subagent's reading never reaches the conversation, only its report", () => {
    expect(pages(best, NOON)).toBe(TALK + 1 + 2 + 3 + 3);
    expect(conversation(best, 79).filter((l) => l.kind === "report")).toHaveLength(0);
    expect(conversation(best, 80).filter((l) => l.kind === "report").map((l) => l.id)).toEqual(["tickets"]);
  });
  test("a subagent takes longer than your agent would on the same job", () => {
    const here = slots(ALL_HERE), sent = slots(everything);
    here.forEach((s, i) => expect(sent[i].end).toBeGreaterThan(s.end - s.start));
  });
  test("every losing plan says why", () => {
    for (const p of everyPlan) expect(reasons(p).length > 0).toBe(!wins(p));
  });
});
