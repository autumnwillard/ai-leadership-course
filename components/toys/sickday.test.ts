import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { basis, BEFORE, build, daysLeft, fates, ideas, known, listen, RULES, rules, SOURCES, START, stop, tried, tryOut, VISITS, WAYS, type Case, type Dir, type End, type Rule, type SourceId, type Way } from "./sickday-model";

const WAY_IDS = Object.keys(WAYS) as Way[];

/** Every way to spend the six days: any sources, then up to three tests of anything you've thought of. */
function everyRun(): Case[] {
  let heard: Case[] = [START];
  for (const s of SOURCES) heard = heard.flatMap((c) => (listen(c, s.id) === c ? [c] : [c, listen(c, s.id)]));
  const out: Case[] = [];
  const add = (c: Case, depth: number) => {
    for (const dir of ideas(c)) {
      out.push({ ...c, dir });
      if (depth) for (const way of WAY_IDS) { const next = tryOut({ ...c, dir }, way); if (next.tests.length > c.tests.length) add(next, depth - 1); }
    }
  };
  heard.forEach((c) => add(c, 3));
  return out;
}
/** Every spec for a case, with each rule left out or set to any of its options. */
function everySpec(c: Case): Case[] {
  return rules(c).reduce<Case[]>((list, r) => list.flatMap((x) => [x, ...Object.keys(RULES[r].options).map((o) => ({ ...x, spec: { ...x.spec, [r]: o } }))]), [c]);
}
const RUNS = everyRun();
const right = (c: Case): Case => ({ ...c, spec: Object.fromEntries(rules(c).map((r) => [r, RULES[r].right])) });
const hear = (...ids: SourceId[]) => ids.reduce(listen, START);
const go = (c: Case, dir: Dir, ...ways: Way[]) => ways.reduce(tryOut, { ...c, dir });

describe("one sick day", () => {
  // One case for each different thing that you could know and have tried: a spec does the same for all of them.
  const key = (c: Case) => [c.dir, known(c), tried(c).sort(), c.tests.some((t) => t.way === "demo")].join("|");
  const cases = [...new Map(RUNS.map((c) => [key(c), c])).values()];
  const ends = cases.flatMap(everySpec).map((c): [Case, End] => [c, build(c)]);
  const wins = ends.filter(([, e]) => e.good);

  test("every run stays inside six days, and nobody can do everything", () => {
    expect(Math.min(...RUNS.map(daysLeft))).toBe(0);
    expect(SOURCES.reduce((n, s) => n + s.days, 0)).toBeGreaterThan(6);
  });

  test("two things can be built well, and stopping can end well in two ways", () => {
    expect(new Set(wins.map(([, e]) => e.kind))).toEqual(new Set(["list", "link"]));
    expect(new Set(RUNS.map(stop).filter((e) => e.good).map((e) => e.kind))).toEqual(new Set(["sheet", "fair"]));
  });

  test("a build only ends well if it was tried with a front desk and the spec has the two rules that nobody can see in a calendar", () => {
    expect(wins.length).toBeGreaterThan(0);
    for (const [c] of wins) {
      expect(tried(c)).toContain("plain");
      expect(c.spec.soon).toBe("two");
      expect(c.spec.silent).toBe("desk");
      for (const k of ["wait", "pair"] as const) expect(basis(c, k) === "asked" || c.spec[k] === RULES[k].right).toBe(true);
    }
  });

  test("the button never ends well, however good the spec is", () => {
    const button = ends.filter(([c]) => c.dir === "button");
    expect(button.some(([, e]) => e.good)).toBe(false);
    expect(button.some(([, e]) => e.kind === "clumsy")).toBe(true);
  });

  test("listening to the loud and easy sources, then showing a demo, does worse than today", () => {
    const c = go(hear("ops", "survey", "summary"), "button", "demo");
    expect(ideas(c)).toEqual(["button"]);
    expect(known(c)).toEqual([]);
    for (const x of everySpec(c)) expect(build(x).kind).toBe("worse");
    expect(stop(c)).toMatchObject({ good: false, kind: "early", promised: true });
  });

  test("the safest-sounding choices don't win", () => {
    expect(stop(START).good).toBe(false);
    const c = go(hear("patients", "log", "messages"), "link", "act");
    expect(build(right(c)).good).toBe(true);
    const all = build({ ...right(c), spec: { ...right(c).spec, soon: "all" } });
    expect(all.good).toBe(false);
    expect(all.minutes).toBeGreaterThan(2 * build(right(c)).minutes);
    // Leaving everything to "stop and ask" misses what isn't in the calendar.
    expect(build({ ...c, spec: { rest: "ask" } }).missed).toBe(4);
    // The same place in every list never wins.
    for (const i of [0, 1, 2]) expect(build({ ...c, spec: Object.fromEntries(rules(c).map((r) => [r, Object.keys(RULES[r].options)[i]])) }).good).toBe(false);
  });

  test("a demo tells you nothing, and acting it out only covers what you knew", () => {
    expect(tried(go(hear("patients"), "link", "demo"))).toEqual([]);
    expect(known(go(hear("patients"), "link", "act"))).toEqual(["soon", "wait"]);
    expect(tried(go(hear("patients", "log"), "link", "act"))).toContain("silent");
    expect(known(go(hear("patients"), "link", "hand"))).toEqual(["soon", "wait", "silent"]);
  });

  test("a new direction hasn't been tried, even if the old one was", () => {
    const c = go(hear("log", "patients"), "list", "act");
    expect(build(right(c)).kind).toBe("list");
    expect(tried({ ...c, dir: "link" })).toEqual([]);
    expect(build(right({ ...c, dir: "link" })).kind).toBe("untried");
  });

  test("the interpreter is only in the messages, unless the agent is told to ask", () => {
    const c = go(hear("log"), "list", "act");
    expect(rules(c)).not.toContain("pair");
    expect(build(right(c)).good).toBe(true);
    expect(build({ ...right(c), spec: { ...right(c).spec, rest: "list" } })).toMatchObject({ kind: "nearly", missed: 1, revisit: ["discovery", "spec"] });
  });

  test("the two good builds and today cost different amounts of time", () => {
    const list = build(right(go(hear("log"), "list", "act"))), link = build(right(go(hear("log", "patients"), "link", "act")));
    expect([BEFORE.minutes, list.minutes, link.minutes]).toEqual([75, 48, 28]);
  });

  test("every rule has one right answer, and it isn't always the longest", () => {
    const longest = (Object.keys(RULES) as Rule[]).filter((r) => Object.entries(RULES[r].options).every(([id, text]) => id === RULES[r].right || text.length < RULES[r].options[RULES[r].right].length));
    expect(longest.length).toBeLessThanOrEqual(3);
    expect(fates({ ...START, dir: "link" })).toHaveLength(VISITS.length);
  });

  test("the lesson and the toy use the numbers in the fact sheet", () => {
    const { sick_day } = parse(readFileSync("content/data/larkspur.yaml", "utf8"));
    expect([BEFORE.minutes, BEFORE.missed, VISITS.length]).toEqual([sick_day.minutes, sick_day.came_for_nothing, sick_day.patients]);
    const lesson = readFileSync("content/modules/capstones/04-from-problem-to-spec.mdx", "utf8");
    for (const said of ["75 minutes", "48 minutes", "28 minutes", "four times a year"]) expect(lesson).toContain(said);
  });
});
