import type { QuizQuestion } from "./content";

/**
 * Quiz grading, shared by the quiz UI and tests. Pure and client-safe.
 *
 * Answer shapes by question type (also what's stored in `attempts.answer.value`):
 * - single: the chosen option index
 * - multi:  the chosen option indexes
 * - rank:   item indexes (as authored, best first) in the order the learner put them
 */
export type QuizAnswer = number | number[];

export function gradeQuestion(q: QuizQuestion, answer: QuizAnswer): boolean {
  switch (q.type) {
    case "single":
      return typeof answer === "number" && q.options[answer]?.correct === true;
    case "multi": {
      if (!Array.isArray(answer)) return false;
      const picked = new Set(answer);
      return q.options.every((o, i) => o.correct === picked.has(i));
    }
    case "rank":
      // Scored on the calls that matter: the best option first and the worst last.
      return Array.isArray(answer) && answer[0] === 0 && answer[answer.length - 1] === q.items.length - 1;
  }
}

/** A deterministic starting order for a ranking question that is never already correct. */
export function initialRankOrder(id: string, n: number): number[] {
  let seed = 0;
  for (const ch of id) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  // Reversing a "bad" order always yields one with neither end in place.
  if (order[0] === 0 || order[n - 1] === n - 1) order.reverse();
  return order;
}

export type ObjectiveScore = { objective: string; correct: number; total: number };

/** Score and per-objective breakdown for one run through a quiz. */
export function summarizeRun(
  questions: QuizQuestion[],
  results: Record<string, boolean>,
  pass: number,
): { correct: number; total: number; passed: boolean; byObjective: ObjectiveScore[] } {
  const byObjective = new Map<string, ObjectiveScore>();
  let correct = 0;
  for (const q of questions) {
    if (results[q.id]) correct++;
    if (!q.objective) continue;
    const row = byObjective.get(q.objective) ?? { objective: q.objective, correct: 0, total: 0 };
    row.total++;
    if (results[q.id]) row.correct++;
    byObjective.set(q.objective, row);
  }
  const total = questions.length;
  return { correct, total, passed: total > 0 && correct / total >= pass, byObjective: [...byObjective.values()] };
}
