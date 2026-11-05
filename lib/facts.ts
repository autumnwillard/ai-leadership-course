import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";

const FACTS_FILE = path.join(process.cwd(), "content", "data", "facts.yaml");

const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected an ISO date (YYYY-MM-DD)");

export const Confidence = z.enum(["primary", "press", "secondary"]);

export const Fact = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "expected a kebab-case id"),
  /** One sentence, usable in lesson copy as written. */
  claim: z.string().min(1),
  source: z.url(),
  sourceTitle: z.string().min(1),
  /** Publication date of the source (access date for undated docs pages). */
  date: IsoDate,
  /**
   * When the event in the claim happened (a launch, a deadline), if that differs from `date`.
   * YYYY-MM when only the month is known. Timelines sort and label by this.
   */
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}(-\d{2})?$/, "expected YYYY-MM-DD or YYYY-MM")
    .optional(),
  /** When the claim was last checked against the source. */
  checked: IsoDate,
  confidence: Confidence,
  notes: z.string().optional(),
  /** Module codes that rely on this fact, e.g. u0, j2. */
  tags: z.array(z.string().regex(/^[a-z]+\d*$/)).min(1),
});

export const Facts = z.array(Fact).superRefine((facts, ctx) => {
  const seen = new Set<string>();
  facts.forEach((f, i) => {
    if (seen.has(f.id)) ctx.addIssue({ code: "custom", path: [i, "id"], message: `duplicate fact id "${f.id}"` });
    seen.add(f.id);
  });
});

export type Fact = z.infer<typeof Fact>;
export type Confidence = z.infer<typeof Confidence>;

/** Parse and validate facts YAML. Exported for scripts and tests. */
export function parseFacts(raw: string): Fact[] {
  const result = Facts.safeParse(parse(raw));
  if (!result.success) {
    throw new Error(`Invalid content in content/data/facts.yaml:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export async function loadFacts(file = FACTS_FILE): Promise<Fact[]> {
  return parseFacts(await readFile(file, "utf8"));
}

export async function getFacts(): Promise<Fact[]> {
  "use cache";
  return loadFacts();
}

export async function getFact(id: string): Promise<Fact | undefined> {
  return (await getFacts()).find((f) => f.id === id);
}

export async function getFactsByTag(tag: string): Promise<Fact[]> {
  return (await getFacts()).filter((f) => f.tags.includes(tag));
}

/** The date a timeline shows for a fact: when it happened, else when the source was published. */
export const eventDateOf = (fact: Fact) => fact.eventDate ?? fact.date;

/** Days between a fact's `checked` date and `now`. */
export function daysSinceChecked(fact: Fact, now = new Date()): number {
  const checked = Date.parse(`${fact.checked}T00:00:00Z`);
  return Math.floor((now.getTime() - checked) / 86_400_000);
}
