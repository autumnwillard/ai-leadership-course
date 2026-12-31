import { describe, expect, it } from "vitest";
import { ending, follow, KINDS, MAX_WRONG, MINUTES, ORDERS, PILE, run, START, STEPS, total, trip, WORKERS, worthOpening, type Machine } from "./chain-model";
import { askAI, ORDER, programPrice, RIGHT, TIMES } from "./twenty-model";

const make = (read: Machine["read"], add: Machine["add"], spot: Machine["spot"], answer: Machine["answer"]): Machine => ({ read, add, spot, answer });
const every = WORKERS.flatMap((a) => WORKERS.flatMap((b) => WORKERS.flatMap((c) => WORKERS.map((d) => make(a, b, c, d))))).map((m) => ({ m, r: run(m), end: ending(m) }));

describe("chain", () => {
  it("has 100 orders, and the shop's own arithmetic is right", () => {
    expect(PILE).toHaveLength(100);
    for (const k of KINDS) expect(PILE.filter((x) => x === k)).toHaveLength(ORDERS[k].count);
    expect(total({ blue: 4, cheddar: 5, goat: 6 })).toBeCloseTo(207.8);
    expect(total({ blue: 2, goat: 6 })).toBe(92);
  });

  it("can be won in exactly two ways, out of 81", () => {
    const wins = every.filter((e) => e.end === "numbers" || e.end === "words");
    expect(wins.map((e) => e.m)).toEqual([make("ai", "program", "program", "person"), make("ai", "program", "ai", "person")]);
  });

  it("makes each good ending cost something different", () => {
    const numbers = run(make("ai", "program", "program", "person")), words = run(make("ai", "program", "ai", "person"));
    expect([numbers.wrong, numbers.minutes]).toEqual([2, 65]);
    expect([words.wrong, words.minutes]).toEqual([3, 30]);
    const lost = (r: typeof words) => KINDS.filter((k) => r.trips[k].state === "wrong");
    expect(lost(numbers)).toEqual(["soap", "closing"]);
    expect(lost(words)).toEqual(["typo", "owes", "misread"]);
    // The lesson says that using both spotters would take more time than there is.
    const stopped = KINDS.filter((k) => ORDERS[k].program || ORDERS[k].ai).reduce((n, k) => n + ORDERS[k].count, 0);
    expect(stopped * 5).toBeGreaterThan(MINUTES);
  });

  it("loses with one kind of worker everywhere", () => {
    const ai = run(START), person = run(make("person", "person", "person", "person")), program = run(make("program", "program", "program", "program"));
    expect(ending(START)).toBe("wrong");
    expect([ai.right, ai.wrong, ai.minutes]).toEqual([89, 11, 0]);
    expect(program.stuck).toBe(60);
    expect(person.late).toBeGreaterThan(60);
  });

  it("loses with a person looking at everything, at any step", () => {
    for (const { m, end } of every) if (m.read === "person" || m.add === "person" || m.spot === "person") expect(["late", "stuck"]).toContain(end);
  });

  it("accounts for every order, and never uses more time than there is", () => {
    for (const { r } of every) {
      expect(r.right + r.wrong + r.stuck + r.late).toBe(100);
      expect(r.minutes).toBeLessThanOrEqual(MINUTES);
      for (const o of r.orders) expect(!!o.at).toBe(o.state !== "right");
      expect(worthOpening(r)).toHaveLength(5);
      // An order that nobody got to is never shown as if it came out right.
      for (const k of worthOpening(r)) if (r.orders.some((o) => o.kind === k && o.state === "late")) expect(follow(r, k).lines.at(-1)!.says).toContain("Still waiting");
    }
    expect(MAX_WRONG).toBe(3);
  });

  it("stops a misread order only when somebody misread it", () => {
    expect(trip("misread", make("person", "program", "program", "person")).lines).toHaveLength(3);
    expect(trip("misread", make("ai", "program", "program", "person")).lines).toHaveLength(4);
    for (const s of STEPS) expect(START[s]).toBe("ai");
  });
});

describe("twenty", () => {
  it("has the program wrong every time until its rule is fixed, and then right every time", () => {
    expect(RIGHT).toBe(total(ORDER));
    expect(RIGHT).toBe(170);
    expect(programPrice(false)).toBe(188);
    expect(programPrice(true)).toBe(170);
    // Orders that aren't exactly $180 never showed the mistake.
    for (const sum of [100, 179, 181, 240]) expect(programPrice(false, sum)).toBe(programPrice(true, sum));
  });

  it("has AI slip in every round, in a different place each time", () => {
    const slips = (round: number, careful: boolean) => askAI(round, careful).flatMap((p, i) => (p === RIGHT ? [] : [i]));
    for (let round = 0; round < 30; round++) {
      expect(askAI(round, false)).toHaveLength(TIMES);
      expect(slips(round, false)).toHaveLength(2);
      expect(slips(round, true)).toHaveLength(1);
      expect(slips(round, false)).not.toEqual(slips(round + 1, false));
    }
  });
});
