import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readLabFiles } from "./lab-files";
import { joinFiles } from "./lab-paste";

vi.mock("server-only", () => ({}));

describe("readLabFiles", () => {
  let labs = "";
  beforeAll(() => {
    labs = path.join(mkdtempSync(path.join(tmpdir(), "lab-files-")), "labs");
    mkdirSync(path.join(labs, "u9-lab", "notes"), { recursive: true });
    mkdirSync(path.join(labs, "u9-lab-two"));
    writeFileSync(path.join(labs, "u9-lab", "a.md"), "A\n");
    writeFileSync(path.join(labs, "u9-lab", "notes", "b.csv"), "x,y\n1,2\n");
    writeFileSync(path.join(labs, "u9-lab", "notes", "a.md"), "another A");
    writeFileSync(path.join(labs, "u9-lab", ".env"), "secret");
    writeFileSync(path.join(labs, "u9-lab-two", "c.md"), "another lab's");
    writeFileSync(path.join(labs, "..", "outside.md"), "outside");
    symlinkSync(path.join(labs, "..", "outside.md"), path.join(labs, "u9-lab", "link.md"));
  });
  afterAll(() => rmSync(path.dirname(labs), { recursive: true, force: true }));

  it("reads the listed files, under their own names", () => {
    const files = readLabFiles(labs, "u9-lab", ["a.md", "notes/b.csv"]);
    expect(files).toEqual([{ name: "a.md", text: "A\n" }, { name: "b.csv", text: "x,y\n1,2\n" }]);
    expect(joinFiles(files)).toBe("=== a.md ===\n\nA\n\n=== b.csv ===\n\nx,y\n1,2\n");
  });

  it.each(["../outside.md", "notes/../../../outside.md", "/etc/hosts.md", "../u9-lab-two/c.md", "./a.md", "notes\\..\\a.md", "%2e%2e/outside.md", ".env", "notes", "link.md", "missing.md", ""])(
    "won't read %j",
    (file) => expect(() => readLabFiles(labs, "u9-lab", [file])).toThrow(),
  );

  it("won't take a folder outside labs/, or two files a chatbot couldn't tell apart", () => {
    expect(() => readLabFiles(labs, "..", ["outside.md"])).toThrow();
    expect(() => readLabFiles(labs, "u9-lab", ["a.md", "notes/a.md"])).toThrow(/same name/);
  });
});

describe("chat versions in the lessons", async () => {
  const { getAllLabs } = await import("./content");
  const labs = (await getAllLabs()).map(({ module, lesson, lab }) => {
    const file = `content/modules/${module.id}/${lesson.slug}.mdx`;
    const inChat = readFileSync(file, "utf8").match(/<InChat\b([\s\S]*?)>\n([\s\S]*?)<\/InChat>/);
    const list = (prop: string) => [...(inChat?.[1].match(new RegExp(`\\b${prop}=\\{\\[([^\\]]*)`))?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    return { lab, steps: inChat?.[2], files: list("files"), later: list("later") };
  });
  const chats = labs.filter((l) => l.steps);

  it("a lab that needs Claude Code says what carries over, and one for any agent has notes to copy or has you write them", () => {
    for (const { lab } of labs) {
      if (lab.agent !== "any") expect(lab.elsewhere, lab.id).toBeTruthy();
      else if (lab.folder && lab.id !== "e2-2") expect(existsSync(`labs/${lab.folder}/CLAUDE.md`), lab.id).toBe(true);
    }
  });

  it("`chat: true` is set on exactly the labs that have one", () => {
    expect(labs.filter((l) => l.lab.chat).map((l) => l.lab.id)).toEqual(chats.map((l) => l.lab.id));
    expect(chats.length).toBeGreaterThanOrEqual(3);
    for (const { lab } of chats) expect(lab.where).toBe("either");
  });

  it.each(chats.map((c) => [c.lab.id, c] as const))("%s: its files can be pasted, and its steps don't need a terminal", (_, { lab, files, later, steps }) => {
    const read = readLabFiles("labs", lab.folder!, [...files, ...later]);
    if (lab.id !== "u2-7") expect(read.length).toBeGreaterThan(0); // that one uses the learner's own work
    expect(joinFiles(read).length).toBeLessThan(15_000);
    expect(files.concat(later)).not.toContain("CLAUDE.md"); // it talks to an agent in the folder
    const prompts = [...steps!.matchAll(/text=\{`([\s\S]*?)`\}/g)].map((m) => m[1]).join("\n");
    expect(prompts).not.toMatch(/\bbash\b|\bnode\b|save it|write [\w-]+\.md|sources\/|feedback\/|notes\//i);
    expect(steps).not.toMatch(/`\/(clear|exit)`/);
  });
});
