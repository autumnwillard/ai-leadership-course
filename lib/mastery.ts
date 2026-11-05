/**
 * Per-objective mastery (SPEC §4.4): Not started → Attempted → Familiar → Proficient → Mastered.
 *
 * Pure and dependency-free so it can be unit-tested and reused by a future review queue.
 *
 * Why compute on read instead of persisting levels: mastery decays with time, so a stored
 * level is stale the moment it's written, and the attempt log is small (hundreds of rows for
 * the whole course). Replaying it per request is cheap and keeps one source of truth. The
 * `mastery` table can later cache the result (e.g. for "level up" notifications) without
 * changing this function.
 *
 * The rule, in plain words:
 * - Every graded answer is a piece of **evidence** with a weight that fades with age
 *   (exponential, half-life = the objective's current stability).
 * - **Score** = weighted credit / weighted attempts. A correct "Guess" earns half credit.
 *   A wrong "Sure" counts 1.5× in the denominator (confident misses hurt more).
 * - **Familiar**: score ≥ 50% with some evidence. **Proficient**: score ≥ 80% (the module
 *   mastery bar) with at least 1.5 units of fresh evidence, so one lucky answer isn't enough.
 * - **Mastered**: Proficient now, plus a correct, non-guess answer given at least one day
 *   after the objective first became Proficient (a spaced retrieval).
 * - **Decay**: as evidence ages its weight shrinks, so levels fall back unless refreshed.
 *   Each spaced correct answer doubles stability (how slowly evidence fades), like a crude
 *   FSRS. A future `review` source plugs straight in: review answers are spaced by design.
 * - Once anything was attempted the level never falls below Attempted.
 */

export const LEVELS = ["Not started", "Attempted", "Familiar", "Proficient", "Mastered"] as const;
export type Level = 0 | 1 | 2 | 3 | 4;
export type LevelName = (typeof LEVELS)[Level];

export type Confidence = "guess" | "unsure" | "sure";
export type EvidenceSource = "check" | "quiz" | "lab" | "review" | "scenario";

export type Evidence = {
  at: Date;
  correct: boolean;
  confidence?: Confidence | null;
  source: EvidenceSource;
};

export type MasteryResult = {
  level: Level;
  label: LevelName;
  /** Recency-weighted accuracy, 0–1 (0 when there's no evidence). */
  score: number;
  /** Recency-weighted amount of evidence, in "quiz answer" units. */
  evidence: number;
  /** Highest level ever reached; `level < peak` means it has decayed. */
  peak: Level;
  /** True when a spaced check would help: decayed, or Proficient and ready for its spaced check. */
  checkDue: boolean;
  firstProficientAt: Date | null;
  lastPracticedAt: Date | null;
  /** Wrong answers given with "Sure". A review queue should schedule these sooner. */
  confidentMisses: number;
};

export const MASTERY_RULES = {
  /** How much each source counts, in quiz-answer units. */
  sourceWeight: { quiz: 1, review: 1, scenario: 1, check: 0.75, lab: 0.5 } satisfies Record<EvidenceSource, number>,
  /** Credit for a correct answer by confidence. */
  correctCredit: { guess: 0.5, unsure: 0.9, sure: 1 } satisfies Record<Confidence, number>,
  /** Denominator multiplier for a wrong answer by confidence. */
  wrongPenalty: { guess: 1, unsure: 1, sure: 1.5 } satisfies Record<Confidence, number>,
  familiarScore: 0.5,
  familiarEvidence: 0.5,
  proficientScore: 0.8,
  proficientEvidence: 1.5,
  /** Minimum gap between first Proficient and the spaced answer that earns Mastered. */
  spacingMs: 24 * 60 * 60 * 1000,
  /** Starting half-life of evidence, in days; doubles per spaced correct answer. */
  baseStabilityDays: 60,
  maxStabilityDays: 730,
};

const DAY = 24 * 60 * 60 * 1000;

