/** "Plan two weeks for five people" (E2.3). Put ten jobs on a board of five two-day blocks, then see what clashes, what waits to be read and what riders get. */
export type JobId = "record" | "ask" | "returns" | "pause" | "group" | "receipts" | "night" | "photos" | "battery" | "spanish";
export type Place = "map" | "ride" | "pay" | "text";
export type Who = "agent" | "both";
/** `start` is the block a job begins in, counted from 0. A job without one isn't planned. */
export type Spot = { who: Who; start: number | null };
export type Plan = Record<JobId, Spot>;
export type Job = {
  id: JobId;
  name: string;
  /** Which part of the app it changes, everything, or nothing yet. */
  place: Place | "all" | "none";
  blocks: number;
  /** How many of the cities asked for it. */
  cities: number;
  about: string;
  after?: JobId[];
  /** Somebody has to make choices along the way, so an agent alone has to guess. */
  choices?: true;
};

export const BLOCKS = 5;
/** Days in a block. A block beside an agent takes both of somebody's days. */
export const DAYS = 2;
/** The other three look after the bikes that are already on the streets. */
export const PEOPLE = ["Ines", "Joss"];
/** The blocks in which bikes can stop unlocking. It takes one person for that block and the next. */
export const BREAKS = [2, 1, 3];
export const GOAL = 21;

export const PLACES: { id: Place; name: string }[] = [
  { id: "map", name: "Map" },
  { id: "ride", name: "Rides" },
  { id: "pay", name: "Payments" },
  { id: "text", name: "Messages" },
];

export const JOBS: Job[] = [
  { id: "record", name: "One ride record", place: "all", blocks: 1, cities: 0, about: "Each part of the app keeps its own notes about a ride. This moves them all to one record. Nobody asked for it, but four other jobs are built on it." },
  { id: "ask", name: "Ask about returns", place: "none", blocks: 1, cities: 0, about: "Somebody calls four cities and rides along, to find out what goes wrong when people bring a bike back." },
  { id: "returns", name: "Easier returns", place: "ride", blocks: 2, cities: 10, about: "“Make it easier to return a bike.” That's all it says. Nobody on the team knows what it should do.", after: ["record", "ask"] },
  { id: "pause", name: "Pause a ride", place: "ride", blocks: 2, cities: 3, about: "Riders could stop at a store and keep the bike. Does it lock? Who pays if it's gone? That gets settled while it's built.", after: ["record"], choices: true },
  { id: "group", name: "Group rides", place: "pay", blocks: 2, cities: 3, about: "One person pays for several bikes. What if one of them comes back late? That gets settled while it's built.", after: ["record"], choices: true },
  { id: "receipts", name: "Ride receipts", place: "pay", blocks: 1, cities: 4, about: "Email a receipt after each ride. You have an example, and it's easy to see if one is right.", after: ["record"] },
  { id: "night", name: "Night map", place: "map", blocks: 1, cities: 2, about: "Darker colors after sunset. The design is finished." },
  { id: "photos", name: "Station photos", place: "map", blocks: 1, cities: 2, about: "Show a photo when somebody taps a station. The photos are ready." },
  { id: "battery", name: "Battery alerts", place: "text", blocks: 1, cities: 2, about: "Text riders of electric bikes when 10% is left. The wording is agreed." },
  { id: "spanish", name: "Spanish texts", place: "text", blocks: 1, cities: 2, about: "Send every text in Spanish too. A translator has done the words." },
];
export const jobOf = (id: JobId) => JOBS.find((j) => j.id === id)!;
export const TOTAL = JOBS.reduce((n, j) => n + j.cities, 0);
const IDS = JOBS.map((j) => j.id);

