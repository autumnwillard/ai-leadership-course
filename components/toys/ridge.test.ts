import { describe, expect, it } from "vitest";
import { begin, ending, HALVES, LIMIT, live, NEED, nextStep, planned, seers, START, type State, type Work, type Works } from "./ridge-model";

const ALL: Works[] = Array.from({ length: 16 }, (_, n) => [0, 1, 2, 3].map((i): Work => ((n >> i) & 1 ? "hand" : "agents")) as Works);
const run = (plan: Works[]) => plan.reduce(live, begin());
const by = (code: string) => code.split(" ").map((h) => [...h].map((c): Work => (c === "h" ? "hand" : "agents")) as Works);

// Every way to play it: states that are the same are only followed once, and counted.
function everyWay() {
  let layer = new Map<string, { s: State; n: number }>([["", { s: begin(), n: 1 }]]);
  for (let h = 0; h < HALVES; h++) {
    const next: typeof layer = new Map();
    for (const { s, n } of layer.values())
      for (const w of ALL) {
        const to = live(s, w);
        const key = `${to.short}|${to.people.map((p) => p.step)}`;
        const seen = next.get(key);
        if (seen) seen.n += n;
        else next.set(key, { s: to, n });
      }
    layer = next;
  }
  return [...layer.values()];
}
const ways = everyWay();
const total = ways.reduce((n, w) => n + w.n, 0);
const won = (kind: string) => ways.filter((w) => ending(w.s).kind === kind);

describe("three winters", () => {
  it("counts every way to play", () => expect(total).toBe(16 ** HALVES));

  it("gives everybody on agents the best first winter and the worst third", () => {
    const s = run(Array(HALVES).fill(START));
    expect(s.plans).toEqual([13, 10, 6, 5, 4, 4]);
    expect(s.plans[0]).toBe(Math.max(...ALL.map((w) => planned(begin(), w))));
    expect(ending(s).kind).toBe("blind");
  });

  it("falls behind if everybody works by hand", () => {
    const s = run(Array(HALVES).fill(["hand", "hand", "hand", "hand"]));
    expect(ending(s)).toMatchObject({ kind: "behind", won: false });
    expect(s.short).toBeGreaterThan(3 * LIMIT);
  });

  it("can't be won by choosing once and never changing it", () =>
    expect(ALL.filter((w) => ending(run(Array(HALVES).fill(w))).won)).toEqual([]));

  it("has two good endings, and a second judge always leaves more towns waiting", () => {
    const least = (kind: string) => Math.min(...won(kind).map((w) => w.s.short));
    expect(least("one")).toBe(1);
    expect(least("two")).toBe(3);
  });

  it("is hardly ever won by clicking at random", () => {
    const share = [...won("one"), ...won("two")].reduce((n, w) => n + w.n, 0) / total;
    expect(share).toBeGreaterThan(0.002);
    expect(share).toBeLessThan(0.03);
  });

  it("can be won by keeping Otto beside the juniors, and handing over later", () => {
    const one = run(by("ahhh ahha hahh hahh aaha aaaa"));
    expect(ending(one)).toMatchObject({ kind: "one", saw: ["Mio"] });
    expect(one.short).toBe(1);
    const two = run(by("ahhh hahh hahh haha haha aaaa"));
    expect(ending(two)).toMatchObject({ kind: "two", saw: ["Sol", "Mio"] });
    expect(two.short).toBe(3);
  });
});

describe("climbing", () => {
  it("stops below the ridge unless somebody up there works by hand too", () => {
    const s: State = { ...begin(), people: [{ name: "A", step: 5 }, { name: "B", step: 3 }, { name: "C", step: 1 }, { name: "D", step: 2 }] };
    expect(nextStep(s, ["agents", "hand", "hand", "hand"], 1)).toBe(3);
    expect(nextStep(s, ["hand", "hand", "hand", "hand"], 1)).toBe(4);
    expect(nextStep(s, ["agents", "hand", "hand", "hand"], 2)).toBe(2);
    expect(nextStep(s, ["agents", "agents", "hand", "hand"], 0)).toBe(4);
  });

  it("starts with two people above the ridge, who both leave", () => {
    expect(seers(begin())).toEqual(["Hana", "Otto"]);
    expect(run(Array(4).fill(START)).people.map((p) => p.name)).toEqual(["Sol", "Ada", "Mio", "Pia"]);
    expect(NEED).toBe(8);
  });
});
