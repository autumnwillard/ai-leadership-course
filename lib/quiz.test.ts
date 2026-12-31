import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { ModuleMeta, QuizQuestion } from "./content";
import { gradeQuestion, initialRankOrder, lessonToRevisit, shuffled, summarizeRun } from "./quiz";

const base = { objective: "o1", prompt: "?", explain: "." };
const single: QuizQuestion = {
  ...base,
  id: "s",
  type: "single",
  options: [{ text: "a", correct: false }, { text: "b", correct: true }],
};
const multi: QuizQuestion = {
  ...base,
  id: "m",
  type: "multi",
  options: [{ text: "a", correct: true }, { text: "b", correct: false }, { text: "c", correct: true }],
};
const rank: QuizQuestion = {
  ...base,
  objective: "o2",
  id: "r",
  type: "rank",
  items: [{ text: "best" }, { text: "mid" }, { text: "mid2" }, { text: "worst" }],
};

describe("gradeQuestion", () => {
  it("grades single best answer", () => {
    expect(gradeQuestion(single, 1)).toBe(true);
    expect(gradeQuestion(single, 0)).toBe(false);
    expect(gradeQuestion(single, [1])).toBe(false);
  });

  it("grades select-all-that-apply as an exact set", () => {
    expect(gradeQuestion(multi, [2, 0])).toBe(true);
    expect(gradeQuestion(multi, [0])).toBe(false);
    expect(gradeQuestion(multi, [0, 1, 2])).toBe(false);
  });

  it("grades ranking on best first and worst last", () => {
    expect(gradeQuestion(rank, [0, 2, 1, 3])).toBe(true);
    expect(gradeQuestion(rank, [1, 0, 2, 3])).toBe(false);
    expect(gradeQuestion(rank, [0, 1, 3, 2])).toBe(false);
  });
});

describe("shuffled", () => {
  it("keeps one order for a seed, and gives another attempt another order", () => {
    expect(shuffled("run-1", 6)).toEqual(shuffled("run-1", 6));
    expect(new Set(Array.from({ length: 20 }, (_, i) => shuffled(`run-${i}`, 6).join())).size).toBeGreaterThan(15);
  });

  it("puts each option in each place about equally often", () => {
    const at = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    for (let i = 0; i < 4000; i++) shuffled(`run-${i}-u1.q.no-read`, 4).forEach((option, place) => at[option][place]++);
    for (const n of at.flat()) expect(Math.abs(n - 1000)).toBeLessThan(150);
  });
});

describe("initialRankOrder", () => {
  it("is deterministic, a permutation, and never already correct", () => {
    for (const n of [3, 4, 5, 6]) {
      for (const id of ["a", "b", "u1.q.review-order", "x-y-z", "q7"]) {
        const order = initialRankOrder(id, n);
        expect(order).toEqual(initialRankOrder(id, n));
        expect([...order].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
        expect(gradeQuestion({ ...rank, items: rank.items.slice(0, 1).concat(Array(n - 1).fill({ text: "x" })) }, order)).toBe(false);
      }
    }
  });
});

describe("summarizeRun", () => {
  it("scores the run and breaks it down by objective", () => {
    const s = summarizeRun([single, multi, rank], { s: true, m: false, r: true }, 0.8);
    expect(s).toMatchObject({ correct: 2, total: 3, passed: false });
    expect(s.byObjective).toEqual([
      { objective: "o1", correct: 1, total: 2 },
      { objective: "o2", correct: 1, total: 1 },
    ]);
    expect(summarizeRun([single], { s: true }, 0.8).passed).toBe(true);
  });
});

describe("lessonToRevisit", () => {
  const m = {
    id: "u9-x",
    code: "U9",
    lessons: [
      { slug: "01-a", title: "A", objectives: ["o1"] },
      { slug: "02-b", title: "B", objectives: ["o2"] },
      { slug: "03-c", title: "C", objectives: ["o2"] },
    ],
  } as unknown as ModuleMeta;

  it("finds the only lesson for the objective, or the one the question names", () => {
    expect(lessonToRevisit(single, m)).toEqual({ href: "/m/u9-x/01-a", title: "U9.1 A" });
    expect(lessonToRevisit({ ...rank, lesson: "03-c" }, m).title).toBe("U9.3 C");
  });

  it("makes the author choose when it can't tell", () => {
    expect(() => lessonToRevisit(rank, m)).toThrow(/2 lessons teach/);
    expect(() => lessonToRevisit({ ...rank, lesson: "09-z" }, m)).toThrow(/unknown lesson/);
  });

  it("leads every quiz question to a lesson that's written and teaches its objective", () => {
    const root = join(process.cwd(), "content/modules");
    const read = (...path: string[]) => parse(readFileSync(join(root, ...path), "utf8"));
    for (const id of readdirSync(root).filter((d) => existsSync(join(root, d, "quiz.yaml")))) {
      const mod = read(id, "module.yaml") as ModuleMeta;
      for (const lesson of mod.lessons) lesson.objectives ??= [];
      for (const q of read(id, "quiz.yaml").questions as QuizQuestion[]) {
        const slug = lessonToRevisit(q, mod).href.split("/").pop()!;
        expect(existsSync(join(root, id, `${slug}.mdx`)), q.id).toBe(true);
        expect(mod.lessons.find((l) => l.slug === slug)!.objectives, q.id).toContain(q.objective);
      }
    }
  });
});
