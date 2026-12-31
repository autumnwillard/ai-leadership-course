import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCourse, getOutline, getQuiz, type LabMeta, type OutlineLesson } from "./content";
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
import { suggestionHref } from "./diagnostic";
import { sumTime, type Time } from "./time";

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
  time: Time;
  moduleCode: string;
  moduleTitle: string;
  lab?: Pick<LabMeta, "where" | "title">;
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
};

export type HomeModel = {
  /** new: nothing started · active: mid-course · module-done: just finished a module · course-done */
  state: "new" | "active" | "module-done" | "course-done";
  /** Written lessons. Planned ones are never counted as something to do. */
  total: number;
  done: number;
  /** Lessons still to be written. */
  planned: number;
  time: Time;
  /** The lesson Continue opens, whether it was started, and where in it the learner is. */
  next: (HomeLesson & { started: boolean; step: number; steps: number; left: Time }) | null;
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
    /** What it suggests, in order: three modules at most. */
    suggestions: { code: string; title: string; href: string; quiz: boolean }[];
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
  const [course, outline, progress, last, doneLabs, activity, mastery, review, diagnostic, glossary] = await Promise.all([
    getCourse(),
    getOutline(),
    getLessonProgressMap(),
    getLastOpenedLesson(),
    getCompletedLabIds(),
    getRecentActivity(7),
    getMasteryMap(),
    getReviewSummary(),
    getDiagnosticResult(),
    getGlossary(),
  ]);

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
    lab: l.lesson.lab && { where: l.lesson.lab.where, title: l.lesson.lab.title },
  });

  const doneKeys = lessons.filter((l) => isDone(l.key)).map((l) => l.key);
  const started = last?.status === "started" ? lessons.find((l) => l.key === last.lessonKey) : undefined;
  // Continue: the lesson in progress, else the next unfinished lesson after the last one opened, else the first unfinished.
  const lastIdx = last ? lessons.findIndex((l) => l.key === last.lessonKey) : -1;
  const isOpen = (l: OutlineLesson) => !isDone(l.key);
  const nextLesson = started ?? lessons.slice(lastIdx + 1).find(isOpen) ?? lessons.find(isOpen);

  // Did the last lesson opened complete its module?
  const lastLesson = lastIdx >= 0 ? lessons[lastIdx] : undefined;
  const lastModuleDone =
    !!lastLesson && last?.status === "completed" && lessons.every((l) => l.module.id !== lastLesson.module.id || isDone(l.key));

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
  const withSteps = async (l: OutlineLesson) => {
    const steps = await stepCount(l.module.id, l.lesson.slug);
    const isStarted = l === started;
    const step = isStarted ? Math.min(steps, (progress[l.key]?.step ?? 0) + 1) : 0;
    const part = (min: number) => Math.round((min * (steps - step + 1)) / steps);
    const left = isStarted ? { read: Math.max(1, part(l.time.read)), lab: part(l.time.lab) } : l.time;
    return { ...toLesson(l), started: isStarted, step, steps, left };
  };

  const labLessons = lessons.filter((l) => l.lesson.lab);
  const nextLab = labLessons.find((l) => !doneLabs.has(l.lesson.lab!.id) && !isDone(l.key)) ?? labLessons.find((l) => !doneLabs.has(l.lesson.lab!.id));

  // Objectives a written lesson teaches: the others can't be practiced yet.
  const taught = new Set(lessons.flatMap((l) => l.lesson.objectives));
  const objectives = Object.values(course.moduleMap).flatMap((m) => m.objectives.filter((o) => taught.has(o.id)));
  const proficientPlus = objectives.filter((o) => (mastery[o.id]?.level ?? 0) >= 3).length;

  const lessonLabel = new Map(lessons.map((l) => [l.key, l.code]));
  const days = weekDays(activity, now);

  const blockOf = (moduleId: string) => course.blocks.findIndex((b) => b.modules.includes(moduleId));
  const blockId = (moduleId: string) => course.blocks[blockOf(moduleId)]?.id ?? null;

  const state: HomeModel["state"] =
    doneKeys.length === lessons.length ? "course-done" : !last && !doneKeys.length ? "new" : finished ? "module-done" : "active";

  return {
    state,
    total: lessons.length,
    done: doneKeys.length,
    planned: outline.length - lessons.length,
    time: sumTime(lessons.map((l) => l.time)),
    next: nextLesson ? await withSteps(nextLesson) : null,
    finished,
    blocks: course.blocks.map((b) => {
      const keys = lessons.filter((l) => b.modules.includes(l.module.id)).map((l) => l.key);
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
      suggestions: (diagnostic?.suggestions ?? []).map((s) => {
        const m = course.moduleMap[s.moduleId];
        return { code: m.code, title: m.title, href: suggestionHref(s), quiz: s.action === "quiz" };
      }),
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
      })),
      blockIds: course.blocks.map((b) => b.id),
      done: doneKeys,
      current: nextLesson?.key ?? null,
      currentBlock: nextLesson ? blockId(nextLesson.module.id) : null,
      focusBlock: blockId(focusMod.id),
      due: review.dueLessons,
      terms: [...new Set(glossary.entries.flatMap((e) => e.lessons))],
    },
  };
});
