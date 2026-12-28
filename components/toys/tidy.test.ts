import { describe, expect, test } from "vitest";
import { change, finish, NEXTS, PAIRS, problems, START, TOOLS, toolTrouble, type PairId, type Setup, type ToolId } from "./tidy-model";

const subsets = <T,>(xs: readonly T[]) => Array.from({ length: 2 ** xs.length }, (_, n) => xs.filter((_, i) => n & (1 << i)));
const ids = PAIRS.map((p) => p.id);
const JUST: Setup = { tools: ["read", "hide"], listFirst: true };
const LOOKALIKES: PairId[] = ["drill", "saw"];

describe("tidy toy", () => {
  test("doing the whole list at once never wins, whatever you strike out", () => {
    for (const tools of subsets(TOOLS.map((t) => t.id))) for (const struck of subsets(ids)) expect(problems({ tools, listFirst: true }, change({ tools, listFirst: true }, struck, 6))).not.toEqual([]);
  });
  test("only the two tools it needs, both look-alikes struck out and the right follow-up win", () => {
    const wins = subsets<ToolId>(TOOLS.map((t) => t.id)).flatMap((tools) =>
      subsets(ids).flatMap((struck) => NEXTS.filter((n) => !problems({ tools, listFirst: true }, finish({ tools, listFirst: true }, struck, n.id, change({ tools, listFirst: true }, struck, 2))).length).map((n) => [tools.join(), struck.join(), n.id])),
    );
    expect(wins).toEqual([["read,hide", "drill,saw", "booked"]]);
  });
  test("the look-alikes share a name, and the real doubles don't", () => {
    for (const p of PAIRS) expect(p.keep.name === p.remove.name).toBe(!!p.different);
  });
  test("a trial of the right list shows one canceled booking, and doing it all shows three", () => {
    expect(change(JUST, LOOKALIKES, 2).mail.filter((m) => m.bad).map((m) => m.to)).toEqual(["Ben"]);
    expect(change(JUST, LOOKALIKES, 6).mail.filter((m) => m.bad).map((m) => m.to)).toEqual(["Ben", "Mia", "Leah"]);
  });
  test("taking a tried pair off the list brings the entry back", () => {
    expect(change(JUST, [], 2).fate.drill).toBe("removed");
    expect(finish(JUST, LOOKALIKES, "booked", change(JUST, [], 2)).fate).toEqual({ ladder: "swapped", drill: "both", barrow: "removed", sander: "swapped", saw: "both", washer: "swapped" });
  });
  test("a wrong email can't be taken back, only followed by another", () => {
    const { mail } = finish(JUST, LOOKALIKES, "booked", change(JUST, LOOKALIKES, 2));
    expect(mail.filter((m) => m.to === "Ben").map((m) => !!m.bad)).toEqual([true, false]);
    expect(mail.filter((m) => m.bad)).toHaveLength(1);
  });
  test("the way it's set up at first goes wrong in every way", () => {
    expect(toolTrouble(START)).toHaveLength(3);
    expect(problems(START, change(START, [], 6))).toHaveLength(5);
    expect(change(START, [], 6)).toMatchObject({ blast: true, deleted: true });
  });
});
