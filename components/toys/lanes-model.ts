/**
 * "Plan the school fair" (U3.3). Both agents work in one folder. An agent reads the folder when it
 * starts a job and saves when it finishes, and everything that can go wrong follows from that.
 */
export type JobId = "booths" | "map" | "raffle" | "parking" | "poster" | "letter";
export type Job = { id: JobId; name: string; text: string; mins: number };
export const JOBS: Job[] = [
  { id: "map", name: "Map", text: "Draw every booth from the booth list in its place.", mins: 20 },
  { id: "booths", name: "Booth list", text: "Take off two booths that canceled, and add three new ones.", mins: 20 },
  { id: "raffle", name: "Raffle", text: "Add the list of prizes to the web page.", mins: 10 },
  { id: "parking", name: "Parking", text: "Add directions to the parking lot to the web page.", mins: 10 },
  { id: "poster", name: "Poster", text: "Tell families where the fair is and what the hours are.", mins: 20 },
  { id: "letter", name: "Volunteer letter", text: "Tell volunteers when to come and when they can go home.", mins: 20 },
];
/** Minutes after 4 pm. */
export const DEADLINE = 50;
export const clock = (min: number) => `${4 + Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

/** Each agent's jobs, in order. */
export type Plan = [JobId[], JobId[]];
export type Slot = { id: JobId; agent: number; start: number; end: number };

export function slots(plan: Plan): Slot[] {
  return plan.flatMap((ids, agent) => {
    let at = 0;
    return ids.map((id) => {
      const start = at;
      at += JOBS.find((j) => j.id === id)!.mins;
      return { id, agent, start, end: at };
    });
  });
}

/** Gives a job to an agent, at the end of their list. Giving it to the agent who has it takes it away again. */
export function assign(plan: Plan, id: JobId, agent: number): Plan {
  const had = plan[agent].includes(id);
  return plan.map((ids, i) => [...ids.filter((x) => x !== id), ...(i === agent && !had ? [id] : [])]) as Plan;
}
/** One place earlier. The first job goes to the end. */
export function moveUp(plan: Plan, id: JobId): Plan {
  return plan.map((ids) => {
    const i = ids.indexOf(id);
    if (i < 0) return ids;
    const rest = ids.filter((x) => x !== id);
    return i === 0 ? [...rest, id] : [...rest.slice(0, i - 1), id, ...rest.slice(i - 1)];
  }) as Plan;
}

export type Broken = { id: JobId; tag: string; text: string };
/** What you'd notice as soon as the agents stop. */
export function broken(plan: Plan): Broken[] {
  const all = slots(plan);
  const at = (id: JobId) => all.find((s) => s.id === id)!;
  const out: Broken[] = [];
  if (at("map").start < at("booths").end)
    out.push({ id: "map", tag: "Old list", text: "The map shows two booths that canceled, and the three new ones are missing. Its agent started before the new booth list was saved, so it used the old one." });
  if (overlap(at("raffle"), at("parking"))) {
    const [first, last] = [at("raffle"), at("parking")].sort((a, b) => a.end - b.end || a.agent - b.agent);
    const lost = first.id === "raffle" ? "raffle prizes are" : "parking directions are";
    out.push({ id: first.id, tag: "Lost", text: `The ${lost} gone from the web page. Both agents had the page open at the same time. Agent ${last.agent + 1} saved last, and its version didn't have them.` });
  }
  for (const s of all.filter((s) => s.end > DEADLINE))
    out.push({ id: s.id, tag: "Late", text: `At 4:50, agent ${s.agent + 1} hadn't finished this job: ${JOBS.find((j) => j.id === s.id)!.name.toLowerCase()}.` });
  return out;
}
const overlap = (a: Slot, b: Slot) => a.start < b.end && b.start < a.end;

/** Nobody told the agents when the fair ends. The first to write it down picks a time, and an agent that starts later can read it. */
export function closing(plan: Plan): { poster: string; letter: string } {
  const all = slots(plan);
  const [p, l] = (["poster", "letter"] as const).map((id) => all.find((s) => s.id === id)!);
  if (overlap(p, l)) return { poster: "4 pm", letter: "3 pm" };
  const both = p.start < l.start ? "4 pm" : "3 pm";
  return { poster: both, letter: both };
}
export const disagree = (plan: Plan) => closing(plan).poster !== closing(plan).letter;
export const wins = (plan: Plan) => plan.flat().length === JOBS.length && !broken(plan).length && !disagree(plan);

/** The finished pieces, line by line. The closing time is at HOURS in one and at ENDS in the other. */
export const HOURS = 2;
export const ENDS = 3;
export function papers(plan: Plan) {
  const c = closing(plan);
  return {
    poster: ["Oak Street School Fair", "Saturday, June 12, on the school field", `Come any time from 11 am to ${c.poster}`, "Free to get in", "Bring cash for the food trucks"],
    letter: ["Thank you for helping on Saturday, June 12", "Please come at 9 am to help set up", "Be at your booth by 10:45 am", `When the fair ends at ${c.letter}, take down your booth`, "You can go home about an hour after that"],
  };
}
export const isClash = (plan: Plan, poster: number, letter: number) => disagree(plan) && poster === HOURS && letter === ENDS;
