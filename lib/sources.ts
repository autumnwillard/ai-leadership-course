import type { Fact } from "./facts";

/** A fact a lesson relies on, and what in the lesson it backs up. */
export type SourceRef = { fact: string; for: string };

export type LessonSource = { href: string; title: string; site: string; press: boolean; supports: string[] };

/** The page a link points to, without its #section. */
export const pageOf = (url: string) => url.replace(/#.*$/, "").replace(/\/$/, "");

/** Turns a lesson's `sources` into links, one per page. A page used twice is listed once, with both reasons. */
export function lessonSources(refs: SourceRef[], facts: Pick<Fact, "id" | "source" | "sourceTitle" | "confidence">[]): LessonSource[] {
  const pages = new Map<string, LessonSource>();
  for (const ref of refs) {
    const f = facts.find((x) => x.id === ref.fact);
    if (!f) throw new Error(`Unknown fact "${ref.fact}" in a lesson's sources`);
    if (f.confidence === "secondary") throw new Error(`Fact "${f.id}" is secondary-confidence and can't be a lesson's source`);
    const page = pageOf(f.source);
    const seen = pages.get(page);
    if (seen) {
      seen.supports.push(ref.for);
      if (seen.href !== f.source) seen.href = page; // two sections of one page: link to the page
    } else {
      pages.set(page, { href: f.source, title: f.sourceTitle, site: new URL(f.source).hostname.replace(/^www\./, ""), press: f.confidence === "press", supports: [ref.for] });
    }
  }
  return [...pages.values()];
}
