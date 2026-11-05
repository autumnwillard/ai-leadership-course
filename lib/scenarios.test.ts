import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import {
  ScenarioSchema,
  describeChange,
  expertPath,
  parseScenario,
  replay,
  scoreRun,
  validateScenario,
  type Scenario,
} from "./scenarios";

const choice = (id: string, to: string, extra: Record<string, unknown> = {}) => ({
  id,
  text: id,
  to,
  grade: "ok",
  rationale: "because",
  ...extra,
});

/** A small valid graph: start → (a: good ending | b: mid → good/bad). */
function base(): Record<string, unknown> & { nodes: Record<string, Record<string, unknown>> } {
  return {
    id: "t",
    title: "T",
    module: "m",
    objectives: ["o.ask", "o.scope"],
    meters: [
      { id: "trust", label: "Trust", start: 50, better: "higher" },
      { id: "risk", label: "Risk", start: 10, better: "lower" },
    ],
    start: "start",
    nodes: {
      start: {
        title: "Start",
        situation: "s",
        objective: "o.ask",
        choices: [
          choice("a", "good", { grade: "good", expert: true, effects: { trust: 10, risk: -20 } }),
          choice("b", "mid", { grade: "poor", effects: { risk: 30 } }),
        ],
      },
      mid: {
        title: "Mid",
        situation: "s",
        objective: "o.scope",
        choices: [
          choice("fix", "good", { grade: "good", expert: true }),
          choice("worse", "bad", { grade: "poor" }),
        ],
      },
      good: { title: "G", situation: "s", ending: { rating: "good", debrief: "d", demonstrates: ["o.ask", "o.scope"] } },
      bad: { title: "B", situation: "s", ending: { rating: "bad", debrief: "d" } },
    },
  };
}

const errorsFor = (raw: unknown) => validateScenario(ScenarioSchema.parse(raw));

describe("scenario graph validation", () => {
  it("accepts a well-formed scenario", () => {
    expect(errorsFor(base())).toEqual([]);
  });

  it("rejects dangling links", () => {
    const s = base();
    (s.nodes.mid.choices as { to: string }[])[1].to = "nowhere";
    expect(errorsFor(s)).toContainEqual(expect.stringContaining('dangling link to "nowhere"'));
  });

  it("rejects unreachable nodes", () => {
    const s = base();
    s.nodes.orphan = { title: "O", situation: "s", ending: { rating: "mixed", debrief: "d" } };
    expect(errorsFor(s)).toContainEqual('node "orphan" is unreachable from "start"');
  });

  it("rejects dead ends: a loop with no way out to an ending", () => {
    const s = base();
    s.nodes.mid.choices = [choice("fix", "good", { grade: "good", expert: true }), choice("loop", "trap")];
    s.nodes.trap = { title: "Trap", situation: "s", choices: [choice("x", "trap2", { expert: true }), choice("y", "trap2")] };
    s.nodes.trap2 = { title: "Trap 2", situation: "s", choices: [choice("x", "trap", { expert: true }), choice("y", "trap")] };
    delete s.nodes.bad;
    const errors = errorsFor(s);
    expect(errors).toContainEqual(expect.stringContaining('node "trap" is a dead end'));
    expect(errors).toContainEqual(expect.stringContaining('node "trap2" is a dead end'));
  });

  it("rejects a node with neither choices nor an ending (schema)", () => {
    const s = base();
    s.nodes.mid = { title: "Mid", situation: "s" };
    expect(ScenarioSchema.safeParse(s).success).toBe(false);
  });

  it("rejects nodes with fewer than 2 or more than 4 choices", () => {
    const s = base();
    s.nodes.mid.choices = [choice("only", "good", { expert: true })];
    expect(ScenarioSchema.safeParse(s).success).toBe(false);
  });

  it("needs exactly one expert choice per node", () => {
    const s = base();
    (s.nodes.mid.choices as { expert?: boolean }[])[1].expert = true;
    expect(errorsFor(s)).toContainEqual('node "mid": needs exactly one expert choice, has 2');
  });

  it("rejects unknown meters and objectives", () => {
    const s = base();
    (s.nodes.start.choices as { effects?: object }[])[1].effects = { morale: 5 };
    s.nodes.mid.objective = "o.nope";
    const errors = errorsFor(s);
    expect(errors).toContainEqual(expect.stringContaining('unknown meter "morale"'));
    expect(errors).toContainEqual(expect.stringContaining('objective "o.nope"'));
  });

  it("requires the expert path to reach a good ending", () => {
    const s = base();
    (s.nodes.start.choices as { expert?: boolean }[])[0].expert = false;
    (s.nodes.start.choices as { expert?: boolean }[])[1].expert = true;
    (s.nodes.mid.choices as { expert?: boolean }[])[0].expert = false;
    (s.nodes.mid.choices as { expert?: boolean }[])[1].expert = true;
    expect(errorsFor(s)).toContainEqual('the expert path ends at "bad", which is not a good ending');
  });

  it("parseScenario throws with every problem listed", () => {
    const s = base();
    (s.nodes.mid.choices as { to: string }[])[0].to = "x";
    (s.nodes.mid.choices as { to: string }[])[1].to = "y";
    expect(() => parseScenario(s, "test.yaml")).toThrow(/Invalid test\.yaml:[\s\S]*"x"[\s\S]*"y"/);
  });
});

