import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { getCourse } from "@/lib/content";

const GLOSSARY_FILE = path.join(process.cwd(), "content", "data", "glossary.yaml");

export const CATEGORIES = {
  agents: "Agents and harnesses",
  context: "Context",
  models: "Models",
  evaluation: "Evaluation and review",
  risk: "Risk and governance",
  cost: "Cost and performance",
  team: "Teams and adoption",
} as const;

const Category = z.enum(Object.keys(CATEGORIES) as [keyof typeof CATEGORIES, ...(keyof typeof CATEGORIES)[]]);

const words = (s: string) => s.trim().split(/\s+/).length;
// Sentence ends: . ! ? followed by whitespace or end of string. Avoid abbreviations in `long`.
const sentences = (s: string) => s.trim().split(/[.!?](?=\s|$)/).filter((x) => x.trim()).length;

const Term = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be kebab-case"),
  term: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  category: Category,
  short: z.string().refine((s) => words(s) <= 25, "short must be at most 25 words"),
  long: z.string().refine((s) => {
    const n = sentences(s);
    return n >= 2 && n <= 5;
  }, "long must be 2–5 sentences"),
  related: z.array(z.string()).default([]),
  /** Lesson refs as "<module-id>/<lesson-slug>". */
  lessons: z.array(z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/)).default([]),
});

const Glossary = z.object({
  verified: z.string(),
  terms: z.array(Term).min(1),
});

export type GlossaryCategory = z.infer<typeof Category>;
export type GlossaryTerm = z.infer<typeof Term>;
export type ResolvedLesson = { href: string; label: string };
export type GlossaryEntry = GlossaryTerm & {
  relatedTerms: { id: string; term: string }[];
  lessonLinks: ResolvedLesson[];
};

/**
 * The glossary page's client data: what search, grouping and the entry need, without the
 * duplicated fields of `GlossaryEntry` (raw `related`/`lessons` refs next to their resolved
 * forms). Related terms are ids (the client looks up their names) and lesson links are
 * indexes into one shared list, since many terms link to the same lessons. The page's RSC
 * payload carries this twice (static shell plus the streamed render), so size counts.
 */
export type GlossaryBrowserEntry = Pick<GlossaryEntry, "id" | "term" | "aliases" | "category" | "short" | "long"> & {
  related: string[];
  lessons: number[];
};
export type GlossaryBrowserData = { entries: GlossaryBrowserEntry[]; lessons: ResolvedLesson[] };

export function toBrowserData(entries: GlossaryEntry[]): GlossaryBrowserData {
  const lessons: ResolvedLesson[] = [];
  const index = new Map<string, number>();
  const lessonIndex = (l: ResolvedLesson) => {
    let i = index.get(l.href);
    if (i === undefined) {
      i = lessons.push(l) - 1;
      index.set(l.href, i);
    }
    return i;
  };
  return {
    entries: entries.map((e) => ({
      id: e.id,
      term: e.term,
      aliases: e.aliases,
      category: e.category,
      short: e.short,
      long: e.long,
      related: e.relatedTerms.map((r) => r.id),
      lessons: e.lessonLinks.map(lessonIndex),
    })),
    lessons,
  };
}

/**
 * Loads and validates content/data/glossary.yaml. Throws on schema errors,
 * duplicate ids, unknown `related` ids and lesson refs that aren't in the course,
 * so broken references fail the dev server and the build.
 */
export async function getGlossary(): Promise<{ verified: string; entries: GlossaryEntry[] }> {
  "use cache";
  const raw = await readFile(GLOSSARY_FILE, "utf8");
  const result = Glossary.safeParse(parse(raw));
  if (!result.success) {
    throw new Error(`Invalid content in content/data/glossary.yaml:\n${z.prettifyError(result.error)}`);
  }
  const { verified, terms } = result.data;

  const byId = new Map<string, GlossaryTerm>();
  for (const t of terms) {
    if (byId.has(t.id)) throw new Error(`content/data/glossary.yaml: duplicate term id "${t.id}"`);
    byId.set(t.id, t);
  }

  const course = await getCourse();
  const problems: string[] = [];
  const entries = terms.map((t): GlossaryEntry => {
    const relatedTerms = t.related.flatMap((id) => {
      const r = byId.get(id);
      if (!r) problems.push(`"${t.id}" lists unknown related term "${id}"`);
      else if (id === t.id) problems.push(`"${t.id}" lists itself as related`);
      return r && id !== t.id ? [{ id, term: r.term }] : [];
    });
    const lessonLinks = t.lessons.flatMap((ref) => {
      const [moduleId, slug] = ref.split("/");
      const m = course.moduleMap[moduleId];
      const index = m?.lessons.findIndex((l) => l.slug === slug) ?? -1;
      if (!m || index < 0) {
        problems.push(`"${t.id}" references unknown lesson "${ref}"`);
        return [];
      }
      return [{ href: `/m/${moduleId}/${slug}`, label: `${m.code}.${index + 1} ${m.lessons[index].title}` }];
    });
    return { ...t, relatedTerms, lessonLinks };
  });
  problems.push(...(await findUnknownTermUses(byId)));
  if (problems.length) {
    throw new Error(`content/data/glossary.yaml has broken references:\n- ${problems.join("\n- ")}`);
  }

  entries.sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
  return { verified, entries };
}

/**
 * Scans every lesson for <Term id="…"> and reports ids missing from the
 * glossary. Runs with the loader, so /glossary (prerendered at build) fails the
 * build on a typo in any lesson, not only in lessons that happen to render.
 */
async function findUnknownTermUses(byId: Map<string, unknown>): Promise<string[]> {
  const modulesDir = path.join(process.cwd(), "content", "modules");
  const files = (await readdir(modulesDir, { recursive: true })).filter((f) => f.endsWith(".mdx"));
  const problems: string[] = [];
  for (const file of files) {
    const src = await readFile(path.join(modulesDir, file), "utf8");
    for (const [, id] of src.matchAll(/<Term\s+id=["']([^"']+)["']/g)) {
      if (!byId.has(id)) problems.push(`content/modules/${file} uses unknown <Term id="${id}">`);
    }
  }
  return problems;
}

/** One term by id. Throws for unknown ids, so a typo in <Term id> fails loudly. */
export async function getTerm(id: string): Promise<GlossaryEntry> {
  const { entries } = await getGlossary();
  const entry = entries.find((e) => e.id === id);
  if (!entry) {
    const near = entries.filter((e) => e.id.includes(id) || id.includes(e.id)).map((e) => e.id);
    throw new Error(
      `<Term id="${id}"> does not match any term in content/data/glossary.yaml.` +
        (near.length ? ` Did you mean: ${near.join(", ")}?` : ""),
    );
  }
  return entry;
}