const planned = (f: (j: Job) => Spot) => Object.fromEntries(JOBS.map((j) => [j.id, f(j)])) as Plan;
/** What the team would like to do: start everything now, and let agents do it. */
export const START = planned((j) => ({ who: j.id === "ask" ? "both" : "agent", start: j.id === "ask" ? null : 0 }));
export const EMPTY = planned((j) => ({ who: j.id === "ask" ? "both" : "agent", start: null }));
export const lastStart = (j: Job) => BLOCKS - j.blocks;

/** Why a finished job isn't right: built on the old records, nobody knew what it should do, or the agent guessed. */
export type Wrong = "old" | "vague" | "guess";
/** `person` is one of PEOPLE, and `day` counts from 0. Each task is one person for one day. */
export type Task = { day: number; person: number; job: JobId | "break"; does: "with" | "ask" | "read" | "untangle" | "break" };
/** One stretch of building, in blocks. Without `end`, two weeks weren't enough. `out` is the day after which it's finished, or sent back if it's wrong. */
export type Bar = { job: JobId; who: Who; start: number; end?: number; out?: number; wrong?: Wrong; redo?: true; clash?: true };
export type Run = {
  bars: Bar[];
  tasks: Task[];
  /** Work that's waiting for a person at the end of each block. */
  waiting: JobId[][];
  /** The block at the end of which riders got it, or a job was done. */
  done: Partial<Record<JobId, number>>;
  clashes: { block: number; jobs: [JobId, JobId]; fitted?: true }[];
  score: number;
};

const meets = (a: Job, b: Job) => a.place !== "none" && b.place !== "none" && (a.place === b.place || a.place === "all" || b.place === "all");

