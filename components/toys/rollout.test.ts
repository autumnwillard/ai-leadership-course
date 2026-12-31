import { describe, expect, test } from "vitest";
import { act, blocked, DEEP, later, MOVES, over, play, real, SIZE, START, TEAMS, WIDE, type Act, type MoveId, type State, type TeamId } from "./rollout-model";

const a = (move: MoveId, team?: TeamId): Act => ({ move, team });
const NICE = [a("managers"), a("show", "support"), a("time"), a("no"), a("show", "support"), a("show", "engineering"), a("habit"), a("sit", "dispatch")];
const swap = (i: number, x: Act) => NICE.map((y, j) => (i === j ? x : y));
const end = (acts: Act[]) => {
  const s = play(acts);
  expect(over(s)).toBe(true);
  return later(s);
};

/** Every move that could be made, tried in a repeatable shuffled order. */
function random(seed: number, pool: Act[]): State {
  let s = START;
  let x = seed;
  while (!over(s)) {
    const ok = pool.filter((m) => !blocked(s, m));
    x = (x * 48271) % 2147483647;
    s = act(s, ok[x % ok.length]);
  }
  return s;
}
const ALL = MOVES.flatMap((m) => (m.perTeam ? TEAMS.map((t) => a(m.id, t.id)) : [a(m.id)]));

test("40 people: six use it, ten tried it once, 24 haven't started", () => {
  expect(TEAMS.length * SIZE).toBe(40);
  expect(real(START)).toBe(6);
  expect(TEAMS.reduce((n, t) => n + t.start.tried, 0)).toBe(10);
});

describe("good endings", () => {
  test("wide and deep, each with its own cost", () => {
    const wide = end(NICE);
    const deep = end([a("sit", "support"), a("sit", "support"), a("time"), a("show", "support"), a("no"), a("sit", "dispatch"), a("habit"), a("sit", "finance")]);
    expect([wide.id, deep.id]).toEqual(["wide", "deep"]);
    expect(wide.real).toBeGreaterThanOrEqual(WIDE);
    expect(deep.real).toBeGreaterThanOrEqual(DEEP);
    expect(wide.cost).not.toBe(deep.cost);
  });
  test("nobody ever gets to 40", () => {
    for (let i = 1; i < 2000; i++) expect(real(random(i, ALL))).toBeLessThanOrEqual(36);
  });
});

describe("bad endings", () => {
  test("a rule or a leaderboard looks good at once, and spoils a good plan", () => {
    const before = play(NICE.slice(0, 7));
    for (const [move, id] of [["require", "required"], ["board", "counted"]] as const) {
      expect(act(play(NICE.slice(0, 2)), a(move)).opened).toBeGreaterThan(play(NICE.slice(0, 2)).opened + 5);
      expect(later(act(before, a(move))).id).toBe(id);
    }
  });
  test("a training day fills the room, then fades", () => {
    const s = play([a("training")]);
    expect(real(s)).toBe(6);
    expect(end([a("training"), a("sit", "engineering"), a("sit", "engineering"), a("no"), a("sit", "finance"), a("sit", "product"), a("habit")]).id).toBe("faded");
  });
  test("leaving one thing out has its own result", () => {
    expect(end(swap(3, a("sit", "finance"))).id).toBe("allergy");
    expect(end(swap(6, a("sit", "finance"))).id).toBe("alone");
  });
  test("without moving a deadline, people slip back", () => {
    expect(end(swap(2, a("sit", "finance"))).real).toBeLessThan(end(NICE).real);
  });
  test("staying with the keenest team doesn't spread it", () => {
    const eng = (m: MoveId) => a(m, "engineering");
    expect(end([eng("show"), a("time"), eng("sit"), a("no"), a("habit"), eng("show"), a("sit", "product"), eng("show")]).id).toBe("few");
  });
});

test("choosing at random rarely wins, and never with a rule or a leaderboard", () => {
  let wins = 0;
  for (let i = 1; i <= 3000; i++) {
    const s = random(i, ALL);
    if (!later(s).good) continue;
    wins++;
    expect(s.done.some((x) => x.move === "require" || x.move === "board")).toBe(false);
  }
  expect(wins / 3000).toBeLessThan(0.05);
});
