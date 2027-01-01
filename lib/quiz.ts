import type { ModuleMeta, QuizQuestion } from "./content";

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

/**
 * The numbers 0 to n-1 in an order that depends only on `seed`. The runner seeds it with the run's
 * id, so every attempt gets a new order and a re-render within one attempt doesn't.
 */
export function shuffled(seed: string, n: number): number[] {
  let state = 2166136261;
  for (const ch of seed) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  // mulberry32: small, and even enough that each position is equally likely.
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** A starting order for a ranking question that is never already correct. */
export function initialRankOrder(seed: string, n: number): number[] {
  const order = shuffled(seed, n);
  // Reversing a "bad" order always yields one with neither end in place.
  if (order[0] === 0 || order[n - 1] === n - 1) order.reverse();
  return order;
}

/**
 * The lesson to go back to after missing a question: the one the question names, or the only one
 * that teaches its objective. Throws when that's unclear, so the author has to choose.
 */
export function lessonToRevisit(q: QuizQuestion, m: ModuleMeta): { href: string; title: string } {
  const matches = m.lessons.filter((l) => (q.lesson ? l.slug === q.lesson : l.objectives.includes(q.objective ?? "")));
  if (matches.length !== 1) {
    throw new Error(
      q.lesson
        ? `question "${q.id}" names unknown lesson "${q.lesson}"`
        : `question "${q.id}" needs a \`lesson\`: ${matches.length} lessons teach "${q.objective}"`,
    );
  }
  const [lesson] = matches;
  return { href: `/m/${m.id}/${lesson.slug}`, title: `${m.code}.${m.lessons.indexOf(lesson) + 1} ${lesson.title}` };
}

export type QuizScore = { correct: number; total: number };
export type QuizStanding<R extends QuizScore = QuizScore> = { last?: R; best?: R; passed: boolean };

/**
 * Where a learner stands on a quiz, from their finished runs, most recent first. One run at the pass
 * mark is enough: a lower score later doesn't undo it. When two runs tie for best, the later one is it.
 */
export function quizStanding<R extends QuizScore>(finished: R[], pass: number): QuizStanding<R> {
  const share = (r: R) => r.correct / r.total;
  const best = finished.reduce<R | undefined>((a, r) => (a && share(a) >= share(r) ? a : r), undefined);
  return { last: finished[0], best, passed: !!best && share(best) >= pass };
}

/** "best 5/6, last 2/6", or just "5/6" when the last run is the best one. Empty without a finished run. */
export function scoreText({ last, best }: QuizStanding): string {
  if (!last || !best) return "";
  const score = (r: QuizScore) => `${r.correct}/${r.total}`;
  return best === last ? score(last) : `best ${score(best)}, last ${score(last)}`;
}

/** The authored intro names the whole quiz's numbers, so it only fits when every question is asked. */
export function quizIntro(quiz: { intro?: string; pass: number; questions: unknown[] }, asked: number): string | undefined {
  if (asked === quiz.questions.length) return quiz.intro;
  return `These situations are about the core lessons, and any optional lessons you've finished. For each one, pick what you'd do and say how sure you are. You need ${Math.round(quiz.pass * 100)}% to pass, and you can retake it any time.`;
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
