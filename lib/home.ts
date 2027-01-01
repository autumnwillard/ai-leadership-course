import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCourse, getOutline, type LabMeta, type OutlineLesson } from "./content";
import { getGlossary } from "./glossary";
import {
  getAllWrittenAnswers,
  getCompletedLabIds,
  getDiagnosticResult,
  getJob,
  getJobCheckins,
  getJobOffer,
  getLessonProgressMap,
  getMasteryMap,
  getQuizState,
  getRecentActivity,
  getTrack,
} from "./progress";
import { getReviewSummary } from "./review";
import { RHYTHM_GOAL, weekDays, type RhythmDay } from "./rhythm";
import { formatDueIn } from "./srs";
import { helpLesson, isJobDue, JOB_LESSON, showOffer } from "./job";
import type { Level } from "./mastery";
import { suggestionHref } from "./diagnostic";
import {
  coreDone,
  corePath,
  currentLesson,
  forTrack,
  isAway,
  isCore,
  isOptional,
  lastOpened,
  openObjectives,
  trackUnpicked,
  type OffTrack,
  type TrackChoice,
} from "./path";
import { scoreText } from "./quiz";
import { stepTitlesFromSource } from "./step-titles";
import { sumTime, type Time } from "./time";

/**
 * Everything the home screen shows, read once per request from the real progress, mastery,
 * review and diagnostic data (DESIGN.md §5.2). Plain data: the page and its components only
 * render it.
 */

export type HomeLesson = {
  key: string;
  href: string;
  /** "U2.8" */
  code: string;
  title: string;
  summary: string;
  time: Time;
  moduleCode: string;
  moduleTitle: string;
  lab?: Pick<LabMeta, "where" | "agent" | "title" | "chat">;
};

/** One lesson as the brain draws it and its card describes it. `block` is the index into `brain.blockIds`. */
export type BrainLesson = {
  key: string;
  code: string;
  title: string;
  lab: boolean;
  module: string;
  block: number;
  href: string;
  moduleTitle: string;
  time: Time;
  summary: string;
  /** Where its agent lab runs, if it has one. */
  where?: LabMeta["where"];
  state: "done" | "started" | "new";
  /** False while the lesson is only planned: there is nothing to open yet. */
  written: boolean;
  /** Labelled "Optional": marked so in module.yaml, or in the track the learner didn't choose. */
  deeper: boolean;
};

export type HomeModel = {
  /** new: nothing started · active: mid-course · module-done: just finished a module's core lessons · course-done: the core path is done */
  state: "new" | "active" | "module-done" | "course-done";
  /** The role track they chose, if they have. */
  track: TrackChoice | null;
  /** The shared lessons are done, and the next step is choosing a track. `next` is null then. */
  chooseTrack: boolean;
  /** Lessons on the core path (lib/path.ts). Deeper and planned lessons are never counted as something to do. */
  total: number;
  done: number;
  /** Lessons still to be written. */
  planned: number;
  /** The core path's. */
  time: Time;
  deeper: { done: number; total: number };
  /** Back after a week or more: the lesson they had open last. */
  away: { code: string; title: string; href: string; done: boolean; step: number; steps: number; stepTitle?: string } | null;
  /** The lesson Continue opens, whether it was started, and where in it the learner is. */
  next: (HomeLesson & { started: boolean; step: number; steps: number; left: Time }) | null;
  /** Set when the learner just finished a module's last core lesson. */
  finished?: { code: string; title: string; quizHref?: string; quizPassed: boolean };
  /** Deeper lessons still open in the module they just finished a lesson of. */
  optional: { count: number; code: string; href: string } | null;
  /** `off`: a track that isn't on the core path. Its counts are its own lessons, and aren't in `total`. */
  blocks: { id: string; title: string; done: number; total: number; off?: OffTrack }[];
  labs: { done: number; total: number; next: HomeLesson | null };
  review: { due: number; eligible: number; nextDueIn: string | null; upNext: { prompt: string; from: string; missed: boolean }[] };
  /** What they've written in lessons (/answers). */
  answers: { count: number };
  /**
   * The weekly job. `due`: ask about it now. `offer`: offer to pick one. `lastId`: their latest answer.
   * `help`: a lesson that makes it easier, for after "not this week".
   */
  job: { text: string | null; due: boolean; offer: boolean; lastId: number | null; help: { title: string; href: string } };
  codex: { terms: number };
  diagnostic: {
    taken: boolean;
    href: string;
    correct?: number;
    total?: number;
    /** What it suggests, in order: three modules at most. */
    suggestions: { code: string; title: string; href: string; quiz: boolean }[];
  };
  focus: {
    code: string;
    title: string;
    href: string;
    objectives: { id: string; name: string; text: string; level: Level }[];
    /** Null until a run is finished. `score` is from scoreText (lib/quiz.ts). */
    quiz: { score: string; passed: boolean; href: string } | null;
  } | null;
  course: { objectives: number; proficientPlus: number };
  rhythm: { days: RhythmDay[]; active: number; goal: number; items: number };
  /** The holo brain (DESIGN.md §5.3): every lesson in course order, and its progress marks. */
  brain: {
    lessons: BrainLesson[];
    /** Block ids in course order; `BrainLesson.block` indexes this. */
    blockIds: string[];
    done: string[];
    /** Share of the core path done, 0 to 1. */
    progress: number;
    current: string | null;
    currentBlock: string | null;
    /** The block of the focus module (the Progress highlight). */
    focusBlock: string | null;
    due: string[];
    /** Lessons they've written an answer in. */
    answered: string[];
    /** Lessons that use glossary terms (<Term>): the Codex highlight. */
    terms: string[];
  };
};

