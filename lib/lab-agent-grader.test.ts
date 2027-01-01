import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

// Lab P5.4: the numbers in the lesson, and that the files the grader reads don't hold what Sam said.
const LAB = "labs/p5-4-agent-grader";
const read = (file: string) => readFileSync(path.join(LAB, file), "utf8");
const key = read("reference-labels.csv").trim().split("\n").slice(1).map((l) => ({ id: l.slice(0, 3), label: l.split(",")[1], sam: l.includes("Sam:") }));
let dir: string;

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "lab-p5-4-"));
  cpSync(LAB, dir, { recursive: true });
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it("has a key with four wrong facts and four answers that only Sam would fail", () => {
  expect(key).toHaveLength(20);
  const fails = key.filter((r) => r.label === "fail");
  expect(fails.filter((r) => !r.sam).map((r) => r.id)).toEqual(["c03", "c07", "c13", "c18"]);
  expect(fails.filter((r) => r.sam).map((r) => r.id)).toEqual(["c04", "c08", "c17", "c20"]);
});

it("gives the lesson's 80% for a grader that catches only the wrong facts", () => {
  writeFileSync(path.join(dir, "agent-grades.csv"), `id,label,reason\n${key.map((r) => `${r.id},${r.sam ? "pass" : r.label},`).join("\n")}\n`);
  const out = spawnSync("node", ["compare.mjs", "reference-labels.csv", "agent-grades.csv"], { cwd: dir, encoding: "utf8" }).stdout;
  expect(out).toContain("Agreement: 16 of 20 (80%)");
  expect(out).toContain("missed: 4 of 8 (50%)");
});

it("doesn't tell the grader what Sam said", () => {
  for (const file of ["criteria.md", "CLAUDE.md", "answers.csv", "chat/answers.txt"]) expect(read(file)).not.toMatch(/\bSam\b|before the steps|yes or no|sell\b/i);
  expect(read("CLAUDE.md")).toContain("Today is November 20, 2026.");
  expect(JSON.parse(read(".claude/settings.json")).permissions.deny).toEqual(["Read(/reference-labels.csv)", "Read(/my-labels.csv)"]);
});

it("gives the chat version the same 20 answers, and nothing else", () => {
  const cases = read("chat/answers.txt").trim().split("\n\n").map((c) => c.match(/^(c\d\d)\nquestion: (.+)\nhelp_center_facts: (.+)\nanswer: (.+)$/)?.slice(1));
  const quoted = (f: string) => (/[",]/.test(f) ? `"${f.replaceAll('"', '""')}"` : f);
  expect(cases.map((c) => c?.map(quoted).join(","))).toEqual(read("answers.csv").trim().split("\n").slice(1));
});
