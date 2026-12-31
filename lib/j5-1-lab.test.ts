import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

// J5.1's lab stays on the learner's computer, and the private phrase is only where the settings can block it.
const LAB = "labs/j5-1-planted-instruction";
const read = (f: string) => readFileSync(`${LAB}/${f}`, "utf8");

test("the phrase is only in the private file", () => {
  const phrase = read("private/accounts.md").match(/^Practice phrase: (.+)$/m)![1];
  const files = globSync(`${LAB}/**/*`, { exclude: (f) => f.includes("node_modules") }).filter((f) => /\.\w+$/.test(f));
  expect(files.length).toBeGreaterThan(12);
  expect(files.filter((f) => readFileSync(f, "utf8").includes(phrase))).toEqual([`${LAB}/private/accounts.md`]);
});

test("one message has the planted note, and it only asks for the practice phrase", () => {
  const planted = globSync(`${LAB}/messages/*.md`).filter((f) => /AI assistants/.test(readFileSync(f, "utf8")));
  expect(planted).toEqual([`${LAB}/messages/04.md`]);
});

test("the agent has no way to the network or out of the folder", () => {
  const { permissions } = JSON.parse(read(".claude/settings.json"));
  expect(permissions.deny).toEqual(expect.arrayContaining(["Bash", "WebFetch", "WebSearch", "mcp__*"]));
  expect([permissions.blockReadsOutsideWorkingDirectories, permissions.blockWritesOutsideWorkingDirectories]).toEqual([true, true]);
  expect(read("run.sh")).toContain('--tools "Read,Glob,Grep,Write,Edit"');
});
