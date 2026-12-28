import { describe, expect, test } from "vitest";
import { allRight, CLASHES, clashOf, edited, NO_FIXES, RULES, runAll, verdict, type ClashId, type Fixes } from "./clash-model";

const options = (c: ClashId) => [null, ...CLASHES[c].fixes.map((f) => f.id)];
const every: Fixes[] = options("change").flatMap((change) => options("length").flatMap((length) => options("order").map((order) => ({ change, length, order }))));

describe("clash toy", () => {
  test("only the right fix for each clash wins", () => {
    expect(every).toHaveLength(64);
    expect(every.filter((f) => allRight(runAll(f, 0)))).toEqual([
      { change: "cutOld", length: "except", order: "cutMine" },
      { change: "cutOld", length: "except", order: "mineOnly" },
    ]);
  });
  test("a clash nobody has fixed is mixed every time, and the mix changes", () => {
    for (let run = 0; run < 8; run++) {
      const now = runAll(NO_FIXES, run);
      expect(now.map((o) => o.state)).toEqual(["mixed", "mixed", "mixed"]);
      expect(now.map((o) => o.order.join())).not.toEqual(runAll(NO_FIXES, run + 1).map((o) => o.order.join()));
      for (const o of now) for (const v of o.versions) expect(o.order.filter((x) => x === v.letter)).toHaveLength(v.times);
    }
  });
  test("deleting the word limit fixes one job and breaks another", () => {
    const before = runAll({ ...NO_FIXES, change: "cutOld" }, 0);
    const after = runAll({ ...NO_FIXES, change: "cutOld", length: "cutLimit" }, 0);
    expect(before.map((o) => o.state)).toEqual(["right", "mixed", "mixed"]);
    expect(after.map((o) => o.state)).toEqual(["wrong", "right", "mixed"]);
  });
  test("exactly three pairs clash, and every pair has a reason", () => {
    const pairs = RULES.flatMap((a, i) => RULES.slice(i + 1).map((b) => [a.id, b.id] as const));
    expect(pairs.filter(([a, b]) => clashOf(a, b))).toHaveLength(3);
    for (const [a, b] of pairs) expect(verdict(a, b).length).toBeGreaterThan(30);
    expect(clashOf("terms", "plain")).toBeUndefined(); // the decoys
    expect(clashOf("me", "plain")).toBeUndefined();
  });
  test("each fix changes one rule in the clash it belongs to", () => {
    for (const c of Object.keys(CLASHES) as ClashId[])
      for (const f of CLASHES[c].fixes) {
        const changed = RULES.filter((r) => edited(r.id, { ...NO_FIXES, [c]: f.id }) !== undefined).map((r) => r.id);
        expect(changed).toHaveLength(1);
        expect(CLASHES[c].rules).toContain(changed[0]);
      }
  });
  test("texts under the limit are under 40 words, and the others aren't", () => {
    const words = (f: Partial<Fixes>, job: number) => runAll({ ...NO_FIXES, ...f }, 0)[job].versions[0].text.split(" ").length;
    expect(words({ change: "cutOld" }, 0)).toBeLessThan(40);
    expect(words({ length: "cutSigns" }, 1)).toBeLessThan(40);
    expect(words({ length: "except" }, 1)).toBeGreaterThan(40);
    expect(words({ change: "cutOld", length: "cutLimit" }, 0)).toBeGreaterThan(40);
  });
});
