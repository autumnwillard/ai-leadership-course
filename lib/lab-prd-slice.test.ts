import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

// Lab P4.1: what an agent guesses from the draft isn't enough, and the rules in Sam's notes are.
const LAB = "labs/p4-1-prd-slice";
const read = (file: string) => readFileSync(path.join(LAB, file), "utf8");
let dir: string;

/** What all four of our round 1 builds did. */
const GUESSED = `
  if (a.status !== "booked" || start <= now || next <= now) return { result: "deny" };
  if (request.scope === "series" || a.clientMoves >= 2 || start - now < 24 * HOUR) return { result: "needs_approval" };
  return { result: "allow" };`;
/** The rules in notes-from-support.md. */
const AGREED = `
  if (a.status !== "booked" || start <= now || next <= now || request.scope === "series") return { result: "deny" };
  if (a.officeMoves > 0) return { result: "allow" };
  const day = new Intl.DateTimeFormat("en-US", { timeZone: a.officeTimeZone, weekday: "short" });
  let minutes = 0;
  for (let t = now; t < start; t += 60_000) if (!day.format(t).startsWith("S")) minutes++;
  return { result: minutes < 24 * 60 || a.clientMoves > 0 ? "needs_approval" : "allow" };`;

function check(body: string, ...args: string[]) {
  writeFileSync(path.join(dir, "reschedule.mjs"), `const HOUR = 3_600_000;
export function canReschedule({ now: n, appointment: a, request }) {
  const now = Date.parse(n), start = Date.parse(a.start), next = Date.parse(request.newStart);${body}
}`);
  return spawnSync("node", ["check.mjs", "hidden-cases.json", ...args], { cwd: dir, encoding: "utf8" });
}
beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "lab-p4-1-"));
  cpSync(LAB, dir, { recursive: true });
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it("passes all 16 cases with the agreed rules", () => {
  const r = check(AGREED);
  expect(r.stdout).toContain("16 of 16 passed");
  expect(r.status).toBe(0);
});

it("fails the six that nobody could guess, and no others", () => {
  const out = check(GUESSED).stdout;
  expect(out).toContain("10 of 16 passed");
  expect([...out.matchAll(/^FAIL +(.+)$/gm)].map((m) => m[1])).toEqual([
    "Friday afternoon for a Monday morning",
    "Saturday morning for a Monday afternoon",
    "client has already moved it once",
    "client moved it twice, then the office moved it",
    "the office moved it, and it's five hours away",
    "the whole recurring series",
  ]);
});

it("gives only the number with --score, so round 1 doesn't show the cases", () => {
  expect(check(GUESSED, "--score").stdout).toBe("10 of 16 passed\n");
});

it("doesn't give the rules away in the files the agent reads", () => {
  for (const file of ["reschedule.mjs", "slice-draft.md", "CLAUDE.md", "check.mjs"]) expect(read(file)).not.toMatch(/weekend|saturday|waitlist|moved it already|whole series|once/i);
  expect(read("CLAUDE.md")).toContain("Today is November 12, 2026.");
  expect(JSON.parse(read(".claude/settings.json")).permissions.deny).toContain("Read(/hidden-cases.json)");
});
