import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

// Lab J4.3: the numbers in the lesson and on Jude's page, and what check.mjs says about each answer.
let dir: string;
const LAB = "labs/j4-3-left-out";
const read = (file: string) => readFileSync(path.join(LAB, file), "utf8");
const rows = read("usage-export.csv").trim().split("\n").slice(1).map((l) => l.split(",")).map(([person, team, opened, days, before, after]) => ({ person, team, opened, days: +days, before: +before, after: +after }));
const mean = (list: typeof rows, key: "before" | "after") => list.reduce((n, r) => n + r[key], 0) / list.length;
const regular = rows.filter((r) => r.days >= 4), others = rows.filter((r) => r.days < 4);

function check(...answers: string[]) {
  let i = 0;
  writeFileSync(path.join(dir, "my-answer.txt"), read("my-answer.txt").split("\n").map((l) => (l.endsWith(":") ? `${l} ${answers[i++] ?? ""}` : l)).join("\n"));
  return spawnSync("node", ["check.mjs"], { cwd: dir, encoding: "utf8" });
}
beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "lab-j4-3-"));
  cpSync(LAB, dir, { recursive: true });
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it("has an export that gives the numbers on Jude's page and in the lesson", () => {
  expect(rows).toHaveLength(236);
  expect(new Set(rows.map((r) => r.person)).size).toBe(236);
  expect(rows.every((r) => r.opened >= "2026-03-01" && r.opened < "2026-09-01")).toBe(true);
  expect(rows.filter((r) => r.days > 0)).toHaveLength(207);
  expect(Math.round((207 / 236) * 100)).toBe(88);
  expect(regular).toHaveLength(126);
  expect([mean(regular, "before"), mean(regular, "after"), mean(others, "before"), mean(others, "after")]).toEqual([40, 44, 31, 30]);
  expect(regular.filter((r) => ["Duty managers", "Housekeeping leads"].includes(r.team))).toHaveLength(6);
  const page = read("summary-for-the-owners.html");
  for (const said of ["88%", "<b>44</b>", "<b>30</b>", "47% more"]) expect(page).toContain(said);
});

it("passes the numbers that fit the decision", () => {
  expect(check("207", "420", "5%").stdout).toContain("All three numbers fit");
  expect(check("126", "420 seats", "4.7").stdout).toContain("All three numbers fit");
});

it("asks a question about each of the misleading ones", () => {
  const trap = check("207", "236", "47").stdout;
  expect(trap).toContain("Who has a seat and isn't in the export?");
  expect(trap).toContain("before Merrow had the assistant?");
  expect(trap).toContain("1 of 3");
  const wide = check("236", "900", "10").stdout;
  expect(wide).toContain("nobody ever gave them a seat");
  expect(wide).toContain("0 of 3");
});

it("says what to do when the file isn't filled in, and gives nothing away", () => {
  const empty = check();
  expect(empty.status).toBe(1);
  expect(empty.stderr).toContain("needs a number after each");
  expect(JSON.parse(read(".claude/settings.json")).permissions.deny).toEqual(["Read(/check.mjs)", "Read(/my-answer.txt)"]);
  for (const file of ["README.md", "CLAUDE.md", "summary-for-the-owners.html", "chat/summary-for-the-owners.txt", "chat/usage-counts.txt"]) expect(read(file)).not.toMatch(/420|at least once|184/);
});

it("gives the chat version the same summary, and counts that match the export", () => {
  const page = read("chat/summary-for-the-owners.txt");
  for (const said of ["88%", "Regular users: 44", "Everybody else: 30", "47% more", "renew all of our seats"]) expect(page).toContain(said);
  const bands = [(d: number) => d === 0, (d: number) => d > 0 && d < 4, (d: number) => d >= 4];
  const sum = (list: typeof rows, key: "before" | "after") => list.reduce((n, r) => n + r[key], 0);
  const line = (name: string, list: typeof rows) => [name, list.length, sum(list, "before"), sum(list, "after")].join(",");
  const team = (name: string, list: typeof rows) => [name, list.length, ...bands.map((b) => list.filter((r) => b(r.days)).length)].join(",");
  const teams = [...new Set(rows.map((r) => r.team))];
  const want = [
    ...["no days", "1 to 3 days", "4 or more days"].map((name, i) => line(name, rows.filter((r) => bands[i](r.days)))),
    line("everybody", rows),
    ...teams.map((t) => team(t, rows.filter((r) => r.team === t))),
    team("everybody", rows),
  ];
  const got = read("chat/usage-counts.txt").split("\n").filter((l) => /,\d/.test(l) && !/[a-z]_/.test(l) && !l.includes(", "));
  expect(got.sort()).toEqual(want.sort());
});
