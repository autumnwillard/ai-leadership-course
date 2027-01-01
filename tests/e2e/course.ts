import { existsSync, readFileSync } from "node:fs";
import { parse } from "yaml";

/** The course as the content folder has it, so counts in the specs stay right as lessons are written. */
const read = (rel: string) => parse(readFileSync(`content/${rel}`, "utf8"));
type Meta = { code: string; pick?: number; lessons: { slug: string; lab?: object; deeper?: boolean; objectives?: string[] }[] };

export const LESSONS = (read("course.yaml") as { blocks: { id: string; modules: string[] }[] }).blocks.flatMap((b) =>
  b.modules.flatMap((module) => {
    const m = read(`modules/${module}/module.yaml`) as Meta;
    return m.lessons.map((l, i) => ({
      block: b.id,
      module,
      key: `${module}/${l.slug}`,
      code: `${m.code}.${i + 1}`,
      lab: !!l.lab,
      deeper: !!l.deeper,
      pick: m.pick,
      objectives: l.objectives ?? [],
      written: existsSync(`content/modules/${module}/${l.slug}.mdx`),
    }));
  }),
);
export const WRITTEN = LESSONS.filter((l) => l.written);
/** The core path once the learner has chosen a track, or before they have (lib/path.ts): where a module lets you pick, its first few count. */
export const coreFor = (track?: "engineering" | "product") =>
  WRITTEN.filter((l) => !l.deeper && (!["engineering", "product"].includes(l.block) || l.block === track)).filter((l, _, core) => !l.pick || core.filter((x) => x.module === l.module).indexOf(l) < l.pick);
/** The core path for a new learner. */
export const CORE = coreFor();
export const PLANNED = LESSONS.length - WRITTEN.length;
