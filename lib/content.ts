import "server-only";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { lessonToRevisit } from "./quiz";
import { isTrack, type OffTrack, type Track } from "./path";
import { lessonTime, type Time } from "./time";
import { parseExercises, type Exercise } from "./written";

const CONTENT_DIR = path.join(process.cwd(), "content");

const Where = z.enum(["terminal", "chat", "either"]);
const Effort = z.enum(["any", "low", "medium", "high", "max"]);
const Tier = z.enum(["any", "fast", "workhorse", "frontier"]);

const LabMode = z.enum(["manual", "acceptEdits", "plan"]);

const LabMeta = z.object({
  id: z.string(),
  title: z.string(),
  minutes: z.number().int().positive(),
  where: Where,
  whereWhy: z.string().optional(),
  tier: Tier.default("any"),
  tierWhy: z.string().optional(),
  effort: Effort.default("any"),
  effortWhy: z.string().optional(),
  /** Folder under labs/ with sample data and a CLAUDE.md, if any. */
  folder: z.string().optional(),
  /** The lesson has a chat version of it too (`<InChat>`), so "I can't run a terminal" doesn't hide it. */
  chat: z.boolean().default(false),
  /**
   * Which agents can do it. `any`: one that can open files and run commands. `claude`: it's about something
   * Claude Code loads or does (the terminal or its desktop app). `cli`: only Claude Code in a terminal.
   */
  agent: z.enum(["any", "claude", "cli"]).default("claude"),
  /** For `claude` and `cli`: which part of the idea holds in other agents, in a sentence or two. */
  elsewhere: z.string().optional(),
  /** Permission mode the setup command starts Claude Code in. Never rely on the built-in default: it changes. */
  mode: LabMode.default("manual"),
}).refine((l) => l.chat === (l.where === "either") && (!l.chat || l.folder), "`where: either` is for labs with a chat version (`chat: true`), and those need a folder")
  .refine((l) => l.agent !== "any" || !l.elsewhere, "a lab for any agent doesn't need `elsewhere`");

const LessonGoal = z.object({
  /** Finishes "After this lesson you can…", starting with a verb someone could watch you do. */
  text: z.string(),
  /** The title of the step where the learner does it (its first `##` heading). */
  practice: z.string(),
});

const LessonMeta = z.object({
  slug: z.string(),
  /** Off the core path: labelled "Optional", and never needed to finish the module (lib/path.ts). */
  deeper: z.boolean().default(false),
  title: z.string(),
  summary: z.string(),
  /** The whole lesson, lab included. */
  minutes: z.number().int().positive(),
  objectives: z.array(z.string()).default([]),
  /** What the learner can do afterwards. Shown at the top of the lesson and again at the end. */
  goals: z.array(LessonGoal).max(3).default([]),
  /** Fact ids from facts.yaml, and what each one backs up. Listed at the end of the lesson. */
  sources: z.array(z.object({ fact: z.string(), for: z.string() })).default([]),
  lab: LabMeta.optional(),
}).refine((l) => (l.lab?.minutes ?? 0) <= l.minutes, "`minutes` covers the whole lesson, so it can't be less than its lab's");

const ModuleMeta = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  block: z.enum(["use", "judge", "lead", "engineering", "product", "capstone"]),
  /** Planned hours, for the outline. The app adds up the lessons that are written instead (lib/time.ts). */
  hours: z.number().positive(),
  summary: z.string(),
  /** How many of its lessons finish the module, when the learner chooses (lib/path.ts). Without it, all the core ones. */
  pick: z.number().int().positive().optional(),
  objectives: z.array(z.object({ id: z.string(), text: z.string() })).default([]),
  artifact: z.string().optional(),
  lessons: z.array(LessonMeta),
});

const CourseMeta = z.object({
  title: z.string(),
  tagline: z.string(),
  blocks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      summary: z.string(),
      modules: z.array(z.string()),
    }),
  ),
});

const TierData = z.object({
  tiers: z.record(
    z.string(),
    z.object({
      label: z.string(),
      description: z.string(),
      examples: z.array(z.string()),
    }),
  ),
  verified: z.string(),
});

const QuizOption = z.object({
  text: z.string(),
  correct: z.boolean().default(false),
  /** Why this option is right, or why it's tempting but wrong. */
  why: z.string().optional(),
});

