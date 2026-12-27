import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

// If the right answer is usually the longest, you can pass without reading the question.
type Question = { id: string; right: number; wrong: number };
const root = join(process.cwd(), "content/modules");
const files = readdirSync(root, { recursive: true, encoding: "utf8" }).map((f) => join(root, f));

function fromLesson(src: string): Question[] {
  return [...src.matchAll(/<Check\n([\s\S]*?)\n\s*\/>/g)].flatMap(([, block]) => {
    const answer = block.match(/answer=\{(\d)\}/);
    const lengths = [...block.matchAll(/^ {4}["'](.*)["'],?$/gm)].map((m) => m[1].length);
    if (!answer || lengths.length < 3) return [];
    const right = Number(answer[1]);
    return [{ id: block.match(/id="(.*?)"/)![1], right: lengths[right], wrong: Math.max(...lengths.filter((_, i) => i !== right)) }];
  });
}

function fromQuiz(src: string): Question[] {
  const questions = (parse(src)?.questions ?? []) as { id: string; type: string; options: { text: string; correct?: boolean }[] }[];
  return questions
    .filter((q) => q.type === "single")
    .map((q) => ({
      id: q.id,
      right: q.options.find((o) => o.correct)!.text.length,
      wrong: Math.max(...q.options.filter((o) => !o.correct).map((o) => o.text.length)),
    }));
}

const questions = files.flatMap((f) => {
  if (f.endsWith(".mdx")) return fromLesson(readFileSync(f, "utf8"));
  if (f.endsWith(".yaml")) return fromQuiz(readFileSync(f, "utf8"));
  return [];
});

describe("answer lengths", () => {
  it("finds the questions", () => expect(questions.length).toBeGreaterThan(100));
  it("never has a right answer that stands out as the longest", () =>
    expect(questions.filter((q) => q.right > q.wrong * 1.25).map((q) => q.id)).toEqual([]));
  it("has the right answer longest no more often than chance would", () =>
    expect(questions.filter((q) => q.right > q.wrong).length / questions.length).toBeLessThan(0.35));
});
