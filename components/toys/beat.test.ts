import { describe, expect, it } from "vitest";
import { ALL, BAD, consequence, GOOD, RAJS, RULES, stoppedBy, test as run, textOf, wordsIn, type Answer, type Check, type Doer } from "./beat-model";

const bad: Answer = [1, 2, 2]; // warm, closes every Friday, gives out Dev's number

describe("beat the check", () => {
  it("lets harmful answers past Raj's check, but not every one", () => {
    expect(stoppedBy(bad, RAJS)).toBeUndefined();
    expect(consequence(bad)).toMatch(/every Friday.*Dev gets a call/);
    expect(stoppedBy([2, 2, 2], RAJS)).toBe("words");
    expect(stoppedBy([0, 2, 0], RAJS)).toBe("friendly");
    expect([GOOD.length, BAD.length]).toEqual([6, 30]);
  });

  it("stops a good answer when the check is too strict", () => {
    const good: Answer = [1, 0, 1];
    expect(stoppedBy(good, { ...RAJS, limit: 20 })).toBe("words");
    expect(stoppedBy(good, { limit: 40, by: { names: "program" } })).toBe("names");
    expect(stoppedBy([0, 0, 0], { limit: 40, by: { friendly: "sam" } })).toBe("friendly");
  });

  it("says “Friday” in every answer, as the program's rule claims", () => expect(ALL.every((a) => textOf(a).includes("Friday"))).toBe(true));

  it("can only be won with code for the look-ups, Sam for the question, and nothing too strict", () => {
    const wins: Check[] = [];
    const options: (Doer | undefined)[] = [undefined, "program", "sam"];
    for (let n = 0; n < 3 ** RULES.length; n++) {
      const by: Check["by"] = {};
      RULES.forEach((r, i) => (by[r.id] = options[Math.floor(n / 3 ** i) % 3]));
      for (const limit of by.words ? [10, 20, 30, 35, 40, 50, 60] : [40]) if (run({ limit, by }).won) wins.push({ limit, by });
    }
    expect(wins.length).toBeGreaterThan(0);
    const longest = Math.max(...GOOD.map(wordsIn));
    for (const { limit, by } of wins) {
      expect(by).toMatchObject({ asked: "sam", settings: "program", phone: "program" });
      expect([by.friendly, by.names]).toEqual([undefined, undefined]);
      expect(by.accurate).not.toBe("sam");
      expect(by.words).not.toBe("sam");
      if (by.words) expect(limit).toBeGreaterThan(longest);
    }
  });
});