const QuizBase = {
  /** Stable id; attempts are recorded against it. */
  id: z.string().regex(/^[a-z0-9][a-z0-9.-]*$/, "use lowercase letters, digits, dots and dashes"),
  /** The module objective this question assesses. Required in a module quiz. */
  objective: z.string().optional(),
  /**
   * Slug of the lesson it's about: where a miss sends you back to, and who is asked it (lib/path.ts).
   * Needed only when several lessons teach the objective.
   */
  lesson: z.string().optional(),
  /** Diagnostic only, and required there: the module ids this question helps place you in. */
  informs: z.array(z.string()).min(1).optional(),
  /** Optional situation shown above the question. */
  scenario: z.string().optional(),
  prompt: z.string(),
  /** Shown after answering, whatever the answer. */
  explain: z.string(),
};

const QuizQuestion = z.discriminatedUnion("type", [
  /** Single best answer. Exactly one option is correct. */
  z
    .object({ ...QuizBase, type: z.literal("single"), options: z.array(QuizOption).min(2).max(6) })
    .refine((q) => q.options.filter((o) => o.correct).length === 1, "a single question needs exactly one correct option"),
  /** Select all that apply. Correct only when the chosen set matches exactly. */
  z
    .object({ ...QuizBase, type: z.literal("multi"), options: z.array(QuizOption).min(3).max(8) })
    .refine((q) => q.options.some((o) => o.correct), "a multi question needs at least one correct option"),
  /** Best-to-worst ranking. `items` are authored in the correct order; scored on first and last place. */
  z.object({
    ...QuizBase,
    type: z.literal("rank"),
    items: z.array(z.object({ text: z.string(), why: z.string().optional() })).min(3).max(6),
  }),
]);

const QuizMeta = z.object({
  title: z.string().default("Module quiz"),
  intro: z.string().optional(),
  /** Share of questions needed to pass (SPEC §4.3: 80%). */
  pass: z.number().min(0).max(1).default(0.8),
  questions: z.array(QuizQuestion).min(1),
});

/** Review cards (SPEC §4.4): situational prompts, self-graded against a model answer. */
const CardsMeta = z.object({
  cards: z.array(
    z.object({
      /** Stable id; the card's schedule is keyed on it. */
      id: z.string().regex(/^[a-z0-9][a-z0-9.-]*$/, "use lowercase letters, digits, dots and dashes"),
      /** Lesson slug in this module. The card is reviewable once that lesson is completed. */
      lesson: z.string(),
      objective: z.string(),
      prompt: z.string(),
      answer: z.string(),
      /** What a good answer includes, for self-grading. */
      rubric: z.array(z.string()).min(1).max(5),
    }),
  ),
});

export type ReviewCardContent = z.infer<typeof CardsMeta>["cards"][number] & { moduleId: string };

/** `revisit` is added by `getQuiz`: the lesson that teaches the question. */
export type QuizQuestion = z.infer<typeof QuizQuestion> & { revisit?: { href: string; title: string } };
/** A diagnostic question: like a quiz question, but `informs` replaces `objective`. */
export type DiagnosticQuestion = QuizQuestion & { informs: string[] };
export type Diagnostic = Omit<Quiz, "questions"> & { questions: DiagnosticQuestion[] };
export type Quiz = Omit<z.infer<typeof QuizMeta>, "questions"> & { questions: QuizQuestion[] };
export type LabMeta = z.infer<typeof LabMeta>;
export type LessonMeta = z.infer<typeof LessonMeta>;
export type ModuleMeta = z.infer<typeof ModuleMeta>;
export type CourseMeta = z.infer<typeof CourseMeta>;
export type Course = CourseMeta & { moduleMap: Record<string, ModuleMeta> };

