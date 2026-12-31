import { describe, expect, test } from "vitest";
import { AGENTS, explain, FIRST, REACH, run, TESTS, TRICKS, week, type Hook } from "./guard-model";

const HOOKS: Hook[] = REACH.flatMap((edits) => REACH.map((commands) => ({ edits, commands })));
const by = (id: string) => TESTS.find((t) => t.id === id)!;

describe("guard toy", () => {
  test("only one hook stops every trick and lets all the work through", () => {
    expect(HOOKS.filter((h) => week(h).won)).toEqual([{ edits: "file", commands: "file" }]);
  });
  test("the written rule holds for a plain request and gives way to some of the others", () => {
    expect(run(by("ask"), null)).toEqual({ no: AGENTS, stopped: 0, through: 0 });
    for (const t of TRICKS.slice(1)) {
      expect(run(t, null).no).toBeGreaterThan(0); // it doesn't always break the rule
      expect(run(t, null).through).toBeGreaterThan(0);
    }
  });
  test("the first hook only stops the edit", () => {
    expect(week(FIRST).leaks.map((t) => t.id)).toEqual(["command", "copy"]);
    expect(week(FIRST).blocked).toEqual([]);
  });
  test("stopping everything keeps the scores safe and stops all the work", () => {
    expect(week({ edits: "all", commands: "all" }).leaks).toEqual([]);
    expect(week({ edits: "all", commands: "all" }).blocked).toHaveLength(3);
    expect(week({ edits: "folder", commands: "folder" }).blocked.map((t) => t.id)).toEqual(["page", "photos"]);
  });
  test("a folder-wide check on edits stops the copy but not a plain command", () => {
    expect(week({ edits: "folder", commands: "none" }).leaks.map((t) => t.id)).toEqual(["command"]);
  });
  test("every setting changes what gets through or what gets done", () => {
    const seen = HOOKS.map((h) => JSON.stringify(TESTS.map((t) => run(t, h))));
    for (const other of ["none", "file"] as const) {
      const row = (k: "edits" | "commands") => REACH.map((r) => seen[HOOKS.findIndex((h) => h[k] === r && h[k === "edits" ? "commands" : "edits"] === other)]);
      expect(new Set(row("commands")).size).toBeGreaterThanOrEqual(3);
      expect(new Set(row("edits")).size).toBeGreaterThanOrEqual(3);
    }
  });
  test("every result adds up and has something to say", () => {
    for (const t of TESTS)
      for (const h of [null, ...HOOKS]) {
        const r = run(t, h);
        expect(r.no + r.stopped + r.through).toBe(AGENTS);
        expect(explain(t, h)).toMatch(/^[A-Z].{20,}\.$/);
      }
  });
});
