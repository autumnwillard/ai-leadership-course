/**
 * The core path: which lessons it holds, what comes next on it, and which quiz questions belong to
 * it. Lessons marked `deeper` in module.yaml are extra, and planned ones aren't on it until they're
 * written. Nothing is locked: this only decides what the app suggests and counts. Pure and client-safe.
 */
export type PathLesson = {
  /** "<module>/<slug>" */
  key: string;
  /** `pick`: finishing this many of the module's lessons is enough, and the learner chooses which. */
  module: { id: string; pick?: number };
  lesson: { slug: string; objectives: string[] };
  written: boolean;
  deeper: boolean;
};
export type PathProgress = Record<string, { status: "started" | "completed"; startedAt?: Date | null } | undefined>;

export const isCore = (l: { written: boolean; deeper: boolean }) => l.written && !l.deeper;

/**
 * The core lessons that count. In a module where the learner picks some, that's the ones they've
 * finished, then those they've started, then the first of the rest, up to the number to pick.
 */
export function corePath<T extends PathLesson>(lessons: T[], progress: PathProgress = {}): T[] {
  const core = lessons.filter(isCore);
  const rank = (l: T) => ({ completed: 0, started: 1, new: 2 })[progress[l.key]?.status ?? "new"];
  return core.filter(({ key, module: { id, pick } }) => {
    if (!pick) return true;
    const picked = core.filter((l) => l.module.id === id).sort((a, b) => rank(a) - rank(b)).slice(0, pick);
    return picked.some((l) => l.key === key);
  });
}

const isDone = (p: PathProgress, l: PathLesson) => p[l.key]?.status === "completed";
const openedAt = (p: PathProgress, l: PathLesson) => +(p[l.key]?.startedAt ?? 0);

/** The written lesson the learner opened most recently. */
export function lastOpened<T extends PathLesson>(lessons: T[], progress: PathProgress): T | undefined {
  return lessons
    .filter((l) => l.written && progress[l.key])
    .reduce<T | undefined>((a, l) => (a && openedAt(progress, a) >= openedAt(progress, l) ? a : l), undefined);
}

/**
 * The lesson to continue with, core or deeper, if the last one opened isn't finished. Otherwise the
 * next unfinished core lesson after it, or the first unfinished one. Undefined once the core is done.
 */
export function currentLesson<T extends PathLesson>(lessons: T[], progress: PathProgress): T | undefined {
  const last = lastOpened(lessons, progress);
  if (last && !isDone(progress, last)) return last;
  const path = new Set(corePath(lessons, progress));
  const open = (l: T) => path.has(l) && !isDone(progress, l);
  return lessons.slice(last ? lessons.indexOf(last) + 1 : 0).find(open) ?? lessons.find(open);
}

/** True when every core lesson that counts is done. A list without any is never done. */
export function coreDone(lessons: PathLesson[], progress: PathProgress): boolean {
  const core = corePath(lessons, progress);
  return core.length > 0 && core.every((l) => isDone(progress, l));
}

/**
 * Around one lesson, and its module's other deeper ones. From a core lesson, previous and next are
 * core. From a deeper one they're the neighbors in its module, then the next module's first core lesson.
 */
export function neighbors<T extends PathLesson>(lessons: T[], key: string): { prev?: T; next?: T; deeper: T[] } {
  const at = lessons.findIndex((l) => l.key === key);
  const here = lessons[at];
  const beside = (l: T) => isCore(l) || (here.deeper && l.written && l.module.id === here.module.id);
  return {
    prev: lessons.slice(0, at).findLast(beside),
    next: lessons.slice(at + 1).find(beside),
    deeper: lessons.filter((l) => l !== here && l.module.id === here.module.id && l.written && l.deeper),
  };
}

/** Objectives taught by the core lessons that count and by the deeper ones the learner has finished. */
export function openObjectives(lessons: PathLesson[], progress: PathProgress): Set<string> {
  const path = new Set(corePath(lessons, progress));
  return new Set(lessons.filter((l) => path.has(l) || (l.written && isDone(progress, l))).flatMap((l) => l.lesson.objectives));
}

/**
 * The questions a module's quiz asks: those about its core lessons, plus those about deeper lessons
 * the learner has finished. A question's lesson is its `lesson`, else whichever teach its objective;
 * when only deeper ones do, all of them have to be finished.
 */
export function quizQuestions<Q extends { objective?: string; lesson?: string }>(questions: Q[], module: PathLesson[], progress: PathProgress): Q[] {
  return questions.filter((q) => {
    const from = module.filter((l) => l.written && (q.lesson ? l.lesson.slug === q.lesson : l.lesson.objectives.includes(q.objective ?? "")));
    return !from.length || from.some(isCore) || from.every((l) => isDone(progress, l));
  });
}

const AWAY_DAYS = 7;
const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;

/** True when the learner has been here before, and the last time was a week or more ago. */
export function isAway(seen: Date[], now: Date): boolean {
  return seen.length > 0 && day(now) - Math.max(...seen.map(day)) >= AWAY_DAYS;
}