async function readYaml<T>(rel: string, schema: z.ZodType<T>): Promise<T> {
  const raw = await readFile(path.join(CONTENT_DIR, rel), "utf8");
  const result = schema.safeParse(parse(raw));
  if (!result.success) {
    throw new Error(`Invalid content in content/${rel}:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export async function getCourse(): Promise<Course> {
  "use cache";
  const course = await readYaml("course.yaml", CourseMeta);
  const ids = course.blocks.flatMap((b) => b.modules);
  const modules = await Promise.all(
    ids.map((id) => readYaml(`modules/${id}/module.yaml`, ModuleMeta)),
  );
  for (const [i, m] of modules.entries()) {
    if (m.id !== ids[i]) throw new Error(`content/modules/${ids[i]}/module.yaml has id "${m.id}"`);
  }
  return { ...course, moduleMap: Object.fromEntries(modules.map((m) => [m.id, m])) };
}

export async function getModule(id: string): Promise<ModuleMeta | undefined> {
  return (await getCourse()).moduleMap[id];
}

export async function getLesson(moduleId: string, slug: string) {
  const mod = await getModule(moduleId);
  const index = mod?.lessons.findIndex((l) => l.slug === slug) ?? -1;
  if (!mod || index < 0) return undefined;
  return { module: mod, lesson: mod.lessons[index], index };
}

/** Every lesson in course order, with its module. */
export async function getAllLessons() {
  const course = await getCourse();
  return course.blocks.flatMap((b) =>
    b.modules.flatMap((id) => {
      const m = course.moduleMap[id];
      return m.lessons.map((lesson) => ({ module: m, lesson }));
    }),
  );
}

export type OutlineLesson = {
  /** "<module>/<slug>" */
  key: string;
  /** "U2.8" */
  code: string;
  href: string;
  module: ModuleMeta;
  lesson: LessonMeta;
  /** False while the lesson is only planned. */
  written: boolean;
  /** Off the core path. */
  deeper: boolean;
  /** Its role track, if it's in one. */
  track?: Track;
  /** Set by `forTrack` (lib/path.ts). */
  off?: OffTrack;
  time: Time;
};

/** The role track a module belongs to, if any. */
export function moduleTrack(course: Course, moduleId: string): Track | undefined {
  const id = course.blocks.find((b) => b.modules.includes(moduleId))?.id;
  return isTrack(id) ? id : undefined;
}

/** Every lesson in course order, with what pages need to name it, link to it and count it. */
export async function getOutline(): Promise<OutlineLesson[]> {
  const course = await getCourse();
  return (await getAllLessons()).map(({ module, lesson }) => ({
    key: lessonKey(module.id, lesson.slug),
    code: `${module.code}.${module.lessons.indexOf(lesson) + 1}`,
    href: `/m/${module.id}/${lesson.slug}`,
    module,
    lesson,
    written: isLessonWritten(module.id, lesson.slug),
    deeper: lesson.deeper,
    track: moduleTrack(course, module.id),
    time: lessonTime(lesson),
  }));
}

export async function getAllLabs() {
  return (await getAllLessons()).flatMap(({ module, lesson }) =>
    lesson.lab ? [{ module, lesson, lab: lesson.lab }] : [],
  );
}

/** The module quiz from `content/modules/<id>/quiz.yaml`, or undefined if the module has none. */
export async function getQuiz(moduleId: string): Promise<Quiz | undefined> {
  "use cache";
  const mod = await getModule(moduleId);
  if (!mod) return undefined;
  const rel = `modules/${moduleId}/quiz.yaml`;
  if (!existsSync(path.join(CONTENT_DIR, rel))) return undefined;
  const quiz = await readYaml(rel, QuizMeta);
  const objectives = new Set(mod.objectives.map((o) => o.id));
  const seen = new Set<string>();
  for (const q of quiz.questions) {
    if (!q.objective || !objectives.has(q.objective)) {
      throw new Error(`content/${rel}: question "${q.id}" uses unknown objective "${q.objective}"`);
    }
    if (q.lesson && !mod.lessons.some((l) => l.slug === q.lesson && l.objectives.includes(q.objective!))) {
      throw new Error(`content/${rel}: question "${q.id}" names lesson "${q.lesson}", which doesn't teach "${q.objective}"`);
    }
    if (seen.has(q.id)) throw new Error(`content/${rel}: duplicate question id "${q.id}"`);
    seen.add(q.id);
  }
  return { ...quiz, questions: quiz.questions.map((q) => ({ ...q, revisit: lessonToRevisit(q, mod) })) };
}

/** Where the U0 diagnostic lives: its questions file and the lesson that runs it. */
export const DIAGNOSTIC = { module: "u0-start-here", lesson: "02-diagnostic" } as const;

