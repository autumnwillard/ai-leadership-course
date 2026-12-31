import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

// If the right answer is usually the longest or the shortest, you can pass without reading the question.
// A tie doesn't count, because then the length doesn't point to one option.
type Question = { id: string; from: string; quiz: boolean; right: number; wrong: number[] };
const root = join(process.cwd(), "content/modules");

function fromLesson(src: string, from: string): Question[] {
  return [...src.matchAll(/<Check\n([\s\S]*?)\n\s*\/>/g)].flatMap(([, block]) => {
    const answer = block.match(/answer=\{(\d)\}/);
    const lengths = [...block.matchAll(/^ {4}["'](.*)["'],?$/gm)].map((m) => m[1].length);
    if (!answer || lengths.length < 3) return [];
    const right = Number(answer[1]);
    return [{ id: block.match(/id="(.*?)"/)![1], from, quiz: false, right: lengths[right], wrong: lengths.filter((_, i) => i !== right) }];
  });
}

function fromQuiz(src: string, from: string): Question[] {
  const questions = (parse(src)?.questions ?? []) as { id: string; type: string; options: { text: string; correct?: boolean }[] }[];
  return questions
    .filter((q) => q.type === "single")
    .map((q) => ({
      id: q.id,
      from,
      quiz: true,
      right: q.options.find((o) => o.correct)!.text.length,
      wrong: q.options.filter((o) => !o.correct).map((o) => o.text.length),
    }));
}

const questions = readdirSync(root, { recursive: true, encoding: "utf8" }).flatMap((f) => {
  const from = f.split(sep)[0];
  if (f.endsWith(".mdx")) return fromLesson(readFileSync(join(root, f), "utf8"), from);
  if (f.endsWith("quiz.yaml") || f.endsWith("diagnostic.yaml")) return fromQuiz(readFileSync(join(root, f), "utf8"), from);
  return [];
});

const longest = (q: Question) => q.right > Math.max(...q.wrong);
const shortest = (q: Question) => q.right < Math.min(...q.wrong);
const quizzes = questions.filter((q) => q.quiz);
const checks = questions.filter((q) => !q.quiz);
const modules = [...new Set(quizzes.map((q) => q.from))];

describe("answer lengths", () => {
  it("finds the questions", () => {
    expect(checks.length).toBeGreaterThan(100);
    expect(quizzes.length).toBeGreaterThan(50);
  });

  it("never has a right answer that stands out as the longest", () =>
    expect(questions.filter((q) => q.right > Math.max(...q.wrong) * 1.25).map((q) => q.id)).toEqual([]));

  it("never has a right quiz answer that stands out as the shortest", () =>
    expect(quizzes.filter((q) => q.right < Math.min(...q.wrong) * 0.8).map((q) => q.id)).toEqual([]));

  // With four options, chance is 25%.
  it.each([
    ["quizzes", quizzes],
    ["lesson checks", checks],
  ])("has the right answer longest or shortest about as often as chance would, in %s", (_, group) => {
    expect(group.filter(longest).length / group.length).toBeLessThan(0.3);
    expect(group.filter(shortest).length / group.length).toBeLessThan(0.3);
  });

  it.each(modules)("gives neither length away in one quiz: %s", (id) => {
    const group = quizzes.filter((q) => q.from === id);
    const most = Math.max(1, Math.floor(group.length * 0.35));
    expect(group.filter(longest).map((q) => q.id).slice(most)).toEqual([]);
    expect(group.filter(shortest).map((q) => q.id).slice(most)).toEqual([]);
  });
});
