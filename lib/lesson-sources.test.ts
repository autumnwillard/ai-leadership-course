import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { lessonSources, pageOf, type SourceRef } from "./sources";

type Fact = { id: string; source: string; sourceTitle: string; confidence: "primary" | "press" | "secondary" };
const facts = parse(readFileSync("content/data/facts.yaml", "utf8")) as Fact[];
const root = "content/modules";
const lessons = readdirSync(root).flatMap((id) =>
  (parse(readFileSync(join(root, id, "module.yaml"), "utf8")).lessons as { slug: string; sources?: SourceRef[] }[]).flatMap((l) => {
    const file = join(root, id, `${l.slug}.mdx`);
    return existsSync(file) ? [{ key: `${id}/${l.slug}`, refs: l.sources ?? [], text: readFileSync(file, "utf8") }] : [];
  }),
);

/** Links that help you do something, rather than back up a claim. */
const HOW_TO = ["https://code.claude.com/docs/en/quickstart", "https://code.claude.com/docs/en/terminal-guide"];

describe("lesson sources", () => {
  it("every source is a checked fact", () => {
    for (const l of lessons) expect(() => lessonSources(l.refs, facts), l.key).not.toThrow();
  });

  it("every page a lesson links to is in its list of sources", () => {
    const missing = lessons.flatMap((l) => {
      const listed = lessonSources(l.refs, facts).map((s) => pageOf(s.href));
      const links = [...l.text.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => pageOf(m[1]));
      return [...new Set(links)].filter((u) => !listed.includes(u) && !HOW_TO.includes(u)).map((u) => `${l.key}: ${u}`);
    });
    expect(missing).toEqual([]);
  });

  it("lists a page once, with everything it backs up", () => {
    const f = (id: string, source: string): Fact => ({ id, source, sourceTitle: "T", confidence: "primary" });
    const list = lessonSources(
      [{ fact: "a", for: "One" }, { fact: "b", for: "Two" }, { fact: "c", for: "Three" }],
      [f("a", "https://www.x.com/p#one"), f("b", "https://www.x.com/p#two"), f("c", "https://y.com/q#only")],
    );
    expect(list.map((s) => [s.href, s.site, s.supports])).toEqual([
      ["https://www.x.com/p", "x.com", ["One", "Two"]],
      ["https://y.com/q#only", "y.com", ["Three"]],
    ]);
  });
});
