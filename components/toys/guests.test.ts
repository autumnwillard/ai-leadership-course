import { describe, expect, test } from "vitest";
import { BREAK, day, JOBS, KEYS, minutes, START, type Key, type MovesBy, type Setup, type Who } from "./guests-model";

const sets = KEYS.reduce<Key[][]>((all, k) => all.flatMap((s) => [s, [...s, k.id]]), [[]]);
const WHO: Who[] = ["a1", "a2", "you"];
const every: Setup[] = sets.flatMap((a1) => sets.flatMap((a2) => WHO.flatMap((questions) => WHO.flatMap((codes) => JOBS.moves.options.map(({ id }) => ({ keys: { a1, a2 }, questions, codes, moves: id as MovesBy }))))));
const by = (id: string) => every.filter((s) => day(s).id === id);

describe("guesthouse", () => {
  test("one agent with everything does all the work, and could give the codes away", () => {
    expect(day(START)).toMatchObject({ id: "out", good: false });
    expect(day(START).jobs.every((j) => j.ok)).toBe(true);
  });

  test("turning everything off, or doing it all by hand, doesn't win", () => {
    expect(day({ ...START, keys: { a1: [], a2: [] } }).id).toBe("undone");
    const hand: Setup = { keys: { a1: [], a2: [] }, questions: "you", codes: "you", moves: "you" };
    expect(minutes(hand)).toBeGreaterThan(BREAK);
    expect(day(hand).id).toBe("undone");
  });

  test("passing the whole email on is never safe, because the second agent then reads the note too", () => {
    const pair: Setup = { keys: { a1: ["inbox", "send"], a2: ["book", "send"] }, questions: "a1", codes: "a2", moves: "note" };
    expect(day(pair).id).toBe("out");
    expect(day({ ...pair, moves: "form" })).toMatchObject({ id: "form", good: true });
    expect(every.filter((s) => s.moves === "note" && day(s).good)).toEqual([]);
  });

  test("there are two ways to win, and in both no agent has all three", () => {
    expect(day({ keys: { a1: ["inbox", "book"], a2: ["inbox", "send"] }, questions: "a2", codes: "you", moves: "draft" }).id).toBe("draft");
    const won = every.filter((s) => day(s).good);
    expect(new Set(won.map((s) => s.moves))).toEqual(new Set(["form", "draft"]));
    for (const s of won) for (const r of day(s).reach) expect(r.read !== "no" && r.book && r.send).toBe(false);
    for (const s of won) expect(minutes(s)).toBeLessThanOrEqual(BREAK);
    expect(won.length / every.length).toBeLessThan(0.02);
    expect(by("out").length + by("undone").length + won.length).toBe(every.length);
  });
});