const NAME_FIXES: Record<string, string> = { sowhat: "So what", mcp: "MCP", roi: "ROI" };
/** "u1.recover" → "Recover": the objective's short name for gauges. */
export const objectiveName = (id: string) => {
  const s = id.split(".").pop() ?? id;
  return NAME_FIXES[s] ?? s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");
};

/** A lesson's step count (its top-level <Step> blocks; lib/split-steps.tsx splits the same way) and their titles. */
async function lessonSteps(moduleId: string, slug: string): Promise<{ steps: number; titles: string[] }> {
  "use cache";
  try {
    const src = await readFile(path.join(process.cwd(), "content", "modules", moduleId, `${slug}.mdx`), "utf8");
    return { steps: Math.max(1, (src.match(/^<Step\b/gm) ?? []).length), titles: stepTitlesFromSource(src) };
  } catch {
    return { steps: 1, titles: [] };
  }
}

export const getHomeModel = cache(async (): Promise<HomeModel> => {
  await connection(); // per-request data; read the clock only after this
  const now = new Date();
  const [course, allLessons, progress, doneLabs, activity, mastery, review, diagnostic, glossary, written, track, job, checkins, jobOffer] = await Promise.all([
    getCourse(),
    getOutline(),
    getLessonProgressMap(),
    getCompletedLabIds(),
    getRecentActivity(7),
    getMasteryMap(),
    getReviewSummary(),
    getDiagnosticResult(),
    getGlossary(),
    getAllWrittenAnswers(),
    getTrack(),
    getJob(),
    getJobCheckins(),
    getJobOffer(),
  ]);

  const outline = forTrack(allLessons, track);
  const lessons = outline.filter((l) => l.written);
  const isDone = (k: string) => progress[k]?.status === "completed";
  const toLesson = (l: OutlineLesson): HomeLesson => ({
    key: l.key,
    href: l.href,
    code: l.code,
    title: l.lesson.title,
    summary: l.lesson.summary,
    time: l.time,
    moduleCode: l.module.code,
    moduleTitle: l.module.title,
    lab: l.lesson.lab && { where: l.lesson.lab.where, agent: l.lesson.lab.agent, chat: l.lesson.lab.chat, title: l.lesson.lab.title },
  });

  const core = corePath(lessons, progress);
  const doneKeys = lessons.filter((l) => isDone(l.key)).map((l) => l.key);
  const last = lastOpened(lessons, progress);
  const lastDone = !!last && isDone(last.key);
  const started = last && !lastDone ? last : undefined;
  const nextLesson = currentLesson(lessons, progress);
  const unpicked = trackUnpicked(lessons);

  // Did the last lesson opened complete its module? A deeper one never does: it goes on to the next core lesson.
  const inModule = (id: string) => lessons.filter((l) => l.module.id === id);
  const lastModuleDone = !!last && lastDone && isCore(last) && coreDone(inModule(last.module.id), progress);

  // Gauges show the objectives of core lessons and of deeper ones the learner has finished or practiced.
  const open = openObjectives(lessons, progress);
  const openOf = (m: OutlineLesson["module"]) => m.objectives.filter((o) => open.has(o.id) || (mastery[o.id]?.level ?? 0) > 0);
  const focusModule = (last ?? nextLesson ?? lessons[0]).module;
  // Gauges need objectives, and U0's core lessons have none: fall back to the next module with some.
  const modules = course.blocks.flatMap((b) => b.modules).map((id) => course.moduleMap[id]);
  const focusMod = openOf(focusModule).length ? focusModule : (modules.find((m) => openOf(m).length) ?? focusModule);
  const quiz = await getQuizState(focusMod.id);
  const quizSummary = quiz?.last ? { score: scoreText(quiz), passed: quiz.passed, href: `/m/${focusMod.id}/quiz` } : null;

  let finished: HomeModel["finished"];
  if (lastModuleDone) {
    const m = last.module;
    const q = await getQuizState(m.id);
    finished = { code: m.code, title: m.title, quizHref: q && `/m/${m.id}/quiz`, quizPassed: !!q?.passed };
  }
  const left = last && lastDone ? inModule(last.module.id).filter((l) => isOptional(l) && !isDone(l.key)).length : 0;

  // Step progress: `step` is the index of the furthest step revealed (0-based).
  const withSteps = async (l: OutlineLesson) => {
    const { steps } = await lessonSteps(l.module.id, l.lesson.slug);
    const isStarted = l === started;
    const step = isStarted ? Math.min(steps, (progress[l.key]?.step ?? 0) + 1) : 0;
    const part = (min: number) => Math.round((min * (steps - step + 1)) / steps);
    const left = isStarted ? { read: Math.max(1, part(l.time.read)), lab: part(l.time.lab), chat: part(l.time.chat) } : l.time;
    return { ...toLesson(l), started: isStarted, step, steps, left };
  };

  const labLessons = lessons.filter((l) => l.lesson.lab);
  const labLeft = (l: OutlineLesson) => !doneLabs.has(l.lesson.lab!.id);
  // A capstone's lab isn't next until a track is chosen.
  const firstTrack = lessons.findIndex((l) => l.track);
  const needsTrackFirst = (l: OutlineLesson) => unpicked && lessons.indexOf(l) > firstTrack;
  // Core labs first, then deeper ones, and those of finished lessons last.
  const nextLab = labLessons.find((l) => isCore(l) && !needsTrackFirst(l) && labLeft(l) && !isDone(l.key)) ?? labLessons.find((l) => labLeft(l) && !isDone(l.key)) ?? labLessons.find(labLeft);

  const objectives = modules.flatMap(openOf);
  const proficientPlus = objectives.filter((o) => (mastery[o.id]?.level ?? 0) >= 3).length;

  const lessonLabel = new Map(lessons.map((l) => [l.key, l.code]));
  const days = weekDays(activity, now);
  const help = lessons.find((l) => l.key === helpLesson(isDone))!;

  const blockOf = (moduleId: string) => course.blocks.findIndex((b) => b.modules.includes(moduleId));
  const blockId = (moduleId: string) => course.blocks[blockOf(moduleId)]?.id ?? null;

  const state: HomeModel["state"] =
    coreDone(core, progress) && !started && !unpicked ? "course-done" : !last ? "new" : finished ? "module-done" : "active";

  // The last thing they did: opening or finishing a lesson, or a day with any activity.
  const seen = [
    ...Object.values(progress).flatMap((p) => [p.startedAt, p.completedAt ?? p.startedAt]),
    ...activity.slice(0, 1).map((a) => new Date(`${a.date}T00:00`)),
  ];
  let away: HomeModel["away"] = null;
  if (last && isAway(seen, now)) {
    const { steps, titles } = await lessonSteps(last.module.id, last.lesson.slug);
    const at = Math.min(progress[last.key].step, steps - 1);
    away = { code: last.code, title: last.lesson.title, href: last.href, done: lastDone, step: at + 1, steps, stepTitle: titles[at] };
  }

  return {
    state,
    track,
    chooseTrack: unpicked && !nextLesson,
    total: core.length,
    done: core.filter((l) => isDone(l.key)).length,
    planned: outline.length - lessons.length,
    time: sumTime(core.map((l) => l.time)),
    deeper: { done: lessons.filter((l) => isOptional(l) && isDone(l.key)).length, total: lessons.filter(isOptional).length },
    away,
    next: nextLesson ? await withSteps(nextLesson) : null,
    finished,
    optional: left && last ? { count: left, code: last.module.code, href: `/m/${last.module.id}` } : null,
    blocks: course.blocks.map((b) => {
      const inBlock = (l: OutlineLesson) => b.modules.includes(l.module.id);
      const off = lessons.find(inBlock)?.off;
      const keys = (off ? lessons.filter((l) => !l.deeper) : core).filter(inBlock).map((l) => l.key);
      return { id: b.id, title: b.title.replace(/ track$/i, ""), done: keys.filter(isDone).length, total: keys.length, off };
    }),
    labs: { done: labLessons.filter((l) => doneLabs.has(l.lesson.lab!.id)).length, total: labLessons.length, next: nextLab ? toLesson(nextLab) : null },
    review: {
      due: review.due,
      eligible: review.eligible,
      nextDueIn: review.nextDue ? formatDueIn(review.nextDue) : null,
      upNext: review.upNext.map((c) => ({ prompt: c.prompt, from: lessonLabel.get(c.lessonKey) ?? "", missed: c.missed })),
    },
    answers: { count: written.rows.length },
    job: {
      text: job?.text ?? null,
      due: isJobDue(job, checkins[0]?.at, now),
      offer: !job && showOffer(jobOffer, progress[JOB_LESSON]?.status),
      lastId: checkins[0]?.id ?? null,
      help: { title: `${help.code} ${help.lesson.title}`, href: help.href },
    },
    codex: { terms: glossary.entries.length },
    diagnostic: {
      taken: !!diagnostic,
      href: "/m/u0-start-here/02-diagnostic",
      correct: diagnostic?.correct,
      total: diagnostic?.total,
      suggestions: (diagnostic?.suggestions ?? []).map((s) => {
        const m = course.moduleMap[s.moduleId];
        return { code: m.code, title: m.title, href: suggestionHref(s), quiz: s.action === "quiz" };
      }),
    },
    focus: openOf(focusMod).length
      ? {
          code: focusMod.code,
          title: focusMod.title,
          href: `/m/${focusMod.id}`,
          objectives: openOf(focusMod).map((o) => ({ id: o.id, name: objectiveName(o.id), text: o.text, level: mastery[o.id]?.level ?? 0 })),
          quiz: quizSummary,
        }
      : null,
    course: { objectives: objectives.length, proficientPlus },
    rhythm: {
      days,
      active: days.filter((d) => d.items > 0).length,
      goal: RHYTHM_GOAL,
      items: days.reduce((n, d) => n + d.items, 0),
    },
    brain: {
      progress: core.filter((l) => isDone(l.key)).length / core.length,
      lessons: outline.map((l) => ({
        key: l.key,
        code: l.code,
        title: l.lesson.title,
        lab: !!l.lesson.lab,
        module: l.module.id,
        block: blockOf(l.module.id),
        href: l.href,
        moduleTitle: l.module.title,
        time: l.time,
        summary: l.lesson.summary,
        where: l.lesson.lab?.where,
        state: isDone(l.key) ? "done" : progress[l.key]?.status === "started" ? "started" : "new",
        written: l.written,
        deeper: isOptional(l),
      })),
      blockIds: course.blocks.map((b) => b.id),
      done: doneKeys,
      current: nextLesson?.key ?? null,
      currentBlock: nextLesson ? blockId(nextLesson.module.id) : null,
      focusBlock: blockId(focusMod.id),
      due: review.dueLessons,
      answered: written.rows.map((r) => r.lessonKey),
      terms: [...new Set(glossary.entries.flatMap((e) => e.lessons))],
    },
  };
});
