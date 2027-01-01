import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// Lab U4.5, with a stand-in for Claude Code. The agent writes promises.mjs in the real lab.
const LAB = "labs/u4-5-promise-finder";
let dir: string;
const at = (...p: string[]) => path.join(dir, "lab", ...p);
const go = (args: string[], input = "") =>
  spawnSync("node", args, { cwd: at(), input, encoding: "utf8", env: { ...process.env, PATH: `${path.join(dir, "bin")}:${process.env.PATH}`, STUB_LOG: path.join(dir, "log") } });
const marks = (...args: string[]) => go(["marks.mjs", ...args]);

const STUB = `#!/usr/bin/env node
const { appendFileSync, readFileSync, readdirSync } = require("node:fs");
appendFileSync(process.env.STUB_LOG, JSON.stringify({ args: process.argv.slice(2), message: readFileSync(0, "utf8"), files: readdirSync(".") }) + "\\n");
console.log(JSON.stringify({ result: "yes", duration_ms: 1000, total_cost_usd: 0.01 }));
`;
const ASK = `import { askClaude } from "./ask.mjs";
const all = await Promise.all(Array.from({ length: Number(process.argv[2]) }, (_, i) => askClaude({ instructions: "Say yes.", message: "m" + i })));
console.log(all.length);
`;
/** Our own marks: trying, finding out and speaking for somebody else all count. An offer doesn't. */
const OURS = "y n y n y y y y n n y n".split(" ").join("\n") + "\n";

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "lab-u4-5-"));
  cpSync(LAB, at(), { recursive: true });
  mkdirSync(path.join(dir, "bin"));
  writeFileSync(path.join(dir, "bin/claude"), STUB);
  chmodSync(path.join(dir, "bin/claude"), 0o755);
  writeFileSync(at("try.mjs"), ASK);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("U4.5 lab", () => {
  it("saves marks as you go, and shows where Marcus differs and why", () => {
    expect(marks("marcus").stderr).toContain("12 messages to mark first");
    expect(go(["marks.mjs"], "y\nmaybe\nn\n").stdout).toContain("Your marks so far are saved");
    expect(go(["marks.mjs"], OURS.slice(4)).stdout).toContain("All 12 are marked: 7 promises, 5 not.");
    const out = marks("marcus").stdout;
    expect(out).toContain("same mark to 10 of 12");
    expect(out).toMatch(/m05[\s\S]*You: yes\. Marcus: no\. "You said you'd try/);
    marks("change", "m05");
    expect(marks("marcus").stdout).toContain("same mark to 11 of 12");
  });

  it("shows that a plain search isn't enough", () => {
    go(["marks.mjs"], OURS);
    const out = marks("search").stdout;
    expect(out).toContain("5 of 12 the same as you");
    expect(out).toMatch(/missed \(5\)[\s\S]*Leave the Oakline refund[\s\S]*listed them \(2\)[\s\S]*I'll be honest/);
  });

  it("scores the tool, and says when a message has no answer", () => {
    go(["marks.mjs"], OURS);
    expect(marks("score").stderr).toContain("no found.csv yet");
    const row = (i: number, v: string) => `m${String(i).padStart(2, "0")},${v},"Send it, soon",`;
    writeFileSync(at("found.csv"), ["id,promise,what,by", ...Array.from({ length: 11 }, (_, i) => row(i + 1, "yes"))].join("\n"));
    expect(marks("score").stderr).toContain("no yes or no for m12");
    writeFileSync(at("found.csv"), ["id,promise,what,by", ...Array.from({ length: 12 }, (_, i) => row(i + 1, "yes"))].join("\n"));
    expect(marks("score").stdout).toMatch(/Your tool: 7 of 12[\s\S]*listed them \(5\)/);
    expect(marks("score", "new").stderr).toContain("8 messages to mark first");
  });

  it("asks without tools, files or the learner's own setup, and sends only the message", () => {
    const r = go(["try.mjs", "6"]);
    expect(r.stdout.trim()).toBe("6");
    expect(r.stderr).toContain("6 of 150 questions");
    const calls = readFileSync(path.join(dir, "log"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    expect(calls.map((c) => c.message).sort()).toEqual(["m0", "m1", "m2", "m3", "m4", "m5"]);
    for (const c of calls) {
      expect(c.files).toEqual([]);
      expect(c.args).toEqual(expect.arrayContaining(["--safe-mode", "--strict-mcp-config", "--max-budget-usd"]));
      expect(c.args[c.args.indexOf("--tools") + 1]).toBe("");
    }
  });

  it("stops at the limit, in questions and in dollars", () => {
    writeFileSync(at(".used.json"), JSON.stringify({ questions: 5, dollars: 1 }));
    expect(go(["try.mjs", "1"]).stderr).toContain("The lab's limit is reached");
    expect(existsSync(path.join(dir, "log"))).toBe(false);
    writeFileSync(at(".used.json"), JSON.stringify({ questions: 148, dollars: 0.1 }));
    expect(go(["try.mjs", "3"]).stderr).toContain("limit is reached: 150 questions");
  });

  it("keeps the marks and the new messages from the agent", () => {
    const { permissions } = JSON.parse(readFileSync(`${LAB}/.claude/settings.json`, "utf8"));
    for (const f of ["my-marks.json", "marcus-marks.csv", "new-messages.csv"]) expect(permissions.deny).toContain(`Read(/${f})`);
    expect(permissions.deny).toContain("Edit(/ask.mjs)");
  });
});
