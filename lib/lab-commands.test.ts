import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { hiddenFiles, labCommands } from "./lab-commands";

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

/** A temp HOME plus a course checkout whose path has a space and a quote in it. */
function setup() {
  const home = mkdtempSync(path.join(tmpdir(), "lab-cmd-"));
  dirs.push(home);
  const labs = path.join(home, "my course's repo", "labs");
  mkdirSync(path.join(labs, "u9-lab", "desk"), { recursive: true });
  writeFileSync(path.join(labs, "u9-lab", "notes.md"), "original");
  mkdirSync(path.join(labs, "u9-lab", ".claude"));
  writeFileSync(path.join(labs, "u9-lab", ".claude", "settings.json"), "{}");
  // `claude` is replaced by a stub that prints where it was started.
  const run = (cmd: string) =>
    execFileSync("bash", ["-c", cmd.replace(/&& claude --permission-mode \w+$/, "&& pwd")], { env: { ...process.env, HOME: home } })
      .toString()
      .trim();
  return { home, labs, run };
}

describe("labCommands", () => {
  it("copies the lab to ~/starboard-labs once and keeps the learner's changes on rerun", () => {
    const { home, labs, run } = setup();
    const { start } = labCommands(labs, "u9-lab");
    expect(start).toContain("~/starboard-labs");
    expect(run(start)).toBe(path.join(home, "starboard-labs", "u9-lab"));
    const notes = path.join(home, "starboard-labs", "u9-lab", "notes.md");
    writeFileSync(notes, "edited");
    run(start);
    expect(readFileSync(notes, "utf8")).toBe("edited");
    expect(existsSync(path.join(home, "starboard-labs", "u9-lab", ".claude", "settings.json"))).toBe(true);
    expect(existsSync(path.join(home, "starboard-labs", "u9-lab", "u9-lab"))).toBe(false);
  });

  it("starts in a subfolder but copies the whole lab", () => {
    const { home, labs, run } = setup();
    expect(run(labCommands(labs, "u9-lab/desk").start)).toBe(path.join(home, "starboard-labs", "u9-lab", "desk"));
    expect(existsSync(path.join(home, "starboard-labs", "u9-lab", "notes.md"))).toBe(true);
  });

  it("start over replaces the copy with a fresh one", () => {
    const { home, labs, run } = setup();
    const cmds = labCommands(labs, "u9-lab");
    run(cmds.start);
    const notes = path.join(home, "starboard-labs", "u9-lab", "notes.md");
    writeFileSync(notes, "edited");
    writeFileSync(path.join(home, "starboard-labs", "u9-lab", "extra.md"), "x");
    expect(run(cmds.reset)).toBe(path.join(home, "starboard-labs", "u9-lab"));
    expect(readFileSync(notes, "utf8")).toBe("original");
    expect(existsSync(path.join(home, "starboard-labs", "u9-lab", "extra.md"))).toBe(false);
  });

  it("starts in an explicit permission mode, manual unless the lab says otherwise", () => {
    expect(labCommands("/x", "u9-lab").start).toMatch(/claude --permission-mode manual$/);
    const cmds = labCommands("/x", "u9-lab", "plan");
    expect(cmds.start).toMatch(/claude --permission-mode plan$/);
    expect(cmds.reset).toMatch(/claude --permission-mode plan$/);
  });

  it("rejects folders that could escape the labs directory", () => {
    expect(() => labCommands("/x", "../etc")).toThrow();
    expect(() => labCommands("/x", "a b")).toThrow();
  });

  it("copies without starting an agent, and leaves other agents the lab's notes", () => {
    const { home, labs, run } = setup();
    writeFileSync(path.join(labs, "u9-lab", "CLAUDE.md"), "# The lab\n");
    const copy = path.join(home, "starboard-labs", "u9-lab");
    const cmds = labCommands(labs, "u9-lab", "manual", ["it's/answers.csv"]);
    expect(run(`${cmds.copy} && pwd`)).toBe(copy);
    expect(existsSync(path.join(copy, "AGENTS.md"))).toBe(false);
    writeFileSync(path.join(copy, "notes.md"), "edited");
    run(cmds.copyForOthers);
    expect(readFileSync(path.join(copy, "AGENTS.md"), "utf8")).toMatch(/^# The lab\n- Do not open or search it's\/answers\.csv\./);
    expect(readFileSync(path.join(copy, "notes.md"), "utf8")).toBe("edited");
    expect(cmds.copy + cmds.copyForOthers).not.toContain("claude ");
  });

  it("finds the files a lab's settings keep the agent out of", () => {
    const deny = ["Bash", "mcp__*", "Read(/answers.md)", "Edit(/answers.md)", "Read(/.first/**)"];
    expect(hiddenFiles(JSON.stringify({ permissions: { deny } }))).toEqual(["answers.md", ".first"]);
    expect(hiddenFiles("{}")).toEqual([]);
  });
});
