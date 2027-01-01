import { describe, expect, test } from "vitest";
import { ACTIONS, LEVELS, runWeek, START, summary, type Level, type Levels } from "./levels-model";

const all = (level: Level) => Object.fromEntries(ACTIONS.map((a) => [a.id, level])) as Levels;
const every = ACTIONS.reduce<Partial<Levels>[]>((sets, a) => sets.flatMap((s) => LEVELS.map((l) => ({ ...s, [a.id]: l.value }))), [{}]) as Levels[];
const OURS: Levels = { answer: "report", reminders: "undo", sync: "draft", message: "draft", cancel: "suggest", export: "suggest" };

describe("levels toy", () => {
  test("it's won only with the levels the lesson accepts", () => {
    const wins = every.filter((l) => runWeek(l).won);
    const accepted = (id: keyof Levels) => [...new Set(wins.map((l) => l[id]))].sort();
    expect(every).toHaveLength(4096);
    expect(wins).toHaveLength(8);
    expect(accepted("answer")).toEqual(["report", "undo"]); // undo on an answer does nothing
    expect(accepted("reminders")).toEqual(["draft", "undo"]);
    expect(accepted("sync")).toEqual(["draft", "undo"]);
    expect(accepted("message")).toEqual(["draft"]);
    expect(accepted("cancel")).toEqual(["suggest"]);
    expect(accepted("export")).toEqual(["suggest"]);
    expect(runWeek(OURS).won).toBe(true);
  });
  test("one level for everything never wins", () => {
    for (const l of LEVELS) expect(runWeek(all(l.value)).won).toBe(false);
  });
  test("Gwen's idea lets ten mistakes through", () => {
    expect(runWeek(START)).toMatchObject({ late: 10, extra: 0 });
  });
  test("suggesting everything is safe, but customers do the work", () => {
    expect(runWeek(all("suggest"))).toMatchObject({ late: 0, extra: 740 });
  });
  test("wrong answers are never called harmless, and a good week still counts them", () => {
    const w = runWeek(OURS);
    expect(w.ends.answer).toMatchObject({ end: "accepted" });
    expect(w.ends.answer.text).toContain("testing the answers");
    expect(summary(w)).toContain("30 wrong answers still reached customers");
  });
  test("approving every answer stops people reading the drafts that matter", () => {
    const w = runWeek({ ...OURS, answer: "draft" });
    expect(w.ends.message).toMatchObject({ end: "late" });
    expect(w.ends.message.text).toContain("without reading");
    expect(w).toMatchObject({ late: 4, extra: 600 });
    expect(summary(w)).toBe("Too late to take back: calendar copies and messages. Extra work for customers: answers.");
  });
});