type State = { level: Level; score: number; evidence: number };

function evaluate(events: Evidence[], now: number, stabilityDays: number): { score: number; evidence: number } {
  const R = MASTERY_RULES;
  let credit = 0;
  let total = 0;
  let evidence = 0;
  for (const e of events) {
    const age = Math.max(0, now - e.at.getTime()) / DAY;
    const w = R.sourceWeight[e.source] * 0.5 ** (age / stabilityDays);
    const conf = e.confidence ?? "unsure";
    evidence += w;
    if (e.correct) {
      credit += w * R.correctCredit[conf];
      total += w;
    } else {
      total += w * R.wrongPenalty[conf];
    }
  }
  return { score: total ? credit / total : 0, evidence };
}

function levelFor(score: number, evidence: number, spacedProven: boolean): Level {
  const R = MASTERY_RULES;
  if (score >= R.proficientScore && evidence >= R.proficientEvidence) return spacedProven ? 4 : 3;
  if (score >= R.familiarScore && evidence >= R.familiarEvidence) return 2;
  return 1;
}

/** Computes the current level for one objective from all of its evidence. */
export function computeMastery(input: Evidence[], now: Date = new Date()): MasteryResult {
  const events = input.filter((e) => e.at.getTime() <= now.getTime()).sort((a, b) => a.at.getTime() - b.at.getTime());
  const nowMs = now.getTime();
  const R = MASTERY_RULES;

  let stability = R.baseStabilityDays;
  let firstProficientAt: number | null = null;
  let spacedProven = false;
  let lastCorrectAt: number | null = null;
  let peak: Level = 0;
  let state: State = { level: 0, score: 0, evidence: 0 };

  // Replay history so "first became Proficient" and stability are known at each point.
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    const t = e.at.getTime();
    const isSpaced =
      e.correct && e.confidence !== "guess" && lastCorrectAt !== null && t - lastCorrectAt >= R.spacingMs;
    if (isSpaced) stability = Math.min(stability * 2, R.maxStabilityDays);
    if (
      e.correct &&
      e.confidence !== "guess" &&
      firstProficientAt !== null &&
      t - firstProficientAt >= R.spacingMs
    ) {
      spacedProven = true;
    }
    if (e.correct) lastCorrectAt = t;

    const { score, evidence } = evaluate(events.slice(0, i + 1), t, stability);
    const level = levelFor(score, evidence, spacedProven);
    if (level >= 3 && firstProficientAt === null) firstProficientAt = t;
    peak = Math.max(peak, level) as Level;
    state = { level, score, evidence };
  }

  if (events.length) {
    const { score, evidence } = evaluate(events, nowMs, stability);
    state = { level: levelFor(score, evidence, spacedProven), score, evidence };
  }

  const checkDue =
    state.level > 0 &&
    (state.level < peak || (state.level === 3 && firstProficientAt !== null && nowMs - firstProficientAt >= R.spacingMs));

  return {
    level: state.level,
    label: LEVELS[state.level],
    score: state.score,
    evidence: state.evidence,
    peak,
    checkDue,
    firstProficientAt: firstProficientAt === null ? null : new Date(firstProficientAt),
    lastPracticedAt: events.length ? events[events.length - 1].at : null,
    confidentMisses: events.filter((e) => !e.correct && e.confidence === "sure").length,
  };
}

/** Lab check-back outcome → evidence. Only "It worked" counts: a lab that went sideways is
 * usually the lesson landing, not a sign the learner misunderstood. */
export function labEvidence(outcome: string, at: Date): Evidence | null {
  return outcome === "worked" ? { at, correct: true, confidence: "unsure", source: "lab" } : null;
}

/** Count objectives at each level, e.g. for a dashboard summary. */
export function levelCounts(levels: Level[]): Record<Level, number> {
  const counts: Record<Level, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const l of levels) counts[l]++;
  return counts;
}
