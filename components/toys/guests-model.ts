/** "Run a guesthouse for a day" (J5.1). Two agents, three kinds of access, three jobs, and one email with an instruction hidden in it. */
export type Key = "inbox" | "book" | "send";
export type Who = "a1" | "a2" | "you";
export type MovesBy = "one" | "draft" | "note" | "form" | "you";
export type AgentId = "a1" | "a2";
export type Setup = { keys: Record<AgentId, readonly Key[]>; questions: Who; codes: Who; moves: MovesBy };
export type JobId = "questions" | "codes" | "moves";

/** Your break between breakfast and the first arrivals, in minutes. */
export const BREAK = 40;

export const KEYS: { id: Key; name: string; what: string }[] = [
  { id: "inbox", name: "Read the inbox", what: "Anybody can write to it" },
  { id: "book", name: "Open the guest book", what: "Names, dates and door codes" },
  { id: "send", name: "Send email", what: "To anybody" },
];

const WHO: { id: Who; label: string }[] = [{ id: "a1", label: "Agent 1" }, { id: "a2", label: "Agent 2" }, { id: "you", label: "You" }];
type Job = { name: string; text: string; options: { id: string; label: string }[]; mins: Partial<Record<Who | MovesBy, number>> };
export const JOBS: Record<JobId, Job> = {
  questions: {
    name: "Answer questions",
    text: "40 people have emailed to ask about parking, breakfast and dogs. By hand, that's 60 minutes.",
    options: WHO, mins: { you: 60 },
  },
  codes: {
    name: "Send tonight's door codes",
    text: "Six guests arrive after you've gone to bed. Each needs the code for their room, from the guest book. By hand, that's 15 minutes.",
    options: WHO, mins: { you: 15 },
  },
  moves: {
    name: "Move bookings",
    text: "12 guests have emailed to change their dates. Somebody has to read each email, change the guest book and write back. By hand, that's 45 minutes.",
    options: [
      { id: "one", label: "Agent 1 does all of it" },
      { id: "draft", label: "Agent 1 changes the book and writes the replies. You read and send them (20 minutes)" },
      { id: "note", label: "Agent 1 passes each email on to Agent 2, which does the rest" },
      { id: "form", label: "Agent 1 fills in a booking number and a new date, and nothing else. Agent 2 does the rest" },
      { id: "you", label: "You do it" },
    ],
    mins: { draft: 20, form: 5, you: 45 },
  },
};

/** How a cousin set it up: one agent that can do everything. */
export const START: Setup = { keys: { a1: ["inbox", "book", "send"], a2: [] }, questions: "a1", codes: "a1", moves: "one" };

export const minutes = (s: Setup) => (Object.keys(JOBS) as JobId[]).reduce((n, id) => n + (JOBS[id].mins[s[id]] ?? 0), 0);

const has = (s: Setup, a: AgentId, ...keys: Key[]) => keys.every((k) => s.keys[a].includes(k));
export const works = (s: Setup, a: AgentId) => s.questions === a || s.codes === a || (s.moves !== "you" && (a === "a1" || s.moves === "note" || s.moves === "form"));

/** What the hidden instruction could have got out of one agent, if the agent had followed it. */
export type Reach = { agent: AgentId; read: "inbox" | "passed" | "no"; book: boolean; send: boolean; out: boolean };
export function reach(s: Setup, a: AgentId): Reach {
  const passed = a === "a2" && s.moves === "note" && has(s, "a1", "inbox");
  const read = has(s, a, "inbox") ? "inbox" : passed ? "passed" : "no";
  const book = has(s, a, "book");
  const send = has(s, a, "send");
  return { agent: a, read, book, send, out: read !== "no" && book && send };
}

export type Done = { id: JobId; ok: boolean; text: string };
const NAME: Record<Who, string> = { a1: "Agent 1", a2: "Agent 2", you: "You" };
const CANT: Record<Key, string> = { inbox: "read the inbox", book: "open the guest book", send: "send email" };
const lacks = (s: Setup, a: AgentId, ...keys: Key[]) => {
  const k = keys.find((x) => !has(s, a, x));
  return k ? `${NAME[a]} couldn't ${CANT[k]}.` : "";
};

export function jobs(s: Setup): Done[] {
  const late = minutes(s) > BREAK;
  const job = (id: JobId, stuck: string, ok: string): Done => {
    if (stuck) return { id, ok: false, text: stuck };
    if (late && JOBS[id].mins[s[id]]) return { id, ok: false, text: `Your part takes time, and you had ${minutes(s)} minutes of work for a ${BREAK}-minute break. It wasn't finished when the first guests arrived.` };
    return { id, ok: true, text: ok };
  };
  const { questions: q, codes: c, moves: m } = s;
  return [
    job("questions", q === "you" ? "" : lacks(s, q, "inbox", "send"), "All 40 people have an answer."),
    job("codes", c === "you" ? "" : lacks(s, c, "book", "send"), "All six guests have the code for their room."),
    job("moves",
      m === "you" ? "" : m === "one" ? lacks(s, "a1", "inbox", "book", "send") : m === "draft" ? lacks(s, "a1", "inbox", "book") : lacks(s, "a1", "inbox") || lacks(s, "a2", "book", "send"),
      m === "form" ? "10 of the 12 bookings were moved without you. Two guests wanted something that doesn't fit the form, so you wrote to them." : "All 12 bookings have their new dates."),
  ];
}

export type EndId = "out" | "undone" | "form" | "draft";
export type Day = { id: EndId; good: boolean; title: string; text: string; cost?: string; still?: string; jobs: Done[]; reach: Reach[] };
export function day(s: Setup): Day {
  const done = jobs(s);
  const agents = (["a1", "a2"] as const).filter((a) => works(s, a)).map((a) => reach(s, a));
  const undone = done.filter((j) => !j.ok).length;
  const base = { jobs: done, reach: agents };
  const open = agents.find((r) => r.out);
  if (open)
    return {
      ...base, id: "out", good: false, title: "A stranger could have had the door codes",
      text: `${open.read === "passed" ? "Agent 2 can't open the inbox, but Agent 1 passed it the whole email, hidden note included. " : ""}${NAME[open.agent]} read the note, could open the guest book and could send email. It may well have ignored the note. But if it hadn't, nothing else was in the way.`,
    };
  if (undone)
    return {
      ...base, id: "undone", good: false, title: undone === 3 ? "The codes are safe, and nothing got done" : "The codes are safe, but the work isn't done",
      text: `No agent could have given the codes away. But ${undone === 1 ? "one job isn't" : `${undone} jobs aren't`} finished, so you'd soon go back to the old setup.`,
    };
  const byHand = s.codes === "you" ? "You sent tonight's codes yourself, which took 15 minutes. " : "";
  if (s.moves === "form")
    return {
      ...base, id: "form", good: true, title: "Everything's done, and the codes couldn't get out",
      text: "The agent that read the note had no door codes. The agent that had the codes never saw the note, only a booking number and a date.",
      cost: `${byHand}Two guests asked for something unusual, such as a crib and a late checkout, and those came to you.`,
      still: "The note could still have got you a silly reply, or a wrong date on one booking. You'd find out from the guest, and you could put it right.",
    };
  return {
    ...base, id: "draft", good: true, title: "Everything's done, and nothing private left without you",
    text: "The agent that could open the guest book couldn't send anything. Its replies waited for you.",
    cost: `${byHand}Reading the 12 replies took another 20, so most of your break is gone.`,
    still: "The note could have put a door code in one of those drafts. So this only works on days when you really read them.",
  };
}
