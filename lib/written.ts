/** The "write, then compare" exercises and what the learner wrote in them. Pure, for server and client. */

/** The longest answer that can be saved, in characters. */
export const MAX_ANSWER = 20_000;

export type Exercise = { id: string; prompt: string };

/** Reads the exercises out of a lesson's MDX source. */
export function parseExercises(source: string): Exercise[] {
  return [...source.matchAll(/^<WriteThenCompare\b([\s\S]*?)\bchecklist=/gm)].map(([, attrs]) => {
    const attr = (name: string) => attrs.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
    const id = attr("id");
    const prompt = attr("prompt");
    if (!id || !prompt) throw new Error(`<WriteThenCompare> needs an id and a prompt, in that form, before its checklist:${attrs}`);
    return { id, prompt };
  });
}

export type WrittenAnswer = {
  id: string;
  /** "P1.4 Choose what to build" */
  lesson: string;
  /** The exercise in its lesson. Missing when the lesson is gone. */
  href?: string;
  prompt: string;
  text: string;
  /** When it was last changed, ready to show. */
  changed: string;
};

export type AnswerGroup = { title: string; answers: WrittenAnswer[] };

/** One answer to home's weekly question about their job. `date` is ready to show. */
export type JobLogEntry = { id: number; date: string; job: string; used: boolean; fixed: string | null };

/** Everything they wrote, as one Markdown document. The answers go in as they were typed. */
export function answersToMarkdown(groups: AnswerGroup[], log: JobLogEntry[] = []): string {
  const parts = ["# Your answers"];
  if (log.length) parts.push("## Your weekly job");
  for (const e of log) {
    parts.push(`### ${e.date}`, `${e.job}: ${e.used ? "used AI" : "not this week"}`);
    if (e.fixed) parts.push("> What did you have to fix?", e.fixed);
  }
  for (const g of groups) {
    parts.push(`## ${g.title}`);
    for (const a of g.answers) parts.push(`### ${a.lesson}`, a.prompt.replace(/^/gm, "> "), a.text.trim());
  }
  return parts.join("\n\n") + "\n";
}
