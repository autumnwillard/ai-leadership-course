import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { afterAll, beforeAll, expect, it } from "vitest";

// Lab U3.11: the numbers the lesson gives the reader, checked against a copy of the practice tracker.
type Tool = { name: string };
let dir: string;
let server: ReturnType<typeof start>;

function start(cwd: string) {
  const child = spawn("node", ["tracker/server.mjs"], { cwd, stdio: ["pipe", "pipe", "inherit"] });
  const waiting: ((r: { tools: Tool[]; content: { text: string }[] }) => void)[] = [];
  createInterface({ input: child.stdout }).on("line", (l) => waiting.shift()!(JSON.parse(l).result));
  let id = 0;
  const ask = (method: string, params = {}) =>
    new Promise<{ tools: Tool[]; content: { text: string }[] }>((done) => {
      waiting.push(done);
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) + "\n");
    });
  return { stop: () => child.kill(), ask, call: async (name: string, args = {}) => (await ask("tools/call", { name, arguments: args })).content[0].text };
}
const run = (...args: string[]) => execFileSync("node", args, { cwd: dir }).toString();

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "lab-u3-11-"));
  cpSync("labs/u3-11-check-the-record", dir, { recursive: true });
  server = start(dir);
});
afterAll(() => {
  server.stop();
  rmSync(dir, { recursive: true, force: true });
});

it("shows 20 at a time and says how many there are", async () => {
  expect(await server.call("search_issues", { status: "open" })).toContain("Showing 1-20 of 48. Page 1 of 3.");
  expect(await server.call("search_issues", { status: "open", query: "reminder" })).toContain("Showing 1-20 of 29. Page 1 of 2.");
  expect((await server.call("search_issues", { status: "open", query: "reminder", page: 2 })).split("\n")).toHaveLength(10);
});

it("has two reminder issues that the word doesn't find, and three it finds by mistake", async () => {
  const found = (await server.call("search_issues", { status: "open", query: "reminder" })) + (await server.call("search_issues", { status: "open", query: "reminder", page: 2 }));
  for (const id of ["LARK-321", "LARK-335"]) expect(found).not.toContain(id);
  for (const id of ["LARK-328", "LARK-347", "LARK-357"]) expect(found).toContain(id);
});

it("logs each move, and the team goes from 19 to 28 to 29", async () => {
  expect(run("view.mjs", "Reminders")).toContain("Reminders: 19 open issues");
  for (const n of [319, 321, 324, 333, 335, 341, 344, 353, 362]) await server.call("update_issue", { id: `LARK-${n}`, team: "Reminders" });
  const activity = () => readFileSync(path.join(dir, "tracker/activity.md"), "utf8");
  expect(activity().match(/^- You changed team/gm)).toHaveLength(9);
  expect(run("view.mjs", "Reminders")).toContain("Reminders: 28 open issues");
  run("weekend.mjs");
  run("weekend.mjs"); // a second time changes nothing
  expect(run("view.mjs", "Reminders")).toContain("Reminders: 29 open issues");
  expect(activity().match(/^- Sam /gm)).toHaveLength(3);
});

it("turns off deleting, and only lets the reading tools run without asking", async () => {
  const { permissions } = JSON.parse(readFileSync(path.join(dir, ".claude/settings.json"), "utf8"));
  const tools = (await server.ask("tools/list")).tools.map((t) => `mcp__tracker__${t.name}`);
  for (const rule of [...permissions.allow, ...permissions.deny].filter((r: string) => r.startsWith("mcp__"))) expect(tools).toContain(rule);
  expect(permissions.deny).toEqual(["mcp__tracker__delete_issue", "Read(/tracker/**)", "Read(/view.mjs)", "Read(/weekend.mjs)"]);
  expect(permissions.allow).not.toContain("mcp__tracker__update_issue");
});
