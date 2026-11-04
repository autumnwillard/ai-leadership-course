import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";

const CONTENT_DIR = path.join(process.cwd(), "content");

const Where = z.enum(["terminal", "chat", "either"]);
const Effort = z.enum(["any", "low", "medium", "high", "max"]);
const Tier = z.enum(["any", "fast", "workhorse", "frontier"]);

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
});

const LessonMeta = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  minutes: z.number().int().positive(),
  objectives: z.array(z.string()).default([]),
  lab: LabMeta.optional(),
});

const ModuleMeta = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  block: z.enum(["use", "judge", "lead", "engineering", "product", "capstone"]),
  hours: z.number().positive(),
  summary: z.string(),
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

export async function getAllLabs() {
  return (await getAllLessons()).flatMap(({ module, lesson }) =>
    lesson.lab ? [{ module, lesson, lab: lesson.lab }] : [],
  );
}

export async function getTiers() {
  "use cache";
  return readYaml("data/models.yaml", TierData);
}

export const lessonKey = (moduleId: string, slug: string) => `${moduleId}/${slug}`;
