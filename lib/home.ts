import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getAllLessons, getCourse, getQuiz, isLessonWritten, lessonKey, type LabMeta } from "./content";
import { getGlossary } from "./glossary";
import {
  getCompletedLabIds,
  getDiagnosticResult,
  getLastOpenedLesson,
  getLessonProgressMap,
  getMasteryMap,
  getQuizRuns,
  getRecentActivity,
} from "./progress";
import { getReviewSummary } from "./review";
import { RHYTHM_GOAL, weekDays, type RhythmDay } from "./rhythm";
import { formatDueIn } from "./srs";
import type { Level } from "./mastery";

/**
 * Everything the home screen shows, read once per request from the real progress, mastery,
 * review and diagnostic data (DESIGN.md §5.2). Plain data: the page and its components only
 * render it.
 */

export type HomeLesson = {
  key: string;
  href: string;
  /** "U2.3" */
  code: string;
  title: string;
  summary: string;
  minutes: number;
  moduleCode: string;
  moduleTitle: string;
  lab?: Pick<LabMeta, "where" | "minutes" | "title">;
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
  minutes: number;
  summary: string;
  /** Where its agent lab runs, if it has one. */
  where?: LabMeta["where"];
  state: "done" | "started" | "new";
  /** False while the lesson is only planned: there is nothing to open yet. */
  written: boolean;
};

