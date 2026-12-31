import { describe, expect, test } from "vitest";
import { JOBS, PLACES, reads, RULES, sorted, START, work, wrongIn, type PlaceId, type Shelves } from "./shelf-model";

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
