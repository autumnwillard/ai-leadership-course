import { describe, expect, test } from "vitest";
import { checkMarks, EXTRA, FRIDAY, LOOK, MISSED, MOVED, send, TELL, UNDO, WRONG } from "./ledger-model";

const all = LOOK.flatMap((l) => UNDO.flatMap((u) => TELL.map((t) => ({ look: l.id, undo: u.id, tell: t.id }))));

describe("ledger toy", () => {
  test("the agent missed four children and moved one it shouldn't have", () => {
    expect([FRIDAY.length, MOVED.length]).toEqual([13, 10]);
    expect(MISSED).toEqual(["Dina", "Hugo", "Kim", "Leo"]);
    expect(EXTRA).toEqual(["Nora"]);
  });
  test("only the five wrong ones pass, so marking everyone doesn't", () => {
    expect(checkMarks(WRONG).done).toBe(true);
    expect(checkMarks(MISSED).done).toBe(false);
    expect(checkMarks([...new Set([...FRIDAY, ...MOVED])]).done).toBe(false);
  });
  test("one message out of 27 wins", () => {
    expect(all.filter((m) => send(m).win)).toEqual([{ look: "column", undo: "nora", tell: "list" }]);
  });
  test("each shortcut goes wrong in its own way", () => {
    expect(send({ look: "results", undo: "nora", tell: "list" }).on.Dina).toBe(4);
    expect(send({ look: "search", undo: "nora", tell: "list" }).on).toMatchObject({ Dina: 7, Nora: 2, Theo: 7 });
    expect(send({ look: "search", undo: "all", tell: "list" }).on.Kim).toBe(4);
    expect(send({ look: "column", undo: "nothing", tell: "list" }).on.Nora).toBe(7);
    expect(send({ look: "column", undo: "all", tell: "list" })).toMatchObject({ win: false, emails: { Ava: 3, Dina: 1 } });
    expect(send({ look: "column", undo: "nora", tell: "sure" }).win).toBe(false);
  });
  test("the numbers in the text are true", () => {
    const won = send({ look: "column", undo: "nora", tell: "list" });
    expect(won.changes.map((c) => c.name).sort()).toEqual([...WRONG].sort());
    const undone = send({ look: "column", undo: "all", tell: "list" });
    expect(FRIDAY.filter((n) => undone.emails[n] === 3)).toHaveLength(9);
    for (const m of all) expect(FRIDAY.filter((n) => send(m).on[n] === 4).length).toBeOneOf([0, 4]);
  });
  test("the right choice is never the longest", () => {
    for (const [options, right] of [[LOOK, "column"], [UNDO, "nora"], [TELL, "list"]] as const) {
      const r = options.find((o) => o.id === right)!.label.length;
      expect(r).toBeLessThanOrEqual(1.1 * Math.max(...options.filter((o) => o.id !== right).map((o) => o.label.length)));
    }
  });
});
