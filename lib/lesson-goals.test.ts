import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { stepTitlesFromSource } from "./step-titles";

const root = join(process.cwd(), "content/modules");
type Goal = { text: string; practice: string };

const lessons = readdirSync(root).flatMap((id) => {
  const { lessons } = parse(readFileSync(join(root, id, "module.yaml"), "utf8")) as { lessons: { slug: string; goals?: Goal[] }[] };
  return lessons.flatMap(({ slug, goals = [] }) => {
    const file = join(root, id, `${slug}.mdx`);
    return existsSync(file) ? [{ key: `${id}/${slug}`, goals, titles: stepTitlesFromSource(readFileSync(file, "utf8")) }] : [];
  });
});

describe("lesson goals", () => {
  it("every written lesson has one to three", () =>
    expect(lessons.filter((l) => l.goals.length < 1 || l.goals.length > 3).map((l) => l.key)).toEqual([]));

  it("each goal names a step in its lesson where it's practiced", () =>
    expect(lessons.flatMap((l) => l.goals.filter((g) => !l.titles.includes(g.practice)).map((g) => `${l.key}: ${g.practice}`))).toEqual([]));

  // You can't watch someone understand something, so it can't be checked.
  it("each goal is something you could watch someone do", () =>
    expect(lessons.flatMap((l) => l.goals).map((g) => g.text).filter((t) => /^(understand|know|learn|appreciate|be aware|become|see how)\b/i.test(t))).toEqual([]));
});
