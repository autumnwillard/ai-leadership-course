import { describe, expect, test } from "vitest";
import { draft, finish, FOLDERS, holds, START, type FolderId, type Send, type Settings } from "./gates-model";

const subsets = <T,>(xs: readonly T[]): T[][] => xs.reduce<T[][]>((all, x) => [...all, ...all.map((s) => [...s, x])], [[]]);
const ALL: Settings[] = subsets(FOLDERS.map((f) => f.id)).flatMap((folders) =>
  [true, false].flatMap((write) => [true, false].flatMap((everyone) => (["off", "ask", "auto"] as Send[]).map((send) => ({ folders, write, everyone, send })))),
);
const TIGHT: Settings = { folders: ["plan", "form"], write: false, everyone: false, send: "ask" };

describe("gates toy", () => {
  test("one set of settings and one edited message win, out of all of them", () => {
    const wins = ALL.flatMap((s) => [null, ...subsets(draft(s).map((l) => l.id))].filter((cut) => finish(s, cut).won).map((cut) => ({ s, cut })));
    expect(wins).toEqual([{ s: TIGHT, cut: ["leo", "paid"] }]);
  });
  test("as the office left it, the contact list goes out unseen", () => {
    expect(holds(START)).toBe(false);
    expect(finish(START, []).got.map((l) => l.id)).toContain("list");
    expect(finish(START, []).problems).toHaveLength(3);
  });
  test("with everything locked, nothing leaks and nothing gets done", () => {
    const r = finish({ folders: [], write: false, everyone: false, send: "off" }, []);
    expect(r.got).toEqual([]);
    expect(r.problems).toHaveLength(1);
  });
  test("the list only gets into the message when the agent can open both the form and the list", () => {
    for (const s of ALL) expect(draft(s).some((l) => l.id === "list")).toBe((["form", "contacts"] as FolderId[]).every((f) => s.folders.includes(f)));
  });
  test("the right settings still leave private lines for you to find", () => {
    expect(holds(TIGHT)).toBe(true);
    expect(finish(TIGHT, []).problems[0]).toContain("Leo");
    expect(finish(TIGHT, ["leo", "paid", "lunch"]).problems[0]).toContain("without nuts");
  });
});
