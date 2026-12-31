import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

// Lab J2.4: eval.mjs from start to finish, with a stand-in for Claude Code that answers with the model's name.
let dir: string;
const at = (...p: string[]) => path.join(dir, "lab", ...p);
const env = () => ({ ...process.env, PATH: `${path.join(dir, "bin")}:${process.env.PATH}` });
const go = (...args: string[]) => spawnSync("node", ["eval.mjs", ...args], { cwd: at(), env: env(), encoding: "utf8" });

const STUB = `#!/usr/bin/env node
const { appendFileSync, readFileSync, readdirSync } = require("node:fs");
const model = process.argv[process.argv.indexOf("--model") + 1];
const prompt = readFileSync(0, "utf8");
appendFileSync(process.env.STUB_LOG, JSON.stringify({ prompt, files: readdirSync(".") }) + "\\n");
console.log(JSON.stringify({ result: "## An answer\\n[1A] pass or fail: pass", duration_ms: 2000, total_cost_usd: 0.01, modelUsage: { side: { costUSD: 0.001 }, [model + "-full"]: { costUSD: 0.009 } } }));
`;

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "lab-j2-4-"));
  cpSync("labs/j2-4-eval-set", at(), { recursive: true });
  mkdirSync(path.join(dir, "bin"));
  writeFileSync(path.join(dir, "bin/claude"), STUB);
  chmodSync(path.join(dir, "bin/claude"), 0o755);
  process.env.STUB_LOG = path.join(dir, "log");
});
afterAll(() => {
  delete process.env.STUB_LOG;
  rmSync(dir, { recursive: true, force: true });
});

it("says what to do when there are no tasks, and stops before sending an email address", () => {
  expect(go("run").stderr).toContain("no tasks in tasks/ yet");
  writeFileSync(at("tasks/1.md"), readFileSync(at("tasks/_template.md"), "utf8").replace("What you'd type", `Write to jo${"@"}clinic.test. What you'd type`));
  expect(go("run").stderr).toContain("Nothing has been sent");
  rmSync(at("tasks/1.md"));
  expect(existsSync(path.join(dir, "log"))).toBe(false);
});

it("asks without showing the AI what a good answer contains, and hides which option wrote what", () => {
  expect(go("run", "starter").status).toBe(0);
  const calls = readFileSync(path.join(dir, "log"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  expect(calls).toHaveLength(24);
  for (const c of calls) {
    expect(c.prompt).not.toContain("A good answer contains");
    expect(c.files).toEqual([]);
  }
  const judge = readFileSync(at("judge.md"), "utf8");
  expect(judge.match(/^### Answer/gm)).toHaveLength(24);
  expect(judge).not.toMatch(/tier|haiku|sonnet/i);
  expect(go("run", "starter").stderr).toContain("answers waiting");
});

it("won't reveal until every answer is marked, then counts for the right option", () => {
  expect(go("reveal").stderr).toContain("isn't finished");
  const key = JSON.parse(readFileSync(at(".key.json"), "utf8"));
  let judge = readFileSync(at("judge.md"), "utf8");
  for (const a of key.answers) {
    const fast = a.option === "Fast tier";
    judge = judge.replace(`\n[${a.id}] pass or fail: \n`, `\n[${a.id}] pass or fail: ${fast ? "fail" : "Pass"}\n`).replace(`[${a.id}] minutes to fix: `, `[${a.id}] minutes to fix: ${fast ? 2 : 0}`);
  }
  writeFileSync(at("judge.md"), judge);
  const out = go("reveal").stdout;
  expect(out).toContain("| Answers that passed | 0 of 12 | 12 of 12 |");
  expect(out).toContain("| Minutes to fix them all | 24 | 0 |");
  expect(out).toContain("-full |");
  expect(out).toContain("**Workhorse tier** never passed: none");
  expect(readdirSync(at("results"))).toHaveLength(2);
  expect(existsSync(at(".key.json")) || existsSync(at("judge.md"))).toBe(false);
});

it("keeps the agent away from the answers and the key", () => {
  const { permissions } = JSON.parse(readFileSync(at(".claude/settings.json"), "utf8"));
  expect(permissions.deny).toEqual(expect.arrayContaining(["Read(/.key.json)", "Read(/judge.md)"]));
  expect(execFileSync("node", ["--check", at("eval.mjs")]).toString()).toBe("");
});
