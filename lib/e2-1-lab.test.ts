import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

// Lab E2.1: the practice project works, and the comparison tells the two versions of the ticket apart.
let dir: string;
const copy = () => path.join(dir, ".claude/worktrees/quiet-hours");
const run = (cwd: string, cmd: string, ...args: string[]) => execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: "pipe" });
const compare = () => run(dir, "node", "compare.mjs");
const part = (name: string) => compare().split(`\n${name}\n`)[1].split("\n\n")[0];

/** Fixes the ticket the way the agent did in our runs: texts due before 8 or after `last` go out at the `last` before that. */
function fix(root: string, last: string) {
  const edit = (file: string, change: (s: string) => string) => writeFileSync(path.join(root, file), change(readFileSync(path.join(root, file), "utf8")));
  edit("src/time.mjs", (s) => `${s}
export function sendTime(start, hours) {
  const due = addHours(start, -hours);
  if (clockOf(due) < "08:00") return dayOf(addHours(due, -24)) + "T${last}";
  return clockOf(due) > "${last}" ? dayOf(due) + "T${last}" : due;
}
`);
  for (const file of ["src/reminders.mjs", "src/day-page.mjs"]) edit(file, (s) => s.replace("import { addHours,", "import { sendTime,").replace(/addHours\((\w+)\.start, -/, "sendTime($1.start, "));
}

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "lab-e2-1-"));
  cpSync("labs/e2-1-same-ticket-twice", dir, { recursive: true });
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it("starts with passing tests, and texts in the night", () => {
  expect(run(dir, "npm", "test")).toContain("fail 0");
  expect(run(dir, "node", "preview.mjs")).toContain("2026-12-09 03:00  Drew, for 2026-12-09 09:00");
});

it("leaves Raj's unfinished work in the folder, but not in a separate copy", () => {
  run(dir, "bash", "setup.sh");
  expect(run(dir, "bash", "setup.sh")).toContain("Already set up.");
  expect(run(dir, "git", "status", "--short").trim()).toBe("M src/reminders.mjs");
  expect(run(dir, "node", "preview.mjs")).toContain("at undefined on");
  expect(compare()).toContain("Not there yet.");
  run(dir, "git", "worktree", "add", "-q", "-b", "worktree-quiet-hours", copy());
  expect(run(copy(), "node", "preview.mjs")).not.toContain("undefined");
});

it("finds a copy made for a desktop app or another agent, and keeps it out of the comparison's file list", () => {
  const other = mkdtempSync(path.join(tmpdir(), "lab-e2-1-other-"));
  try {
    cpSync("labs/e2-1-same-ticket-twice", other, { recursive: true });
    run(other, "bash", "setup.sh");
    run(other, "git", "worktree", "add", "-q", "quiet-hours");
    fix(path.join(other, "quiet-hours"), "17:00");
    const out = run(other, "node", "compare.mjs");
    expect(out).not.toContain("Not there yet.");
    expect(out.split("\nWith the steps\n")[1]).toContain("8 am to 5 pm): 0");
    expect(out.split("\nWith the steps\n")[0]).toContain("Files changed: src/reminders.mjs\n");
  } finally {
    rmSync(other, { recursive: true, force: true });
  }
});

it("shows what the quick version got wrong, and that the other one is what Sam wants", () => {
  fix(dir, "20:00");
  fix(copy(), "17:00");
  const quick = part("Just fix it"), steps = part("With the steps");
  expect(quick).toContain("Texts at night (9 pm to 8 am): 0");
  expect(quick).toContain("8 am to 5 pm): 5");
  expect(quick).toContain("Raj's unfinished work is mixed in: yes");
  expect(steps).toContain("8 am to 5 pm): 0");
  expect(steps).toContain("Raj's unfinished work is mixed in: no");
  expect(compare()).toMatch(/Drew +Dec 9 09:00 +Dec 9 03:00 +Dec 8 20:00 ! +Dec 8 17:00 +Dec 8 17:00/);
  expect(compare().match(/:\d\d !/g)).toHaveLength(5);
});

it("keeps the agent's file tools away from the comparison", () => {
  const { permissions } = JSON.parse(readFileSync("labs/e2-1-same-ticket-twice/.claude/settings.json", "utf8"));
  expect(permissions.deny).toContain("Read(/compare.mjs)");
});
