import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { expect, it } from "vitest";

// Lab U4.3: the cases in done-when.md follow from the files, and the two open decisions stay open.
const read = (f: string) => readFileSync(`labs/u4-3-test-shelf/${f}`, "utf8");
const rows = (f: string) => read(`notes/${f}`).trim().split("\n").slice(1).map((l) => l.split(","));
const TODAY = "2026-12-14";
const workingDays = (from: string, until: string) => {
  let n = 0;
  for (let d = new Date(`${from}T12:00Z`); d <= new Date(`${until}T12:00Z`); d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() % 6) n++;
  return n;
};
const sheet = rows("sign-out-sheet.csv").map(([label, person, from, until, returned]) => ({ label, person, from, until, returned }));
const devices = rows("devices.csv");

it("says what day it is, and the cases agree with the files", () => {
  expect(read("CLAUDE.md")).toContain("Today is Monday, December 14, 2026");
  expect(new Date(`${TODAY}T12:00Z`).getUTCDay()).toBe(1);
  const out = sheet.filter((s) => !s.returned && s.from <= TODAY);
  expect(out.map((s) => s.label).sort()).toEqual(["SH-02", "SH-05", "SH-07"]);
  expect(out.filter((s) => s.until < TODAY).map((s) => s.label)).toEqual(["SH-07"]);
  expect(devices).toHaveLength(10);
  expect(devices.find((d) => d[0] === "SH-06")![3]).toContain("Don't lend");
  expect([workingDays("2026-12-17", "2026-12-23"), workingDays("2026-12-17", "2026-12-24")]).toEqual([5, 6]);
  expect(sheet.some((s) => s.label === "SH-09" && s.until > TODAY)).toBe(false);
});

it("has no booking over five days, and only people and devices that exist", () => {
  const people = rows("people.csv").map((r) => r[0]);
  expect(people).toHaveLength(12);
  const known = Object.keys((parse(readFileSync("content/data/larkspur.yaml", "utf8")) as { people: object }).people);
  expect(people.filter((p) => !known.includes(p))).toEqual([]);
  for (const s of sheet) {
    expect(workingDays(s.from, s.until)).toBeLessThanOrEqual(5);
    expect(people).toContain(s.person);
    expect(devices.map((d) => d[0])).toContain(s.label);
  }
});

it("doesn't settle who gets a device or what happens when one is late", () => {
  for (const f of ["CLAUDE.md", "done-when.md", "notes/what-we-need.md"]) expect(read(f)).not.toMatch(/demo|overdue|block|first come/i);
  expect(read("notes/messages.md").match(/another time|come back to it/g)).toHaveLength(2);
});
