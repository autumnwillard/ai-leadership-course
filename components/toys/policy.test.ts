import { describe, expect, test } from "vitest";
import { eightWeeks, happens, LIMIT, OUT, OWNERS, RULES, START, unread, words, type OwnerId, type Page, type RuleId } from "./policy-model";

const GOOD: Record<RuleId, string> = { data: "clear", customers: "sender", accounts: "clear", agents: "clear", unsure: "clear", people: "legal", review: "clear" };
const WHO: Record<RuleId, OwnerId> = { data: "sam", customers: "sam", accounts: "you", agents: "marcus", unsure: "marcus", people: "you", review: "you" };
function page(ways: Partial<Record<RuleId, string>> = {}, owners: Partial<Record<RuleId, OwnerId>> | OwnerId = {}, extras: Page["extras"] = []): Page {
  const who = (id: RuleId) => (typeof owners === "string" ? owners : (owners[id] ?? WHO[id]));
  return { extras, lines: Object.fromEntries(RULES.map((r) => [r.id, { way: ways[r.id] ?? GOOD[r.id], owner: who(r.id) }])) as Page["lines"] };
}
const all = (way: string) => Object.fromEntries(RULES.map((r) => [r.id, r.ways.some((w) => w.id === way) ? way : "vague"])) as Record<RuleId, string>;

describe("good pages", () => {
  test("there are several, and each says what it cost", () => {
    const ends = [page(), page({ people: "none" }), page({ customers: "second" }), page({ accounts: OUT, agents: OUT })].map(eightWeeks);
    expect(ends.map((e) => e.id)).toEqual(["full", "full", "full", "short"]);
    expect(new Set(ends.map((e) => e.cost)).size).toBe(4);
    for (const e of ends) expect(e.cost).toBeTruthy();
  });
  test("the longest good page still fits, but not with the principles on top", () => {
    const long = page({ customers: "second" });
    expect(words(long)).toBeLessThan(LIMIT);
    expect(unread(long)).toEqual([]);
    expect(eightWeeks({ ...long, extras: ["principles"] }).id).toBe("unread");
  });
});

describe("pages that don't work", () => {
  test("the draft you start with helps nobody", () => expect(eightWeeks(START)).toMatchObject({ id: "vague", helped: 0 }));
  test("vague lines fail even with good owners", () => expect(eightWeeks(page(all("vague"))).id).toBe("vague"));
  test("bans get worked around", () => expect(eightWeeks(page({ data: "ban", accounts: "ban", agents: "ban" })).id).toBe("bans"));
  test("clear lines need one person each, and not the same one for all", () => {
    for (const o of Object.keys(OWNERS) as OwnerId[]) expect(eightWeeks(page({}, o)).id).toBe(["none", "team", "group"].includes(o) ? "nobody" : "busy");
  });
  test("leaving out what nobody would think to ask about isn't safe", () => {
    for (const id of ["data", "customers", "people", "review", "unsure"] as RuleId[]) expect(happens(id, page({ [id]: OUT })).ok).toBe(false);
  });
  test("a left-out line is only covered when the line for not being sure works", () => {
    expect(happens("agents", page({ agents: OUT, unsure: "vague" })).ok).toBe(false);
  });
  test("picking the same place in every list never wins", () => {
    for (const i of [0, 1, 2, 3]) expect(eightWeeks(page(Object.fromEntries(RULES.map((r) => [r.id, r.ways[i]?.id ?? OUT])))).good, `${i}`).toBe(false);
  });
});
