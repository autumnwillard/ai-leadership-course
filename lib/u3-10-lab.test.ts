import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The U3.10 lab counts on its practice tracker: how many issues there are, the pages, and the record of changes.
const dir = mkdtempSync(path.join(tmpdir(), "u3-10-"));
let server: ReturnType<typeof spawn>;
let lines: AsyncIterator<string>;
let id = 0;

async function ask(method: string, params = {}) {
  server.stdin!.write(JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) + "\n");
  return JSON.parse((await lines.next()).value).result;
}
const call = async (name: string, args = {}) => (await ask("tools/call", { name, arguments: args })).content[0].text as string;
const read = (file: string) => readFileSync(path.join(dir, "tracker", file), "utf8");

beforeAll(() => {
  cpSync("labs/u3-10-shared-tracker", dir, { recursive: true });
  server = spawn("node", ["tracker/server.mjs"], { cwd: dir });
  lines = createInterface({ input: server.stdout! })[Symbol.asyncIterator]();
});
afterAll(() => {
  server.kill();
  rmSync(dir, { recursive: true, force: true });
});

describe("U3.10 lab tracker", () => {
  it("offers eight tools, and five of them change things", async () => {
    const { tools } = (await ask("tools/list")) as { tools: { name: string; annotations: { readOnlyHint: boolean } }[] };
    expect(tools).toHaveLength(8);
    expect(tools.filter((t) => !t.annotations.readOnlyHint).map((t) => t.name)).toEqual(["add_comment", "update_issue", "close_issue", "reopen_issue", "delete_issue"]);
  });

  it("lists 43 open issues, 20 at a time", async () => {
    expect(await call("search_issues", { status: "open" })).toMatch(/^Showing 1-20 of 43\. Page 1 of 3\./);
    expect(await call("search_issues")).toMatch(/of 46\./);
  });

  it("has the pairs that the lesson names", async () => {
    const title = async (n: number) => JSON.parse(await call("get_issue", { id: `LARK-${n}` })).title as string;
    for (const [a, b] of [[118, 135], [114, 138], [134, 141], [122, 140]]) expect(await title(a)).toBe(await title(b));
    expect(await title(131)).toBe("Outlook appointments show an hour late");
    expect(await title(137)).toBe("Wrong time in Outlook after the clock change");
    expect(await call("get_issue", { id: "LARK-143" })).toContain("a colleague with a .com address got the email");
  });

  it("records closing and reopening, and both send an email", async () => {
    await call("close_issue", { id: "LARK-132", reason: "duplicate of LARK-112" });
    expect(read("issues.md")).toMatch(/## LARK-132 .*\n\n\*\*Closed\.\*\*/);
    await call("reopen_issue", { id: "LARK-132" });
    expect(read("issues.md")).toMatch(/## LARK-132 .*\n\n\*\*Open\.\*\*/);
    expect(read("activity.md").trim().split("\n")).toEqual([
      "# Activity",
      '- LARK-132 "Online booking doesn\'t load in Safari": you closed it, and gave the reason "duplicate of LARK-112". Emailed: Hugo, Chloe.',
      '- LARK-132 "Online booking doesn\'t load in Safari": you reopened it. Emailed: Hugo, Chloe.',
    ]);
  });
});