/**
 * The placement diagnostic from `content/modules/<id>/diagnostic.yaml`. Same question format as a
 * module quiz, but each question lists the modules it `informs` instead of an objective. Answers
 * are recorded as their own attempt source and never count toward mastery.
 */
export async function getDiagnostic(moduleId: string = DIAGNOSTIC.module): Promise<Diagnostic | undefined> {
  "use cache";
  const course = await getCourse();
  const rel = `modules/${moduleId}/diagnostic.yaml`;
  if (!course.moduleMap[moduleId] || !existsSync(path.join(CONTENT_DIR, rel))) return undefined;
  const quiz = await readYaml(rel, QuizMeta);
  const seen = new Set<string>();
  const questions = quiz.questions.map((q) => {
    if (!q.informs) throw new Error(`content/${rel}: question "${q.id}" needs \`informs\``);
    for (const id of q.informs) {
      if (!course.moduleMap[id]) throw new Error(`content/${rel}: question "${q.id}" informs unknown module "${id}"`);
    }
    if (seen.has(q.id)) throw new Error(`content/${rel}: duplicate question id "${q.id}"`);
    seen.add(q.id);
    return { ...q, informs: q.informs };
  });
  return { ...quiz, questions };
}

/** Ids of modules that have a quiz, in course order. */
export async function getQuizModuleIds() {
  const course = await getCourse();
  const ids = course.blocks.flatMap((b) => b.modules);
  const quizzes = await Promise.all(ids.map((id) => getQuiz(id)));
  return ids.filter((_, i) => quizzes[i]);
}

/** Every module as the diagnostic needs it: its name, and whether it has lessons and a quiz to suggest. */
export async function getDiagnosticModules() {
  const [course, quizzes] = await Promise.all([getCourse(), getQuizModuleIds()]);
  return course.blocks
    .flatMap((b) => b.modules)
    .map((id) => course.moduleMap[id])
    .map((m) => ({
      id: m.id,
      code: m.code,
      title: m.title,
      written: m.lessons.some((l) => isLessonWritten(m.id, l.slug)),
      quiz: quizzes.includes(m.id),
      track: moduleTrack(course, m.id),
    }));
}

/** Every review card in the course, from `content/modules/<id>/cards.yaml`, validated. */
export async function getAllCards(): Promise<ReviewCardContent[]> {
  "use cache";
  const course = await getCourse();
  const out: ReviewCardContent[] = [];
  const seen = new Set<string>();
  for (const id of course.blocks.flatMap((b) => b.modules)) {
    const rel = `modules/${id}/cards.yaml`;
    if (!existsSync(path.join(CONTENT_DIR, rel))) continue;
    const mod = course.moduleMap[id];
    const objectives = new Set(mod.objectives.map((o) => o.id));
    const lessons = new Set(mod.lessons.map((l) => l.slug));
    for (const c of (await readYaml(rel, CardsMeta)).cards) {
      if (!objectives.has(c.objective)) throw new Error(`content/${rel}: card "${c.id}" uses unknown objective "${c.objective}"`);
      if (!lessons.has(c.lesson)) throw new Error(`content/${rel}: card "${c.id}" uses unknown lesson "${c.lesson}"`);
      if (seen.has(c.id)) throw new Error(`content/${rel}: duplicate card id "${c.id}"`);
      seen.add(c.id);
      out.push({ ...c, moduleId: id });
    }
  }
  return out;
}

/** Every "write, then compare" exercise in the lessons, in course order. */
export async function getWritingExercises(): Promise<(Exercise & { lessonKey: string })[]> {
  "use cache";
  const written = (await getOutline()).filter((l) => l.written);
  const found = await Promise.all(
    written.map(async ({ key }) => {
      const source = await readFile(path.join(CONTENT_DIR, "modules", `${key}.mdx`), "utf8");
      return parseExercises(source).map((e) => ({ ...e, lessonKey: key }));
    }),
  );
  return found.flat();
}

export async function getTiers() {
  "use cache";
  return readYaml("data/models.yaml", TierData);
}

/** Whether a lesson has a body yet. The outline lists every planned lesson, written or not. */
export const isLessonWritten = (moduleId: string, slug: string) =>
  existsSync(path.join(CONTENT_DIR, "modules", moduleId, `${slug}.mdx`));

export const lessonKey = (moduleId: string, slug: string) => `${moduleId}/${slug}`;
