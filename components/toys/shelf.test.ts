import { describe, expect, test } from "vitest";
import { agreed, CHANGES, decided, fileNow, JOBS, PLACES, reads, RULES, sorted, START, weekLater, work, wrongIn, type Choice, type Decisions, type PlaceId, type Shelves } from "./shelf-model";

const places = PLACES.map((p) => p.id);
const every: Shelves[] = RULES.reduce<Partial<Shelves>[]>((all, r) => all.flatMap((s) => places.map((p) => ({ ...s, [r.id]: p }))), [{}]) as Shelves[];
const RIGHT: Shelves = { greeting: "team", amounts: "team", names: "company", spanish: "mine", notes: "here" };
const job = (id: string) => JOBS.find((j) => j.id === id)!;

describe("rules in files", () => {
  test("only one of the 1,024 arrangements gets all four jobs right", () => {
    expect(every).toHaveLength(1024);
    expect(every.filter(sorted)).toEqual([RIGHT]);
  });
  test("putting everything in one file never works, and the story starts with one that doesn't", () => {
    for (const p of places) expect(sorted(Object.fromEntries(RULES.map((r) => [r.id, p])) as Shelves)).toBe(false);
    expect(wrongIn(START, job("youMail"))).toBe(0); // it looks fine from where you sit
    expect(wrongIn(START, job("noor"))).toBe(3);
  });
  test("each agent reads all the files that apply to it", () => {
    expect(reads(RIGHT, job("youMail"))).toHaveLength(5);
    expect(reads(RIGHT, job("noor"))).toEqual(["greeting", "amounts", "names"]);
    expect(reads(RIGHT, job("ines"))).toEqual(["names"]);
    expect(reads(RIGHT, job("youBudget"))).toEqual(["names", "spanish"]);
  });
  test("a personal preference in the project's file bothers Noor", () => {
    expect(work({ ...RIGHT, spanish: "team" }, job("noor")).filter((l) => l.bad).map((l) => l.rule)).toEqual(["spanish"]);
  });
  test("every wrong place for a rule is seen in somebody's work", () => {
    for (const r of RULES) for (const p of places) if (p !== RIGHT[r.id]) expect(JOBS.some((j) => wrongIn({ ...RIGHT, [r.id]: p as PlaceId }, j)), `${r.id} in ${p}`).toBe(true);
  });
});

describe("changes to the shared file", () => {
  const choices: Choice[] = ["asked", "reworded", "no"];
  const all = CHANGES.reduce<Decisions[]>((ds, c) => ds.flatMap((d) => choices.flatMap((choice) => [{}, { shown: true as const }].map((s) => ({ ...d, [c.id]: { choice, ...s } })))), [{}]);
  test("wins only with the right line each time, shown to the team before it goes in", () => {
    const wins = all.filter(agreed);
    expect(new Set(wins.map((d) => CHANGES.map((c) => d[c.id].choice).join()))).toEqual(new Set(["asked,reworded,reworded,no"]));
    for (const d of wins) for (const c of CHANGES.slice(0, 3)) expect(d[c.id].shown).toBe(true);
    expect(wins).toHaveLength(2); // keeping a line needs no showing
  });
  test("doing the same thing every time loses", () => {
    for (const choice of choices) expect(agreed(Object.fromEntries(CHANGES.map((c) => [c.id, { choice, shown: true as const }])))).toBe(false);
  });
  test("skipping the team is what the result talks about", () => {
    const d: Decisions = { allergies: { choice: "asked" } };
    expect(weekLater(d)[0]).toMatchObject({ ok: false, surprise: expect.stringContaining("Kofi") });
    expect(decided(d)).toBe(false);
  });
  test("the file shows what goes in and what comes out", () => {
    expect(fileNow({}).every((l) => !l.is)).toBe(true);
    expect(fileNow({ handful: { choice: "asked" }, length: { choice: "reworded" } })).toEqual([
      { text: CHANGES[3].line, is: "gone" },
      { text: expect.stringContaining("cooks"), is: undefined },
      { text: "Keep welcome emails under 100 words.", is: "new" },
    ]);
  });
});