export type HomeModel = {
  /** new: nothing started · active: mid-course · module-done: just finished a module · course-done */
  state: "new" | "active" | "module-done" | "course-done";
  total: number;
  done: number;
  /** The lesson Continue opens, whether it was started, and where in it the learner is. */
  next: (HomeLesson & { started: boolean; step: number; steps: number; minutesLeft: number }) | null;
  /** Set when the learner just finished every lesson of a module. */
  finished?: { code: string; title: string; href: string; quizHref?: string; quizPassed: boolean };
  blocks: { id: string; title: string; done: number; total: number }[];
  labs: { done: number; total: number; next: HomeLesson | null };
  review: { due: number; eligible: number; nextDueIn: string | null; upNext: { prompt: string; from: string; missed: boolean }[] };
  codex: { terms: number };
  diagnostic: {
    taken: boolean;
    href: string;
    correct?: number;
    total?: number;
    startHere?: { code: string; title: string; href: string };
    skips: string[];
  };
  focus: {
    code: string;
    title: string;
    href: string;
    objectives: { id: string; name: string; text: string; level: Level }[];
    quiz: { correct: number; answered: number; passed: boolean; href: string } | null;
  } | null;
  course: { objectives: number; proficientPlus: number };
  rhythm: { days: RhythmDay[]; active: number; goal: number; items: number };
  /** The holo brain (DESIGN.md §5.3): every lesson in course order, and its progress marks. */
  brain: {
    lessons: BrainLesson[];
    /** Block ids in course order; `BrainLesson.block` indexes this. */
    blockIds: string[];
    done: string[];
    current: string | null;
    currentBlock: string | null;
    /** The block of the focus module (the Progress highlight). */
    focusBlock: string | null;
    due: string[];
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

/** How many steps a lesson has: its top-level <Step> blocks (lib/split-steps.tsx splits the same way). */
async function stepCount(moduleId: string, slug: string): Promise<number> {
  "use cache";
  try {
    const src = await readFile(path.join(process.cwd(), "content", "modules", moduleId, `${slug}.mdx`), "utf8");
    return Math.max(1, (src.match(/^<Step\b/gm) ?? []).length);
  } catch {
    return 1;
  }
}

export const getHomeModel = cache(async (): Promise<HomeModel> => {
  await connection(); // per-request data; read the clock only after this
  const now = new Date();
  const [course, lessons, progress, last, doneLabs, activity, mastery, review, diagnostic, glossary] = await Promise.all([
    getCourse(),
    getAllLessons(),
    getLessonProgressMap(),
    getLastOpenedLesson(),
    getCompletedLabIds(),
    getRecentActivity(7),
    getMasteryMap(),
    getReviewSummary(),
    getDiagnosticResult(),
    getGlossary(),
  ]);

  const key = (l: (typeof lessons)[number]) => lessonKey(l.module.id, l.lesson.slug);
  const isDone = (k: string) => progress[k]?.status === "completed";
  const toLesson = (l: (typeof lessons)[number]): HomeLesson => {
    const i = l.module.lessons.indexOf(l.lesson);
    return {
      key: key(l),
      href: `/m/${l.module.id}/${l.lesson.slug}`,
      code: `${l.module.code}.${i + 1}`,
      title: l.lesson.title,
      summary: l.lesson.summary,
      minutes: l.lesson.minutes,
      moduleCode: l.module.code,
      moduleTitle: l.module.title,
      lab: l.lesson.lab && { where: l.lesson.lab.where, minutes: l.lesson.lab.minutes, title: l.lesson.lab.title },
    };
  };

  const doneKeys = lessons.filter((l) => isDone(key(l))).map(key);
  const started = last?.status === "started" ? lessons.find((l) => key(l) === last.lessonKey) : undefined;
  // Continue: the lesson in progress, else the next unfinished lesson after the last one opened, else the first unfinished.
  const lastIdx = last ? lessons.findIndex((l) => key(l) === last.lessonKey) : -1;
  // Lessons that aren't written yet come last, once every written one is done.
  const isOpen = (l: (typeof lessons)[number]) => !isDone(key(l)) && isLessonWritten(l.module.id, l.lesson.slug);
  const nextLesson =
    started ??
    lessons.slice(lastIdx + 1).find(isOpen) ??
    lessons.find(isOpen) ??
    lessons.find((l) => !isDone(key(l)));

  // Did the last lesson opened complete its module?
  const lastLesson = lastIdx >= 0 ? lessons[lastIdx] : undefined;
  const lastModuleDone =
    !!lastLesson && last?.status === "completed" && lastLesson.module.lessons.every((l) => isDone(lessonKey(lastLesson.module.id, l.slug)));

  const focusModule = (lastLesson ?? nextLesson ?? lessons[0]).module;
  // Gauges need objectives; U0 has two, so it works too. Fall back to the next module with some.
  const focusMod = focusModule.objectives.length
    ? focusModule
    : (course.blocks.flatMap((b) => b.modules).map((id) => course.moduleMap[id]).find((m) => m.objectives.length) ?? focusModule);
  const quiz = await getQuiz(focusMod.id);
  const runs = quiz ? await getQuizRuns(quiz.questions.map((q) => q.id)) : [];
  const run = runs.find((r) => r.answered === quiz?.questions.length) ?? runs[0];
  const quizSummary =
    quiz && run
      ? { correct: run.correct, answered: run.answered, passed: run.correct / quiz.questions.length >= quiz.pass, href: `/m/${focusMod.id}/quiz` }
      : null;

  let finished: HomeModel["finished"];
  if (lastModuleDone && lastLesson) {
    const m = lastLesson.module;
    const mq = m.id === focusMod.id ? quiz : await getQuiz(m.id);
    finished = {
      code: m.code,
      title: m.title,
      href: `/m/${m.id}`,
      quizHref: mq ? `/m/${m.id}/quiz` : undefined,
      quizPassed: m.id === focusMod.id ? !!quizSummary?.passed : false,
    };
  }

  // Step progress: `step` is the index of the furthest step revealed (0-based).
  const withSteps = async (l: (typeof lessons)[number]) => {
    const steps = await stepCount(l.module.id, l.lesson.slug);
    const isStarted = !!started && l === started;
    const step = isStarted ? Math.min(steps, (progress[key(l)]?.step ?? 0) + 1) : 0;
    const left = isStarted ? Math.max(1, Math.round((l.lesson.minutes * (steps - step + 1)) / steps)) : l.lesson.minutes;
    return { ...toLesson(l), started: isStarted, step, steps, minutesLeft: left };
  };

  const labLessons = lessons.filter((l) => l.lesson.lab);
  const nextLab = labLessons.find((l) => !doneLabs.has(l.lesson.lab!.id) && !isDone(key(l))) ?? labLessons.find((l) => !doneLabs.has(l.lesson.lab!.id));

  const objectives = Object.values(course.moduleMap).flatMap((m) => m.objectives);
  const proficientPlus = objectives.filter((o) => (mastery[o.id]?.level ?? 0) >= 3).length;

  const lessonLabel = new Map(lessons.map((l) => [key(l), toLesson(l).code]));
  const days = weekDays(activity, now);

  const blockOf = (moduleId: string) => course.blocks.findIndex((b) => b.modules.includes(moduleId));
  const blockId = (moduleId: string) => course.blocks[blockOf(moduleId)]?.id ?? null;

  const startMod = diagnostic?.startHere ? course.moduleMap[diagnostic.startHere] : undefined;
  const state: HomeModel["state"] =
    doneKeys.length === lessons.length ? "course-done" : !last && !doneKeys.length ? "new" : finished ? "module-done" : "active";

  return {
    state,
    total: lessons.length,
    done: doneKeys.length,
    next: nextLesson ? await withSteps(nextLesson) : null,
    finished,
    blocks: course.blocks.map((b) => {
      const keys = b.modules.flatMap((id) => course.moduleMap[id].lessons.map((l) => lessonKey(id, l.slug)));
      return { id: b.id, title: b.title.replace(/ track$/i, ""), done: keys.filter(isDone).length, total: keys.length };
    }),
    labs: { done: labLessons.filter((l) => doneLabs.has(l.lesson.lab!.id)).length, total: labLessons.length, next: nextLab ? toLesson(nextLab) : null },
    review: {
      due: review.due,
      eligible: review.eligible,
      nextDueIn: review.nextDue ? formatDueIn(review.nextDue) : null,
      upNext: review.upNext.map((c) => ({ prompt: c.prompt, from: lessonLabel.get(c.lessonKey) ?? "", missed: c.missed })),
    },
    codex: { terms: glossary.entries.length },
    diagnostic: {
      taken: !!diagnostic,
      href: "/m/u0-start-here/02-diagnostic",
      correct: diagnostic?.correct,
      total: diagnostic?.total,
      startHere: startMod && { code: startMod.code, title: startMod.title, href: `/m/${startMod.id}` },
      skips: diagnostic?.readings.filter((r) => r.recommendation === "skip").map((r) => course.moduleMap[r.moduleId].code) ?? [],
    },
    focus: focusMod.objectives.length
      ? {
          code: focusMod.code,
          title: focusMod.title,
          href: `/m/${focusMod.id}`,
          objectives: focusMod.objectives.map((o) => ({ id: o.id, name: objectiveName(o.id), text: o.text, level: mastery[o.id]?.level ?? 0 })),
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
      lessons: lessons.map((l) => ({
        key: key(l),
        code: lessonLabel.get(key(l))!,
        title: l.lesson.title,
        lab: !!l.lesson.lab,
        module: l.module.id,
        block: blockOf(l.module.id),
        href: `/m/${l.module.id}/${l.lesson.slug}`,
        moduleTitle: l.module.title,
        minutes: l.lesson.minutes,
        summary: l.lesson.summary,
        where: l.lesson.lab?.where,
        state: isDone(key(l)) ? "done" : progress[key(l)]?.status === "started" ? "started" : "new",
        written: isLessonWritten(l.module.id, l.lesson.slug),
      })),
      blockIds: course.blocks.map((b) => b.id),
      done: doneKeys,
      current: state === "course-done" ? null : (nextLesson ? key(nextLesson) : null),
      currentBlock: nextLesson ? blockId(nextLesson.module.id) : null,
      focusBlock: blockId(focusMod.id),
      due: review.dueLessons,
      terms: [...new Set(glossary.entries.flatMap((e) => e.lessons))],
    },
  };
});
