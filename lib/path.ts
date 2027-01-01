/**
 * The core path: which lessons it holds, what comes next on it, and which quiz questions belong to
 * it. Lessons marked `deeper` in module.yaml are extra, and planned ones aren't on it until they're
 * written. Of the two role tracks, only the one the learner chose counts. Nothing is locked: this only
 * decides what the app suggests and counts. Pure and client-safe.
 */

/** The role tracks, by their block id in course.yaml. */
export const TRACKS = ["engineering", "product"] as const;
export type Track = (typeof TRACKS)[number];
export type TrackChoice = Track | "both";

export const isTrack = (id: unknown): id is Track => TRACKS.some((t) => t === id);
export const isTrackChoice = (v: unknown): v is TrackChoice => v === "both" || isTrack(v);

/** Why a track isn't on the core path: the learner chose the other one, or hasn't chosen yet. */
export type OffTrack = "other" | "unpicked";

export function offTrack(track: Track | undefined, choice: TrackChoice | null): OffTrack | undefined {
  if (!track || choice === "both" || choice === track) return undefined;
  return choice ? "other" : "unpicked";
}

export type PathLesson = {
  /** "<module>/<slug>" */
  key: string;
  /** `pick`: finishing this many of the module's lessons is enough, and the learner chooses which. */
  module: { id: string; pick?: number };
  lesson: { slug: string; objectives: string[] };
  written: boolean;
  deeper: boolean;
  /** The role track it belongs to. The shared lessons and capstones have none. */
  track?: Track;
  /** Set by `forTrack` when that track isn't on this learner's path. */
  off?: OffTrack;
};
export type PathProgress = Record<string, { status: "started" | "completed"; startedAt?: Date | null } | undefined>;

/** The lessons with this learner's track choice applied. Everything below reads it from `off`. */
export const forTrack = <T extends PathLesson>(lessons: T[], choice: TrackChoice | null): T[] =>
  lessons.map((l) => ({ ...l, off: offTrack(l.track, choice) }));

/** Without the modules of a track the learner didn't choose. Before they choose, that's all of them. */
export const inTrack = <M extends { id: string; track?: Track }>(modules: M[], choice: TrackChoice | null): M[] =>
  modules.filter((m) => offTrack(m.track, choice) !== "other");

export const isCore = (l: Pick<PathLesson, "written" | "deeper" | "off">) => l.written && !l.deeper && !l.off;

/** What the app labels "Optional". A track isn't, until the learner has chosen the other one. */
export const isOptional = (l: Pick<PathLesson, "deeper" | "off">) => l.deeper || l.off === "other";

/** True until the learner chooses a track. */
export const trackUnpicked = (lessons: PathLesson[]) => lessons.some((l) => l.off === "unpicked");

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
 * next unfinished core lesson after it, or the first unfinished one. Undefined once the core is done,
 * and when the shared lessons are done but no track is chosen: choosing one comes before the capstones.
 */
export function currentLesson<T extends PathLesson>(lessons: T[], progress: PathProgress): T | undefined {
  const last = lastOpened(lessons, progress);
  if (last && !isDone(progress, last)) return last;
  const path = new Set(corePath(lessons, progress));
  const open = (l: T) => path.has(l) && !isDone(progress, l);
  const upTo = trackUnpicked(lessons) ? lessons.slice(0, lessons.findIndex((l) => l.off)) : lessons;
  // A lesson from a track that isn't on the path was a detour, so look from the start again.
  return upTo.slice(last && !last.off ? lessons.indexOf(last) + 1 : 0).find(open) ?? upTo.find(open);
}

/** True when every core lesson that counts is done. A list without any is never done. */
export function coreDone(lessons: PathLesson[], progress: PathProgress): boolean {
  const core = corePath(lessons, progress);
  return core.length > 0 && core.every((l) => isDone(progress, l));
}

/**
 * Around one lesson, and its module's other deeper ones. From a core lesson, previous and next are
 * core. From a deeper one they're the neighbors in its module, then the next module's first core lesson.
 * A track that isn't on the path is followed to its end, then on to the next core lesson. `chooseTrack`
 * replaces `next` where it would go past both tracks before the learner has chosen one.
 */
export function neighbors<T extends PathLesson>(lessons: T[], key: string): { prev?: T; next?: T; chooseTrack: boolean; deeper: T[] } {
  const at = lessons.findIndex((l) => l.key === key);
  const here = lessons[at];
  const beside = (l: T) =>
    isCore(l) ||
    (here.deeper && l.written && l.module.id === here.module.id) ||
    (!!here.off && l.track === here.track && l.written && !l.deeper);
  const next = lessons.slice(at + 1).find(beside);
  const tracksEnd = lessons.findLastIndex((l) => l.off === "unpicked");
  const chooseTrack = at <= tracksEnd && (!next || lessons.indexOf(next) > tracksEnd);
  return {
    prev: lessons.slice(0, at).findLast(beside),
    next: chooseTrack ? undefined : next,
    chooseTrack,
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
    return !from.length || from.some((l) => !l.deeper) || from.every((l) => isDone(progress, l));
  });
}

const AWAY_DAYS = 7;
const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;

/** Calendar days from one date to another, in local time: last night to this morning is 1. */
export const daysBetween = (from: Date, to: Date) => day(to) - day(from);

/** True when the learner has been here before, and the last time was a week or more ago. */
export function isAway(seen: Date[], now: Date): boolean {
  return seen.length > 0 && day(now) - Math.max(...seen.map(day)) >= AWAY_DAYS;
}
