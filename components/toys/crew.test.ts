import { describe, expect, it } from "vitest";
import { AGENTS, ALLOWED, BUDGET, DONE, JOBS, morning, PARTS, run, START, type End, type JobId, type Setup, type Setups, type Who } from "./crew-model";

const WHO: Who[] = ["one", "four", "twelve"], END: End[] = ["none", "made", "source"];
const every: Setup[] = WHO.flatMap((who) => [false, true].flatMap((look) => END.map((end) => ({ who, look, end }))));
/** Every morning you can choose. You can only read one result yourself. */
const mornings: Setups[] = every.flatMap((prices) => every.flatMap((tickets) => every.map((longer) => ({ prices, tickets, longer })))).filter((s) => Object.values(s).filter((x) => x.look).length <= 1);
const same = (s: Setup): Setups => ({ prices: s, tickets: s, longer: s });
const good = mornings.filter((m) => morning(m).won);

describe("crew", () => {
  it("can't be won by treating all three jobs the same", () => {
    expect(morning(same(START)).kind).toBe("bad");
    for (const s of every) expect(morning(same(s)).won, JSON.stringify(s)).toBe(false);
  });

  it("can't afford the biggest crew and the most careful check for everything", () => {
    const m = morning(same({ who: "twelve", look: false, end: "source" }));
    expect(m.spent).toBeGreaterThan(BUDGET);
  });

  it("copies the lead's mistake into every part, and a check against the instructions passes it", () => {
    for (const id of ["prices", "tickets"] as JobId[])
      for (const who of ["four", "twelve"] as Who[]) {
        const r = run(id, { who, look: false, end: "made" });
        expect(r.parts.every((p) => p === "copied")).toBe(true);
        expect(r.told).toContain("all 12 match");
        expect(r.back).toBe(0);
        expect(run(id, { who, look: true, end: "none" }).ok).toBe(true);
        expect(run(id, { who, look: false, end: "source" }).wrong).toBe(0);
      }
  });

  it("wins only with crews for the reading, one agent for the app, and a look or a source check on both crews", () => {
    for (const m of good) {
      expect(m.longer.who).toBe("one");
      for (const s of [m.prices, m.tickets]) {
        expect(s.who).not.toBe("one");
        expect(s.look || s.end === "source").toBe(true);
      }
    }
    expect(good.length / mornings.length).toBeLessThan(0.03);
  });

  it("never gets the app right with a crew, whoever checks it", () => {
    for (const s of every.filter((s) => s.who !== "one")) expect(run("longer", s).wrong).toBeGreaterThan(ALLOWED);
  });

  it("has three kinds of good morning, and each gives something up", () => {
    const four = (look: boolean, end: End): Setup => ({ who: "four", look, end });
    const alone = (end: End): Setup => ({ who: "one", look: false, end });
    const cheap = morning({ prices: four(true, "none"), tickets: four(false, "source"), longer: alone("none") });
    const twice = morning({ prices: four(false, "source"), tickets: four(false, "source"), longer: alone("none") });
    const clean = morning({ prices: four(true, "source"), tickets: four(false, "source"), longer: alone("source") });
    expect([cheap.kind, cheap.spent, cheap.wrong]).toEqual(["cheap", 34, 2]);
    expect([twice.kind, twice.spent, twice.wrong, twice.again]).toEqual(["twice", 49, 1, 15]);
    expect([clean.kind, clean.spent, clean.wrong]).toEqual(["clean", 46, 0]);
    expect(new Set(good.map((m) => morning(m).kind))).toEqual(new Set(["cheap", "twice", "clean"]));
    // Nothing is both the cheapest and free of mistakes.
    expect(Math.min(...good.map((m) => morning(m).spent))).toBe(34);
    expect(Math.min(...good.filter((m) => morning(m).wrong === 0).map((m) => morning(m).spent))).toBe(46);
  });

  it("is a real race: one agent can't finish the reading, and four can, even if they have to do it twice", () => {
    for (const id of ["prices", "tickets"] as JobId[]) expect(run(id, { who: "one", look: false, end: "source" }).worst).toBe("undone");
    const byOne = PARTS / DONE; // in mornings
    expect(byOne).toBeGreaterThan(1.5);
    expect((2 * byOne) / AGENTS.four).toBeLessThan(1);
  });

  it("always has a sentence for what happened", () => {
    for (const j of JOBS) for (const s of every) expect(j.then[run(j.id, s).worst].length).toBeGreaterThan(20);
  });
});
