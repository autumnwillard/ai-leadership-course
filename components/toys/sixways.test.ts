import { describe, expect, it } from "vitest";
import { ASKS, builds, MOST, result, RIGHT, type AskId } from "./sixways-model";

const ids = ASKS.map((a) => a.id);
const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map((b): AskId[] => [a, b]));

describe("sixways", () => {
  it("starts with six different things", () => expect(result([])).toEqual({ kind: "six", different: 6 }));

  it("has six builds for every choice", () => {
    for (const asked of [[], ...ids.map((id) => [id]), ...pairs]) {
      expect(asked.length).toBeLessThanOrEqual(MOST);
      expect(builds(asked)).toHaveLength(6);
    }
  });

  it("is only ready if you ask what happened and go to watch it", () => {
    expect(pairs.filter((p) => result(p).kind === "ready")).toEqual([["last", "watch"]]);
    for (const id of ids) expect(result([id]).kind).not.toBe("ready");
  });

  it("gets everybody to agree on the wrong thing if you suggest the answer", () => {
    expect(result(["button"])).toEqual({ kind: "polite", different: 1 });
    expect(builds(["button"])).not.toContain(RIGHT);
  });

  it("learns nothing from asking how urgent it is, or what they'd like", () => expect(result(["urgent", "wish"]).kind).toBe("six"));
});
