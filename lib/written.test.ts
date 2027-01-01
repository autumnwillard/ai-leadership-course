import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { answersToMarkdown, parseExercises } from "./written";

const root = "content/modules";
const lessons = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".mdx"))
  .map((f) => ({ file: f, source: readFileSync(join(root, f), "utf8") }));
const exercises = lessons.flatMap(({ file, source }) => parseExercises(source).map((e) => ({ file, ...e })));

describe("write, then compare exercises", () => {
  it("every one has an id and a prompt the app can read", () => {
    const uses = lessons.flatMap(({ file, source }) => (source.match(/<WriteThenCompare\b/g) ?? []).map(() => file));
    expect(uses.length).toBeGreaterThan(0);
    expect(exercises.map((e) => e.file)).toEqual(uses);
    for (const e of exercises) expect(e.id, e.file).toMatch(/^[a-z]+(\d+)?-\d+\.write-[a-z-]+$/);
  });

  it("no two share an id", () => {
    const ids = exercises.map((e) => e.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("refuses one without an id", () => {
    expect(() => parseExercises('<WriteThenCompare\n  prompt="Write."\n  checklist={[]}\n>')).toThrow("needs an id");
  });
});

it("copies everything as Markdown, by module, with each answer as it was typed", () => {
  const answer = { id: "a-1.write-x", lesson: "A1.1 First", prompt: "Write\na reply.", text: "Hi,\n\n- no\n", changed: "" };
  expect(answersToMarkdown([{ title: "A1 Module", answers: [answer, { ...answer, lesson: "A1.2 Second", text: "Yes" }] }])).toBe(
    "# Your answers\n\n## A1 Module\n\n### A1.1 First\n\n> Write\n> a reply.\n\nHi,\n\n- no\n\n### A1.2 Second\n\n> Write\n> a reply.\n\nYes\n",
  );
});

it("puts the weekly job's log first, with what they fixed", () => {
  const log = [
    { id: 2, date: "November 12, 2026", job: "Plan my week", used: true, fixed: "Two dates." },
    { id: 1, date: "November 5, 2026", job: "Plan my week", used: false, fixed: null },
  ];
  expect(answersToMarkdown([], log)).toBe(
    "# Your answers\n\n## Your weekly job\n\n### November 12, 2026\n\nPlan my week: used AI\n\n> What did you have to fix?\n\nTwo dates.\n\n### November 5, 2026\n\nPlan my week: not this week\n",
  );
});
