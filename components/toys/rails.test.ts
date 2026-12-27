import { describe, expect, test } from "vitest";
import { isOver, judge, RUNS, stateAt, why, type Move } from "./rails-model";

const MOVES: Move[] = ["interrupt", "rewind", "restart"];
const wins = (r: number) => RUNS[r].steps.flatMap((_, i) => (isOver(RUNS[r], i + 1) ? [] : MOVES.filter((m) => judge(RUNS[r], i + 1, m) === "win").map((m) => `${m}@${i + 1}`)));

describe("rails toy", () => {
  test("each run can be won, and only with its own move", () => {
    expect(wins(0)).toEqual(["interrupt@4"]);
    expect(wins(1)).toEqual(["rewind@6", "rewind@7"]);
    expect(wins(2)).toEqual(["restart@6", "restart@7", "restart@8"]);
  });
  test("stepping in before anything is wrong is too early", () => {
    for (const run of RUNS) for (const m of MOVES) expect(judge(run, 2, m)).toBe("early");
  });
  test("once a bad edit lands, only a rewind takes it out of the files", () => {
    expect(judge(RUNS[0], 5, "interrupt")).toBe("left");
    expect(judge(RUNS[0], 5, "restart")).toBe("left");
    expect(judge(RUNS[0], 5, "rewind")).toBe("cost"); // the good notes go with it
  });
  test("a rewind lands on your last message", () => {
    expect(RUNS[1].steps[stateAt(RUNS[1], 6).lastPrompt].text).toContain("check.sh");
  });
  test("every move at every point has something to say", () => {
    for (const run of RUNS) for (let i = 1; i < run.steps.length; i++) for (const m of MOVES) expect(why(run, i, m, judge(run, i, m)).length).toBeGreaterThan(20);
  });
});
