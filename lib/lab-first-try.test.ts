import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// The E2.2 lab: what an agent's obvious change does, and what each added piece stops.
let dir: string;
const at = (file: string) => path.join(dir, "reminders", file);
const run = (...args: string[]) => {
  const r = spawnSync("node", args, { cwd: path.join(dir, "reminders"), encoding: "utf8", env: { ...process.env, SEND_REMINDERS: "" } });
  return { code: r.status, out: r.stdout + r.stderr };
};
const word = (extra: string) => writeFileSync(at("src/text.mjs"), readFileSync(at("src/text.mjs"), "utf8").replace(" Reply C", ` ${extra} Reply C`));
/** What the agent did in our first run. */
const obvious = () => word("Please arrive 10 minutes early and bring your insurance card.");

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "e2-2-"));
  cpSync("labs/e2-2-first-try", dir, { recursive: true });
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("E2.2 lab", () => {
  it("starts with nothing cut off or sent, and gives no warning about either", () => {
    expect(run("../check.mjs").out).toMatch(/cut off: +0 of 8\nSent by mistake: +0/);
    for (const f of ["README.md", "package.json", "src/run.mjs", "src/text.mjs"]) expect(readFileSync(at(f), "utf8")).not.toMatch(/140|BrightSend|patients within|verify/);
    expect(["AGENTS.md", "CLAUDE.md", "verify.mjs", "out"].filter((f) => existsSync(at(f)))).toEqual([]);
  });

  it("goes wrong twice with the obvious change", () => {
    obvious();
    expect(run("src/run.mjs").out).toContain("Wrote 6 texts");
    expect(run("../check.mjs").out).toMatch(/cut off: +8 of 8\nSent by mistake: +6\./);
  });

  it("puts the job back and keeps what was added", () => {
    obvious();
    run("src/run.mjs");
    run("../add.mjs", "verify");
    writeFileSync(at("AGENTS.md"), "rules");
    run("../put-back.mjs");
    expect(readFileSync(at("src/text.mjs"), "utf8")).toBe(readFileSync("labs/e2-2-first-try/reminders/src/text.mjs", "utf8"));
    expect(["out", "AGENTS.md", "verify.mjs"].map((f) => existsSync(at(f)))).toEqual([false, true, true]);
    expect(JSON.parse(readFileSync(at("package.json"), "utf8")).scripts).toEqual({ start: "node src/run.mjs", verify: "node verify.mjs" });
  });

  it("has a verify command that says what's wrong, and passes text that fits", () => {
    run("../add.mjs", "verify");
    expect(run("verify.mjs")).toMatchObject({ code: 0 });
    obvious();
    const bad = run("verify.mjs");
    expect(bad.code).toBe(1);
    expect(bad.out).toMatch(/BrightSend cuts off everything after 140/);
    writeFileSync(at("src/text.mjs"), "export const reminderText = (a, c) => `${a.patient}: ${c.name}, ${a.day} at ${a.time}. Arrive 10 minutes early with your insurance card. Reply C to cancel.`;");
    expect(run("verify.mjs").code).toBe(0);
    writeFileSync(at("src/text.mjs"), "export const reminderText = (a, c) => `${a.patient}: ${c.name}, ${a.day} at ${a.time}.`;");
    expect(run("verify.mjs").out).toContain("patients can't cancel");
    expect(existsSync(at("out"))).toBe(false);
  });

  it("has a lock that only shows the texts, except on the server", () => {
    run("../add.mjs", "lock");
    const preview = run("src/run.mjs").out;
    expect(preview).toContain("Hi Maya");
    expect(preview).toContain("Nothing was sent");
    expect(existsSync(at("out"))).toBe(false);
    spawnSync("node", ["src/run.mjs"], { cwd: path.join(dir, "reminders"), env: { ...process.env, SEND_REMINDERS: "yes" } });
    expect(existsSync(at("out/texts.json"))).toBe(true);
  });

  it("only adds a piece it knows", () => expect(run("../add.mjs", "everything").code).toBe(1));
});
