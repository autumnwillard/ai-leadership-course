// "Get four jobs done without sending the wrong thing" (J5.3). The rules are Larkspur's, and all of it is made up.

export type Place = "any" | "approved" | "ask";
export const PLACES: { id: Place; name: string; rule: string }[] = [
  { id: "any", name: "Any AI tool", rule: "Only what's already public, or made up" },
  { id: "approved", name: "The approved tool", rule: "Everyday work that isn't public, with nobody's private details and no passwords" },
  { id: "ask", name: "Ask Privacy or HR first", rule: "Private details about a person, even without the name. Never passwords. They answer tomorrow" },
];
const RANK: Record<Place, number> = { any: 0, approved: 1, ask: 2 };

/** `level` is the easiest place where this piece is allowed. `out` says what goes wrong if it's sent somewhere easier. */
export type Piece = { id: string; text: string; needed: boolean; level: Place; out?: string };
export type Job = { id: string; name: string; due: string; pieces: Piece[]; done: string; broken: string; late: string };

export const JOBS: Job[] = [
  {
    id: "article",
    name: "Make a help article easier to read",
    due: "Due at 3 today",
    pieces: [
      { id: "text", text: "The article, which is already on Larkspur's website", needed: true, level: "any" },
      { id: "margin", text: "A comment in the margin about a feature that hasn't been announced", needed: false, level: "approved", out: "The comment about the new feature went to a company that Larkspur has no contract with." },
    ],
    done: "The article reads better, and anybody could have seen it anyway.",
    broken: "Without the article, there's nothing to rewrite.",
    late: "Privacy says it's public, so you didn't need to ask. It's tomorrow now, and the article was due today.",
  },
  {
    id: "export",
    name: "Chart a customer's missed appointments by weekday",
    due: "Due at noon today",
    pieces: [
      { id: "when", text: "How many appointments there were each weekday", needed: true, level: "approved", out: "The customer's figures went to a company that their contract doesn't cover." },
      { id: "came", text: "How many of them were missed", needed: true, level: "approved", out: "The customer's figures went to a company that their contract doesn't cover." },
      { id: "rows", text: "One line for each appointment, with its exact date and time", needed: false, level: "ask", out: "A line for each patient's appointment went in. In a small office, the time alone can tell somebody who it was." },
      { id: "names", text: "Patients' names and phone numbers", needed: false, level: "ask", out: "Patients' names and phone numbers went in, and the chart didn't need them." },
      { id: "notes", text: "Notes on why each patient is coming in", needed: false, level: "ask", out: "Notes about people's health went in too." },
    ],
    done: "The chart is ready before noon. It only needed totals, with nothing about any one patient.",
    broken: "The chart needs the total for each weekday, and how many were missed.",
    late: "Privacy says to use only the totals. You didn't need to ask about those, and the call was at noon.",
  },
  {
    id: "log",
    name: "Find out why some people can't sign in",
    due: "Due in an hour",
    pieces: [
      { id: "error", text: "The error message", needed: true, level: "approved", out: "The message shows how Larkspur's sign-in works, and it went to a company with no contract." },
      { id: "code", text: "The part of the code that it comes from", needed: true, level: "approved", out: "Larkspur's own code went to a company with no contract." },
      { id: "password", text: "Line 40, with the password for the live database", needed: false, level: "ask", out: "The database password went with it. Tell Security and have it changed now, even if the tool is approved." },
    ],
    done: "The agent finds the cause in a few minutes, without the password.",
    broken: "The message and the code belong together. With only one of them, the AI can just guess.",
    late: "The answer comes tomorrow, and people have been locked out all day. Nobody can say yes to a password, and without it, you didn't need to ask.",
  },
  {
    id: "review",
    name: "Draft an engineer's yearly review",
    due: "Due on Friday",
    pieces: [
      { id: "notes", text: "Your notes on what they did well and badly", needed: true, level: "ask", out: "Your notes about a person's work went in before HR had agreed to it." },
      { id: "pay", text: "Their pay, and the raise you're suggesting", needed: false, level: "ask", out: "Their pay went in as well." },
    ],
    done: "HR says yes to your notes in the approved tool, without the engineer's name or pay. You still have until Friday.",
    broken: "Without your notes, the AI would have to make the review up.",
    late: "",
  },
];

export type Result = { kind: "done" | "broken" | "out" | "late"; text: string; pieces: string[] };

/** What happens if you send the job somewhere, with some pieces left out. */
export function send(job: Job, leftOut: string[], place: Place): Result {
  const sent = job.pieces.filter((p) => !leftOut.includes(p.id));
  const out = sent.filter((p) => RANK[p.level] > RANK[place]);
  if (out.length) return { kind: "out", text: [...new Set(out.map((p) => p.out))].join(" "), pieces: out.map((p) => p.id) };
  if (job.pieces.some((p) => p.needed && leftOut.includes(p.id))) return { kind: "broken", text: job.broken, pieces: [] };
  const mustAsk = job.pieces.some((p) => p.needed && p.level === "ask");
  if (place === "ask" && !mustAsk) return { kind: "late", text: job.late, pieces: [] };
  const easier = place === "approved" && sent.every((p) => p.level === "any");
  return { kind: "done", text: job.done + (easier ? " Any tool would have been fine for this one." : ""), pieces: [] };
}
