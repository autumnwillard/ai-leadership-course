import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { agreed, compare, nextOpen, pieces, QUESTIONS, SOURCES, VERDICTS, type Answers } from "./sources-model";

const lesson = parse(readFileSync("content/modules/p1-how-ai-is-changing-product/module.yaml", "utf8")).lessons.find((l: { slug: string }) => l.slug.startsWith("03-"));
const facts = parse(readFileSync("content/data/facts.yaml", "utf8")) as { id: string; source: string }[];
const listed = lesson.sources.map((s: { fact: string }) => facts.find((f) => f.id === s.fact)?.source);

describe("sources (P1.3)", () => {
  it("links only to pages in the lesson's list of sources, and links every source at least once", () => {
    for (const s of SOURCES) {
      const links = QUESTIONS.flatMap((q) => pieces(s.facts[q.id].text)).flatMap((p) => ("href" in p ? [p.href] : []));
      expect(links.length, s.name).toBeGreaterThan(0);
      for (const l of links) expect(listed).toContain(l);
    }
  });

  it("says so wherever the lesson has no answer", () => {
    for (const s of SOURCES) for (const q of QUESTIONS) expect(/lesson doesn't say/.test(s.facts[q.id].text), `${s.id} ${q.id}`).toBe(s.facts[q.id].mark === "unsaid");
  });

  it("shows that selling something can't decide it, and being able to check it can", () => {
    expect(SOURCES.every((s) => s.facts.sell.mark === "careful" && s.by !== "sell")).toBe(true);
    for (const s of SOURCES) expect(s.facts.check.mark === "helps", s.name).toBe(s.verdict === "follow");
  });

  it("answers every verdict, and agrees only with its own", () => {
    for (const s of SOURCES)
      for (const v of VERDICTS) {
        const c = compare(s, { verdict: v.id, by: "age" });
        expect(c.same).toBe(v.id === s.verdict);
        expect(c.text?.length).toBeGreaterThan(40);
      }
  });

  it("finds the next source and counts matching verdicts", () => {
    const all: Answers = {};
    let at = 2;
    const order = [];
    while (true) {
      order.push(at);
      all[SOURCES[at].id] = { verdict: "follow", by: "check" };
      const n = nextOpen(at, all);
      if (n === null) break;
      at = n;
    }
    expect(order).toEqual([2, 3, 0, 1]);
    expect(agreed(all)).toBe(2);
  });
});
