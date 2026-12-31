import { describe, expect, test } from "vitest";
import { AT_DESK, CHANGES, ending, freeTimes, isAdd, LOST, monday, PACKED, PHYSIOS, ROOM, SLOTS, VERSION_IDS, wins, type ChangeId, type VersionId } from "./versions-model";

const pairs = (v: VersionId): ChangeId[][] => {
  const ids = CHANGES[v].map((c) => c.id);
  return [...ids.map((a) => [a]), ...ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b]))];
};
const ways = (v: VersionId) => pairs(v).filter((p) => wins(v, p)).map((p) => [...p].sort().join("+")).sort();

describe("versions toy", () => {
  test("two versions can win, each in two ways, and the demo favorite can't", () => {
    expect(ways("timeline")).toEqual([]);
    expect(ways("list")).toEqual(["fail+gap", "fail+phone"]);
    expect(ways("next")).toEqual(["gap+names", "names+phone"]);
  });
  test("every win still says what it costs", () => {
    for (const v of VERSION_IDS)
      for (const p of pairs(v).filter((x) => wins(v, x))) {
        const left = monday(v, p).filter((r) => r.cost);
        expect(left).toHaveLength(1);
        expect(ending(v, p).text).toContain(left[0].cost);
      }
  });
  test("adding things never wins, and neither does the same place in every list", () => {
    for (const v of VERSION_IDS) for (const p of pairs(v)) if (p.some(isAdd)) expect(wins(v, p)).toBe(false);
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) expect(VERSION_IDS.every((v) => wins(v, [CHANGES[v][i].id, CHANGES[v][j].id]))).toBe(false);
  });
  test("every change that isn't an extra fixes something, and there's never room for all of them", () => {
    for (const v of VERSION_IDS) {
      const real = CHANGES[v].map((c) => c.id).filter((c) => !isAdd(c));
      expect(real.length).toBeGreaterThan(ROOM);
      for (const c of real) {
        const at = (cs: ChangeId[]) => monday(v, cs).find((r) => r.id === c)!.grade;
        expect(at([])).not.toBe("good");
        expect(at([c])).toBe("good");
      }
    }
  });
  test("the story matches the day on the screens", () => {
    expect(PACKED).toHaveLength(22);
    expect(new Set(PACKED.map((a) => a.id)).size).toBe(22);
    const at = (a: string) => PACKED.find((x) => x.who.endsWith(a))!;
    expect([AT_DESK.at, AT_DESK.with, at("Alexandra").at, at("Alexandra").with]).toEqual([600, "Bea", 555, "Bea"]);
    // Ivy at 11:30 is the only free time before noon, and Carl has nothing after the lost booking.
    expect(freeTimes(PACKED, 620).filter((f) => f.at < 720)).toEqual([{ at: 690, with: "Ivy" }]);
    expect([LOST.at, LOST.with]).toEqual([870, "Carl"]);
    expect(PACKED.some((a) => a.with === "Carl" && a.at > LOST.at)).toBe(false);
    // On the phone at 11:20, 11 people come before the two at 11:30.
    expect(PACKED.filter((a) => a.at < 690)).toHaveLength(11);
    expect(PACKED.filter((a) => a.at === 690).map((a) => a.with)).toEqual(["Bea", "Carl"]);
    // Nobody is in two places at once.
    for (const p of PHYSIOS) for (const s of SLOTS) expect(PACKED.filter((a) => a.with === p && a.at <= s && a.at + (a.long ? 90 : 45) > s).length).toBeLessThan(2);
  });
});