/** With `ideal`, nothing clashes or goes wrong. That's what you can see while you plan. */
export function run(plan: Plan, breakAt: number | null, ideal = false): Run {
  const bars: Bar[] = [], tasks: Task[] = [], waiting: JobId[][] = [], clashes: Run["clashes"] = [];
  const done: Run["done"] = {};
  /** Jobs that are being built, with how many blocks are left. */
  const going: { job: Job; left: number; bar: Bar }[] = [];
  const toRead: { job: Job; bar: Bar }[] = [], tangled: { job: JobId }[] = [];
  const queue: { id: JobId; at: number; redo?: true }[] = IDS.flatMap((id) => (plan[id].start === null ? [] : [{ id, at: plan[id].start! }]));
  const tried = new Set<JobId>();
  const isDone = (id: JobId, block: number) => done[id] !== undefined && done[id]! < block;

  for (let block = 0; block < BLOCKS; block++) {
    /** How many of this block's days each person still has. */
    const left = PEOPLE.map(() => DAYS);
    const whole = () => left.filter((n) => n === DAYS).length;
    const give = (task: Pick<Task, "job" | "does">, days: number) => {
      const person = left.findIndex((n) => n >= days);
      for (let d = 0; d < days; d++) tasks.push({ day: block * DAYS + DAYS - left[person]--, person, ...task });
      return tasks.at(-1)!.day + 1;
    };
    if (breakAt !== null && (block === breakAt || block === breakAt + 1)) give({ job: "break", does: "break" }, DAYS);

    // People finish what they're in the middle of, before anybody starts something new.
    const active: typeof going = [], stuck: JobId[] = [];
    const starting = queue.filter((q) => q.at <= block);
    const wants = [...going.map((g) => ({ g, q: undefined })), ...starting.map((q) => ({ g: undefined, q }))];
    for (const { g, q } of wants) {
      const id = g ? g.job.id : q!.id;
      const job = jobOf(id), who = plan[id].who;
      if (who === "both") {
        if (!whole()) {
          stuck.push(id);
          continue;
        }
        give({ job: id, does: id === "ask" ? "ask" : "with" }, DAYS);
      }
      if (g) {
        active.push(g);
        continue;
      }
      queue.splice(queue.indexOf(q!), 1);
      const lacks = job.after?.find((a) => !isDone(a, block));
      const wrong: Wrong | undefined = ideal ? undefined : lacks ? (job.after!.includes("ask") && !isDone("ask", block) ? "vague" : "old") : job.choices && who === "agent" && !tried.has(id) ? "guess" : undefined;
      tried.add(id);
      const bar: Bar = { job: id, who, start: block, ...(wrong && { wrong }), ...(q!.redo && { redo: true as const }) };
      bars.push(bar);
      const started = { job, left: job.blocks, bar };
      going.push(started);
      active.push(started);
    }

    // Two jobs in the same part of the app at the same time: somebody has to fit them together afterward.
    active.forEach((a, i) => active.slice(i + 1).forEach((b) => {
      if (ideal || !meets(a.job, b.job) || clashes.some((c) => c.jobs.includes(a.job.id) && c.jobs.includes(b.job.id))) return;
      clashes.push({ block, jobs: [a.job.id, b.job.id] });
      a.bar.clash = b.bar.clash = true;
    }));

    // Whoever is still free fits clashing work together, and reads what agents have finished.
    const spare = () => left.reduce((a, b) => a + b, 0);
    while (tangled.length && whole()) give({ job: tangled.shift()!.job, does: "untangle" }, DAYS);
    const back: Bar[] = [];
    for (const r of [...toRead]) {
      if (tangled.some((t) => t.job === r.job.id) || spare() < r.job.blocks) continue;
      toRead.splice(toRead.indexOf(r), 1);
      // One day to read a small job, two for a big one.
      const read = Array.from({ length: r.job.blocks }, () => give({ job: r.job.id, does: "read" }, 1));
      r.bar.out = Math.max(...read);
      if (r.bar.wrong) back.push(r.bar);
      else done[r.job.id] = block;
    }

    for (const g of active) {
      if (--g.left > 0) continue;
      going.splice(going.indexOf(g), 1);
      g.bar.end = block;
      const id = g.job.id;
      // The later one of a clashing pair has to be fitted in.
      for (const c of clashes) {
        const other = c.jobs.find((x) => x !== id)!;
        if (c.fitted || !c.jobs.includes(id) || bars.findLast((b) => b.job === other)!.end === undefined) continue;
        c.fitted = true;
        tangled.push({ job: id });
      }
      if (g.bar.who === "agent" || tangled.some((t) => t.job === id)) toRead.push({ job: g.job, bar: g.bar });
      else {
        g.bar.out = (block + 1) * DAYS;
        if (g.bar.wrong) back.push(g.bar);
        else done[id] = block;
      }
    }
    for (const b of back) queue.push({ id: b.job, at: block + 1, redo: true });
    waiting.push([...new Set([...stuck, ...tangled.map((t) => t.job), ...toRead.map((r) => r.job.id)])]);
  }
  return { bars, tasks, waiting, done, clashes, score: IDS.reduce((n, id) => n + (done[id] === undefined ? 0 : jobOf(id).cities), 0) };
}

export type Ending = "broad" | "deep" | "lucky" | "old" | "vague" | "pile" | "clash" | "guess" | "easy" | "few";
export function ending(plan: Plan, breakAt: number, r = run(plan, breakAt)): { kind: Ending; won: boolean } {
  const failed = (w: Wrong) => r.bars.some((b) => b.wrong === w && b.end !== undefined);
  if (r.score >= GOAL) {
    if (BREAKS.some((b) => run(plan, b).score < GOAL)) return { kind: "lucky", won: false };
    return { kind: (r.done.pause ?? r.done.group) !== undefined ? "deep" : "broad", won: true };
  }
  const kind: Ending =
    r.clashes.length > 3 ? "clash"
    : failed("vague") ? "vague"
    : failed("old") ? "old"
    : r.clashes.length ? "clash"
    : failed("guess") ? "guess"
    : (r.waiting.at(-1)?.length ?? 0) > 1 ? "pile"
    : plan.returns.start === null ? "easy"
    : "few";
  return { kind, won: false };
}
