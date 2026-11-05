/**
 * Turns diagnostic answers into module recommendations. Pure and client-safe: the results
 * screen and the stored recommendation (dashboard, course map) use the same rules.
 */

export type DiagnosticAnswer = { correct: boolean; confidence: "guess" | "unsure" | "sure" | null };

/** prioritize: start with it · skip: likely known · planned: take it in course order. */
export type Recommendation = "prioritize" | "skip" | "planned";

export type ModuleReading = {
  moduleId: string;
  recommendation: Recommendation;
  correct: number;
  total: number;
  /** Missed at least one question while "Sure": a blind spot, not a gap you already know about. */
  confidentMiss: boolean;
  /** Right answers given as a guess. They don't count toward a skip. */
  guessed: number;
};

/** Fewest answered questions before a module can be suggested as a skip. */
export const MIN_FOR_SKIP = 2;

/**
 * Rules, per module, over the answered questions that inform it:
 * - prioritize if any answer was wrong while "Sure", or half or more were wrong;
 * - skip if there are at least MIN_FOR_SKIP, all right, and none of them guessed;
 * - otherwise take it as planned.
 * Returns readings in `moduleOrder`, for modules at least one answered question informs.
 */
export function recommendModules(
  questions: { id: string; informs: string[] }[],
  answers: Record<string, DiagnosticAnswer>,
  moduleOrder: string[],
): ModuleReading[] {
  const by = new Map<string, DiagnosticAnswer[]>();
  for (const q of questions) {
    const a = answers[q.id];
    if (!a) continue;
    for (const m of q.informs) by.set(m, [...(by.get(m) ?? []), a]);
  }
  return moduleOrder.flatMap((moduleId) => {
    const list = by.get(moduleId);
    if (!list?.length) return [];
    const total = list.length;
    const correct = list.filter((a) => a.correct).length;
    const confidentMiss = list.some((a) => !a.correct && a.confidence === "sure");
    const guessed = list.filter((a) => a.correct && a.confidence === "guess").length;
    const recommendation: Recommendation =
      confidentMiss || (total - correct) * 2 >= total
        ? "prioritize"
        : total >= MIN_FOR_SKIP && correct === total && guessed === 0
          ? "skip"
          : "planned";
    return [{ moduleId, recommendation, correct, total, confidentMiss, guessed }];
  });
}

/** The one module to begin with: the first to prioritize, else the first to take as planned. */
export function startHere(readings: ModuleReading[]): string | undefined {
  return (
    readings.find((r) => r.recommendation === "prioritize") ?? readings.find((r) => r.recommendation === "planned")
  )?.moduleId;
}