describe("replay and scoring", () => {
  const s = parseScenario(base());

  it("replays picks into steps, meters and the current node", () => {
    const r = replay(s, ["b"]);
    expect(r.current).toBe("mid");
    expect(r.ended).toBe(false);
    expect(r.meters).toEqual({ trust: 50, risk: 40 });
    expect(r.steps[0].changes).toEqual([{ id: "risk", label: "Risk", delta: 30, value: 40, better: false }]);
    expect(r.steps[0].expertChoice.id).toBe("a");
  });

  it("clamps meters to their range and reports the real change", () => {
    const r = replay(s, ["a"]);
    expect(r.meters.risk).toBe(0);
    expect(r.steps[0].changes.find((c) => c.id === "risk")).toMatchObject({ delta: -10, better: true });
    expect(describeChange(r.steps[0].changes[1])).toBe("Risk down 10 to 0 (better)");
  });

  it("truncates a stale saved path to its valid prefix", () => {
    expect(replay(s, ["b", "gone", "fix"]).picks).toEqual(["b"]);
    expect(replay(s, ["a", "fix"]).picks).toEqual(["a"]); // can't pick after an ending
  });

  it("finds the expert path", () => {
    const e = expertPath(s);
    expect(e.picks).toEqual(["a"]);
    expect(e.current).toBe("good");
  });

  it("returns null for an unfinished run", () => {
    expect(scoreRun(s, ["b"])).toBeNull();
  });

  it("credits every objective on the expert path", () => {
    const r = scoreRun(s, ["a"])!;
    expect(r.rating).toBe("good");
    expect(r.objectives.every((o) => o.correct)).toBe(true);
    expect(r.matchedExpert).toBe(1);
  });

  it("credits a good ending's objectives even after a poor early call", () => {
    const r = scoreRun(s, ["b", "fix"])!;
    expect(r.objectives).toEqual([
      { objective: "o.ask", correct: true, reason: "good-ending" },
      { objective: "o.scope", correct: true, reason: "good-ending" },
    ]);
  });

  it("on a bad ending, credits only objectives whose key decisions were all good", () => {
    const t = base();
    (t.nodes.start.choices as { to: string }[])[0].to = "mid"; // the good first call now leads on
    (t.nodes.start.choices as { to: string }[])[1].to = "good";
    const sc = parseScenario(t);
    const r = scoreRun(sc, ["a", "worse"])!;
    expect(r.rating).toBe("bad");
    expect(r.objectives).toEqual([
      { objective: "o.ask", correct: true, reason: "key-decisions" },
      { objective: "o.scope", correct: false, reason: "missed" },
    ]);
    expect(r.keyDecisions).toEqual([
      { nodeId: "start", objective: "o.ask", grade: "good" },
      { nodeId: "mid", objective: "o.scope", grade: "poor" },
    ]);
  });

  it("marks an objective missed when the run never reached a key decision for it", () => {
    const t = base();
    (t.nodes.start.choices as { to: string }[])[1].to = "bad";
    (t.nodes.start.choices as unknown[]).push(choice("c", "mid")); // keep mid reachable
    const sc = parseScenario(t);
    const r = scoreRun(sc, ["b"]);
    expect(r?.objectives.map((o) => o.correct)).toEqual([false, false]);
  });
});

describe("content/scenarios", () => {
  const dir = path.join(process.cwd(), "content", "scenarios");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".yaml"))) {
    it(`${file} is valid, with 2+ endings and an id matching its file name`, () => {
      const s: Scenario = parseScenario(parse(readFileSync(path.join(dir, file), "utf8")), file);
      expect(s.id).toBe(file.replace(/\.yaml$/, ""));
      expect(Object.values(s.nodes).filter((n) => n.ending).length).toBeGreaterThanOrEqual(2);
    });
  }

  it("the J3 sample reaches each ending rating on some path", () => {
    const s = parseScenario(parse(readFileSync(path.join(dir, "j3-support-autoreply.yaml"), "utf8")));
    expect(scoreRun(s, expertPath(s).picks)?.rating).toBe("good");
    expect(scoreRun(s, ["approve", "patch"])?.rating).toBe("bad");
    expect(scoreRun(s, ["kill"])?.rating).toBe("mixed");
    expect(scoreRun(s, ["kill"])?.objectives.every((o) => !o.correct)).toBe(true);
  });
});
