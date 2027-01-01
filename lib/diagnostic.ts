/**
 * Turns diagnostic answers into a short list of suggestions. Pure and client-safe: the results
 * screen and the stored result (home, course map, module page) use the same rules. Both pass only
 * the modules on the learner's path: `inTrack` in lib/path.ts leaves out the track they didn't choose.
 */
import type { Track } from "./path";

export type DiagnosticAnswer = { correct: boolean; confidence: "guess" | "unsure" | "sure" | null };

/** What the rules need to know about a module. */
export type DiagnosticModule = {
  id: string;
  /** Has at least one written lesson. A module without one is never suggested. */
  written: boolean;
  /** Has a quiz, so a learner who did well can check whether they already know it. */
  quiz: boolean;
  /** Its role track, if it's in one. */
  track?: Track;
};

/** start: do the module · quiz: you may know it, so take its quiz first. */
export type Suggestion = {
  moduleId: string;
  action: "start" | "quiz";
  correct: number;
  total: number;
  /** Missed at least one question while "Sure": a blind spot, not a gap you already know about. */
  confidentMiss: boolean;
};

export const MAX_SUGGESTIONS = 3;
/** Fewest answered questions before the quiz can be suggested first. */
export const MIN_FOR_QUIZ = 2;

/**
 * At most MAX_SUGGESTIONS modules, in course order. Per module, over the questions that inform it:
 * - start, if any answer was wrong while "Sure", or half or more were wrong;
 * - quiz, if there are at least MIN_FOR_QUIZ, all right and none guessed, and the module has a quiz.
 *   Two answers are too few to skip a module on, and the quiz is a better test;
 * - otherwise nothing: take it in the normal order.
 * When there are more than fit, confident misses are kept first, then other gaps, then quizzes.
 */
export function suggestModules(
  questions: { id: string; informs: string[] }[],
  answers: Record<string, DiagnosticAnswer>,
  modules: DiagnosticModule[],
): Suggestion[] {
  const found = modules.flatMap((m): Suggestion[] => {
    const list = questions.flatMap((q) => (q.informs.includes(m.id) && answers[q.id] ? [answers[q.id]] : []));
    if (!m.written || !list.length) return [];
    const total = list.length;
    const correct = list.filter((a) => a.correct).length;
    const confidentMiss = list.some((a) => !a.correct && a.confidence === "sure");
    const base = { moduleId: m.id, correct, total, confidentMiss };
    if (confidentMiss || (total - correct) * 2 >= total) return [{ ...base, action: "start" }];
    const known = total >= MIN_FOR_QUIZ && correct === total && !list.some((a) => a.confidence === "guess");
    return known && m.quiz ? [{ ...base, action: "quiz" }] : [];
  });
  const rank = (s: Suggestion) => (s.confidentMiss ? 0 : s.action === "start" ? 1 : 2);
  const kept = new Set([...found].sort((a, b) => rank(a) - rank(b)).slice(0, MAX_SUGGESTIONS)); // sort is stable
  return found.filter((s) => kept.has(s));
}

/** Why a module is suggested, in one sentence. */
export function suggestionReason(s: Suggestion): string {
  if (s.action === "quiz")
    return `You got ${s.total === 2 ? "both" : `all ${s.total}`} questions about this right. If you pass its quiz too, you can move on.`;
  if (s.confidentMiss) return "You were sure about an answer here, and it turned out to be wrong.";
  const missed = s.total - s.correct;
  if (s.total === 1) return "You missed the question about this.";
  return missed === s.total
    ? `You missed ${s.total === 2 ? "both" : `all ${s.total}`} questions about this.`
    : `You missed ${missed} of the ${s.total} questions about this.`;
}

export const suggestionHref = (s: Suggestion) => `/m/${s.moduleId}${s.action === "quiz" ? "/quiz" : ""}`;
