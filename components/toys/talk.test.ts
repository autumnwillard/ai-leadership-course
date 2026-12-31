import { describe, expect, test } from "vitest";
import { deals, end, knows, moves, PEOPLE, person, say, TALK_TURNS, trust, type PersonId, type Said } from "./talk-model";

const play = (id: PersonId, ...ids: string[]) =>
  ids.reduce<Said[]>((log, m) => {
    expect(moves(person(id), log).map((x) => x.id)).toContain(m);
    return say(person(id), log, m);
  }, []);

/** Every conversation with somebody, and how likely it is if you pick at random. */
function every(id: PersonId) {
  const p = person(id);
  const out: { log: Said[]; deal: string; p: number; won: boolean }[] = [];
  (function walk(log: Said[], odds: number) {
    if (log.length === TALK_TURNS) {
      const ds = deals(p, log);
      for (const d of ds) out.push({ log, deal: d.id, p: odds / ds.length, won: end(p, log, d.id).won });
      return;
    }
    const next = moves(p, log);
    expect(next.length).toBeGreaterThanOrEqual(3);
    for (const m of next) walk(say(p, log, m.id), odds / next.length);
  })([], 1);
  return out;
}

describe.each(PEOPLE.map((p) => p.id))("talking to %s", (id) => {
  const p = person(id);
  const all = every(id);
  test("there are two good ways to end it, and both need what they were slow to say", () => {
    const won = all.filter((x) => x.won);
    expect(new Set(won.map((x) => x.deal)).size).toBe(2);
    for (const x of won) expect(knows(x.log)).toBe(true);
  });
  test("picking at random rarely works", () => {
    const odds = all.filter((x) => x.won).reduce((n, x) => n + x.p, 0);
    expect(odds).toBeGreaterThan(0.02);
    expect(odds).toBeLessThan(0.25);
  });
  test("winning the argument always costs something later", () => {
    const won = p.moves.filter((m) => m.flag === "won").map((m) => m.id);
    for (const x of all) if (x.log.some((s) => won.includes(s.move))) expect(x.won).toBe(false);
  });
  test("an untrue comfort raises trust now and costs you later, unless you take it back", () => {
    const m = p.moves.find((x) => x.flag === "promise");
    if (!m) return;
    expect(say(p, [], m.id)[0].change).toBe(1);
    const mend = p.moves.find((x) => x.mends)!.id;
    for (const x of all) if (x.log[0].move === m.id && x.won) expect(x.log.map((s) => s.move)).toContain(mend);
    expect(all.some((x) => x.log[0].move === m.id && x.won)).toBe(true);
  });
  test("always choosing the same place in the list, or the longest or shortest line, doesn't work", () => {
    type Pick = <T>(a: T[], text: (x: T) => string) => T;
    const picks: Pick[] = [
      ...[0, 1, 2, 3].map((n): Pick => (a) => a[Math.min(n, a.length - 1)]),
      (a, t) => [...a].sort((x, y) => t(x).length - t(y).length)[0],
      (a, t) => [...a].sort((x, y) => t(y).length - t(x).length)[0],
    ];
    for (const [i, pick] of picks.entries()) {
      let log: Said[] = [];
      while (log.length < TALK_TURNS) log = say(p, log, pick(moves(p, log), (m) => m.you).id);
      expect(end(p, log, pick(deals(p, log), (d) => d.text).id).won, `${id} ${i}`).toBe(false);
    }
  });
});

describe("each one needs something different", () => {
  test("the good conversations", () => {
    expect(end(person("lena"), play("lena", "which", "kept", "happy"), "rule").won).toBe(true);
    expect(end(person("mina"), play("mina", "now", "going", "honest"), "bug").won).toBe(true);
    expect(end(person("raj"), play("raj", "page", "started", "dana"), "rule").won).toBe(true);
  });
  test("“your job's safe” gets Mina talking, and then costs you", () => {
    const log = play("mina", "safe", "going", "want");
    expect(trust(log)).toBeGreaterThan(3);
    expect(end(person("mina"), log, "bug")).toMatchObject({ won: false, title: "Mina remembers what you promised", trust: 1 });
    expect(end(person("mina"), play("mina", "safe", "going", "honest"), "bug").won).toBe(true);
  });
  test("a bad start with Lena can be put right", () => {
    expect(end(person("lena"), play("lena", "faster", "happy", "kept"), "rule").won).toBe(true);
  });
  test("Lena's numbers agree with the reply that uses them", () => {
    expect(40 - 9).toBe(31);
    expect(person("lena").moves.find((m) => m.id === "fine")!.you).toContain("31 of the 40");
  });
});
