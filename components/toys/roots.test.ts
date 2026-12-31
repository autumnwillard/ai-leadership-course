import { describe, expect, it } from "vitest";
import { begin, BUDGET, ending, HALVES, live, NEEDS, WAYS, type Choice, type Future, type NeedId, type Tracks, type Way, type Ways } from "./roots-model";

const FS: Future[] = [0, 1];
const all = (way: Way): Ways => ({ rota: way, routes: way, notes: way });
function keep(ways: Ways, taught: NeedId[], f: Future) {
  let s = begin(ways, taught);
  while (s.half < HALVES) s = live(s, {}, f);
  return ending(s.tracks);
}
const both = (ways: Ways, taught: NeedId[] = []) => FS.map((f) => keep(ways, taught, f).kind);

/** Every way to live two years with one need, with every possible move. Costs of the three needs only add up, so each can be tried alone. */
type Life = { ways: Way[]; track: Tracks[NeedId] };
function lives(id: NeedId, f: Future): Life[] {
  const out: Life[] = [];
  const options: Choice[] = [{ way: "buy" }, { way: "join" }, { way: "build" }, { way: "build", teach: true }];
  for (const start of WAYS)
    for (const taught of start === "build" ? [false, true] : [false]) {
      const walk = (s: ReturnType<typeof begin>, ways: Way[]) => {
        if (s.half === HALVES) return void out.push({ ways, track: s.tracks[id] });
        for (const c of s.half ? options : [{ way: start } as Choice]) {
          const n = live(s, { [id]: c }, f);
          walk(n, [...ways, c.way]);
        }
      };
      walk(begin({ ...all("buy"), [id]: start }, taught ? [id] : []), []);
    }
  return out;
}
const sum = (t: Life["track"]) => t.first + t.later;

describe("two years with what you chose", () => {
  it("loses with the same answer for everything, in both futures", () => {
    for (const way of WAYS) for (const taught of [[], ["rota", "routes", "notes"] as NeedId[]]) for (const k of both(all(way), taught)) expect(k).not.toBe("good");
  });

  it("loses with whatever looks cheapest in the first month", () => {
    const cheapest: Ways = { rota: "build", routes: "join", notes: "join" };
    const other: Ways = { rota: "join", routes: "buy", notes: "join" };
    for (const w of [cheapest, other]) expect(both(w)).not.toContain("good");
  });

  it("has good endings with different costs", () => {
    const best: Ways = { rota: "buy", routes: "build", notes: "join" };
    expect(both(best, ["routes"])).toEqual(["good", "good"]);
    expect(both({ ...best, routes: "join" })).toEqual(["good", "good"]);
    expect(both({ ...best, notes: "buy" }, ["routes"])).toEqual(["good", "good"]);
    // The same planner, without a second person who knows it.
    expect(both(best)).not.toContain("good");
  });

  it("lets you start with a quick version of the schedule and then buy one", () => {
    for (const f of FS) {
      let s = live(begin({ rota: "build", routes: "build", notes: "join" }, ["routes"]), {}, f);
      s = live(s, { rota: { way: "buy" } }, f);
      while (s.half < HALVES) s = live(s, {}, f);
      expect(ending(s.tracks).kind).toBe("good");
    }
  });

  it("can only be won in both futures if the choices fit the needs", () => {
    const kept = NEEDS.reduce<Ways[]>((p, n) => p.flatMap((w) => WAYS.map((way) => ({ ...w, [n.id]: way }))), [all("buy")]);
    const winners = new Set<string>();
    for (const w of kept)
      for (let m = 0; m < 8; m++) {
        const taught = NEEDS.map((n) => n.id).filter((_, i) => m & (1 << i));
        if (taught.some((id) => w[id] !== "build")) continue;
        if (both(w, taught).every((k) => k === "good")) winners.add(`${w.rota} ${w.routes}${taught.includes("routes") ? "+" : ""} ${w.notes}`);
      }
    expect([...winners].sort()).toEqual(["buy build+ buy", "buy build+ join", "buy join join"]);
  });

  it("can't be won, whatever you switch, with a bought planner for two years or by losing Tove's planner", () => {
    for (const f of FS) {
      const [rota, routes, notes] = NEEDS.map((n) => lives(n.id, f));
      const pairs = rota.flatMap((a) => notes.map((b) => ({ cost: sum(a.track) + sum(b.track), bad: a.track.bad + b.track.bad })));
      const wins = (r: Life) => pairs.some((p) => p.cost + sum(r.track) <= BUDGET && p.bad + r.track.bad <= 3);
      expect(routes.some(wins)).toBe(true);
      for (const r of routes.filter((r) => r.ways.filter((w) => w === "buy").length > 1 || r.track.lost)) expect(wins(r), JSON.stringify(r)).toBe(false);
    }
  });

  it("costs far more than the first month showed", () => {
    for (const f of FS) for (const w of WAYS) {
      const r = keep(all(w), [], f);
      expect(r.total).toBeGreaterThan(r.first * 4);
    }
  });
});
