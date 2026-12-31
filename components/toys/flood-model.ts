/**
 * "The PR flood" (CAP.2). A company that sells software to theaters gave its three engineering teams coding agents in October.
 * They send in three times as many code changes, and theaters get hardly more. The evidence is on a desk (desk-model.ts).
 * Here: the flow of changes month by month, what's in the evidence, which explanations hold up, and six months of a plan. All invented.
 */
import type { DeskDoc } from "./desk";

export const HOURS = 8;
export const ROOM = 6;
export const MONTHS = ["January", "February", "March", "April", "May", "June"];
/** The plan runs this long before Odile calls. */
export const PAUSE = 2;
export const BUDGET = 36000;
/** What Odile wants by June: things that theaters asked for in a month, releases that break something, and working days until a change is read. */
export const GOAL = { got: 65, broke: 4, wait: 3 };

/* ---------- The flow ---------- */

export type StartId = "free" | "two" | "same" | "off";
export type BeforeId = "none" | "hand" | "build";
export type ReadId = "now" | "four" | "ai" | "aiOnly";
export type Plan = { start: StartId; before: BeforeId; read: ReadId };
export const NO_CHANGE: Plan = { start: "free", before: "none", read: "now" };

/** What one team, or two, goes through in a month. */
export type Flow = {
  /** Changes sent in for the first time, and how often a person read one. */
  fresh: number; reads: number;
  /** Sent back to whoever made it, and accepted. */
  back: number; done: number;
  /** Waiting at the end of the month, and how many working days that takes to read. */
  line: number; wait: number;
  /** Releases that broke something, and finished things that theaters had asked for. */
  broke: number; got: number;
  bill: number;
};
const DAYS = 20;
const ASKED = 7 / 8; // the share of changes that somebody asked for, before agents and now
const PER_REQUEST = 4; // changes in one finished request
const REPAIR = 8; // changes it takes to put right a release that broke something

type Setup = { fresh: number; cap: number; /** Share of readings that end with the change being sent back. */ backs: number; price: number; /** Most changes that may be open. */ open?: number; /** Faulty changes that nobody reads. */ blind?: number; extra?: number };
function run(line: number, s: Setup): Flow {
  const most = s.cap * (1 - s.backs);
  const fresh = s.open === undefined ? s.fresh : Math.min(s.fresh, Math.max(0, most + s.open - line));
  const reads = Math.min(s.cap, (line + fresh) / (1 - s.backs));
  const done = reads * (1 - s.backs);
  const back = reads - done;
  const left = Math.max(0, line + fresh - done);
  // A second or third reading is where mistakes get through, because people only look at what's new.
  const broke = 0.006 * done + 0.025 * back + 0.15 * (s.blind ?? 0) * done;
  return { fresh, reads, back, done, line: left, wait: (left / s.cap) * DAYS, broke, got: Math.max(0, (done * ASKED - REPAIR * broke) / PER_REQUEST), bill: fresh * s.price + (s.extra ?? 0) };
}

/** Seats and Money together: twenty engineers, four of them readers. */
export function pair(line: number, p: Plan, ready: boolean): Flow {
  if (p.start === "off") return run(line, { fresh: 144, cap: 400, backs: 0.1, price: 0 });
  const building = p.before === "build" && !ready;
  const tried = p.before === "build" && ready;
  let fresh = 300, cap = 400, backs = 0.6;
  if (p.before === "hand") { fresh = 180; backs = 0.2; }
  if (tried) backs = 0.1;
  if (building) { fresh = 240; cap -= 160; }
  if (p.read === "four") { cap += 240; fresh *= 0.8; }
  const price = tried ? 150 : 100;
  if (tried) cap = Math.min(cap, 400); // what was already waiting has to be tried as well, and that takes time
  if (p.start === "same") {
    fresh = Math.min(fresh, 24000 / price);
    if (tried) cap = Math.min(cap, 24000 / price / (1 - backs)); // and money
  }
  const open = p.start === "two" ? 40 : undefined;
  if (p.read === "ai") return run(line, { fresh, cap: cap * 0.9, backs: backs * 0.6, price, open, extra: 6000 });
  if (p.read === "aiOnly") return { ...run(line, { fresh, cap: 4000, backs: 0, price, open, blind: backs * 0.6, extra: 6000 }), reads: 0 };
  return run(line, { fresh, cap, backs, price, open });
}
/** The Door team already tries every change, so only a limit or an AI that approves by itself makes a difference to it. */
export function door(p: Plan): Flow {
  if (p.start === "off") return run(0, { fresh: 72, cap: 200, backs: 0.1, price: 0 });
  const fresh = p.start === "same" ? 80 : 160;
  return p.read === "aiOnly" ? { ...run(0, { fresh, cap: 2000, backs: 0, price: 150, blind: 0.06 }), reads: 0 } : run(0, { fresh, cap: 200, backs: 0.1, price: 150 });
}

export type Month = { pair: Flow; door: Flow; got: number; broke: number; wait: number; bill: number };
const both = (p: Flow, d: Flow): Month => ({ pair: p, door: d, got: Math.round(p.got) + Math.round(d.got), broke: Math.round(p.broke + d.broke), wait: Math.round(p.wait), bill: Math.round(p.bill + d.bill) });
/** What was already waiting on the last day of December. */
export const LINE = 120;
export const SEPTEMBER = both(run(0, { fresh: 144, cap: 400, backs: 0.1, price: 0 }), door({ ...NO_CHANGE, start: "off" }));
export const DECEMBER: Month = (() => {
  const m = both(pair(0, NO_CHANGE, false), door(NO_CHANGE));
  const p = { ...m.pair, line: LINE, wait: (LINE / 400) * DAYS };
  return { ...m, pair: p, wait: Math.round(p.wait) };
})();
/** Changes sent in, counting each new try as another one. That's how the company counts. */
export const sent = (m: Month) => Math.round((m.pair.fresh + m.pair.back + m.door.fresh + m.door.back) / 10) * 10;

/** January to June, with one plan until the end of February and one after that. */
export function halfYear(first: Plan, then: Plan = first): Month[] {
  let line = LINE, built = 0;
  return MONTHS.map((_, i) => {
    const p = i < PAUSE ? first : then;
    const m = both(pair(line, p, built >= 2), door(p));
    built = p.before === "build" && p.start !== "off" ? built + 1 : 0;
    line = m.pair.line;
    return m;
  });
}
export const reached = (m: Month) => m.got >= GOAL.got && m.broke <= GOAL.broke && m.wait <= GOAL.wait;

/* ---------- The desk ---------- */

/** By team, in the order Door, Seats, Money. Seats and Money add up to the pair above. */
export const TEAMS = ["Door", "Seats", "Money"] as const;
export const BY_TEAM = { september: [14, 15, 14], december: [32, 10, 11], bill: [24000, 16000, 14000], first: [160, 150, 150], again: [20, 120, 120], broke: [1, 4, 3] };

export const DOCS: DeskDoc[] = [
  {
    id: "report", name: "Anders's report on AI", hours: 1, icon: "chart",
    findings: [
      { id: "triple", text: "The company sent in 720 changes in December. In September it was 240." },
      { id: "faster", text: "28 of the 30 engineers say that agents make them faster." },
      { id: "sendit", text: "An engineer on Money: “My agent says it works, so I send it in and start the next one.”" },
    ],
  },
  {
    id: "theaters", name: "What theaters got", hours: 1, icon: "flag",
    findings: [
      { id: "total", text: "Theaters got 53 things they'd asked for in December. In September they got 43." },
      { id: "byteam", text: "The Door team finished 32 things that theaters had asked for, up from 14. Seats and Money finished 21 between them, down from 29." },
    ],
  },
  {
    id: "bill", name: "Imre's bill, by team", hours: 1, icon: "money",
    findings: [
      { id: "most", text: "The Door team spends the most: $24,000 of the $54,000." },
      { id: "hour", text: "On Door, an agent works for about an hour before a change is sent in. On Seats and Money it's about 20 minutes." },
    ],
  },
  {
    id: "line", name: "The changes that are waiting", hours: 1, icon: "clock",
    findings: [
      { id: "six", text: "On Seats and Money, a change waits six days to be read. On Door, it waits about two hours." },
      { id: "same", text: "Every team has two readers, and on every team they get through nine or ten changes a day." },
      { id: "size", text: "Door's changes are as long as everybody else's." },
    ],
  },
  {
    id: "kinds", name: "What the 720 changes were", hours: 1, icon: "copies",
    findings: [
      { id: "again", text: "260 of the 720 are another try at a change that was sent back, and 240 of those are from Seats and Money." },
      { id: "nobody", text: "1 change in 8 is something that nobody had asked for. In September it was 1 in 8, too." },
    ],
  },
  {
    id: "broke", name: "The eight releases that broke something", hours: 1, icon: "warning",
    findings: [
      { id: "read", text: "Somebody had read and accepted every change in the eight releases that broke something." },
      { id: "third", text: "In 6 of the 8, the change was on its second or third try, and the reader had only looked at what was new." },
    ],
  },
  {
    id: "trial", name: "A week with an AI reviewer", hours: 1, icon: "agent",
    findings: [
      { id: "twenty", text: "Given 50 changes that people had sent back, the AI reviewer found what was wrong with 20 of them." },
      { id: "code", text: "The AI reviewer reads the code. It doesn't open the app." },
    ],
  },
  {
    id: "back", name: "Ten changes that were sent back", hours: 2, icon: "loop", after: ["kinds", "line", "broke"],
    findings: [
      { id: "eight", text: "In 8 of the 10, you'd have seen what was wrong if you'd tried the change once in the app." },
      { id: "two", text: "In 2 of the 10, you had to know something about theaters that wasn't written down." },
    ],
  },
  {
    id: "reader", name: "A day next to Sven, who reads for Seats", hours: 2, icon: "eye", after: ["line", "report"],
    findings: [
      { id: "first", text: "Sven is nearly always the first person to try a change: “They send me what the agent sent them.”" },
      { id: "half", text: "In September, Sven spent half of the day building things. Now it's all reading." },
    ],
  },
  {
    id: "door", name: "A visit to the Door team", hours: 2, icon: "door", after: ["theaters", "bill", "line"],
    findings: [
      { id: "practice", text: "Door's agents try each change in a practice theater, and it's only sent in once it works there." },
      { id: "ten", text: "1 in 10 of Door's changes is sent back. On Seats and Money it's 6 in 10." },
      { id: "summer", text: "Building the practice theater took Door two months last summer, and its readers had to help." },
    ],
  },
];

/* ---------- What you tell Odile ---------- */

export type VerdictId = "yes" | "no" | "some";
export const VERDICTS: Record<VerdictId, string> = {
  yes: "Yes. We make three times as many changes.",
  no: "No. It costs more than it gives us.",
  some: "For one team it is, and for two it isn't.",
};
export type CauseId = "slow" | "worse" | "extra" | "spend" | "untried" | "long";
export const CAUSES: Record<CauseId, string> = {
  slow: "There are too few people to read all the changes.",
  worse: "Agents write worse code than our engineers do.",
  extra: "Engineers make too many things that nobody asked for.",
  untried: "Nobody tries a change before it's sent to a reader.",
  spend: "Some engineers use their agents far too much.",
  long: "Agents write changes that are too long to read.",
};
export type Point = "working" | "one" | "two";
export const POINTS: Record<Point, string> = { working: "Shows whether AI is working", one: "Backs up my reason", two: "Backs up my reason, too" };
export type Proof = Record<Point, string | null>;
export type Case = { verdict: VerdictId | null; cause: CauseId | null; proof: Proof };
export const NO_CASE: Case = { verdict: null, cause: null, proof: { working: null, one: null, two: null } };
const BACKS = ["sendit", "eight", "first", "practice"];

/** Each wrong answer runs into something in the evidence. */
const AGAINST: Record<Exclude<VerdictId, "some"> | Exclude<CauseId, "untried">, string> = {
  yes: "“Three times as many changes, and theaters got 53 things last month. They got 43 before we spent anything on agents. Is that three times?”",
  no: "“Somebody told me that the Door team has never finished so much. Did you look at the teams one by one?”",
  slow: "“Door has two readers as well, and they don't read any faster. Why does nothing wait there?”",
  worse: "“All three teams use the same agents. Why do Door's changes hardly ever come back?”",
  extra: "“I've heard that too. But is it more than before? And does it explain why a change comes back three times?”",
  spend: "“The team that spends the most is Door. It also finishes the most, and nothing waits there.”",
  long: "“Are they longer than Door's? Door's get read in two hours.”",
};
const DOUBTS: Record<string, string> = {
  triple: "“That's how many changes we send in. I asked what we get for it.”",
  faster: "“They feel faster. What did theaters get?”",
  total: "“That's everybody together. Which team is it working for?”",
  most: "“That's what it costs. What do we get for it?”",
  six: "“So two teams are waiting and one isn't. Does that mean theaters got less from them?”",
  ten: "“That's how often changes come back. What did theaters get in the end?”",
};
const WEAK: Record<string, string> = {
  same: "“So it isn't the readers. What is it, then?”",
  ten: "“That's the difference between the teams. What does Door do that makes it so?”",
  hour: "“What does the agent do in that hour?”",
  again: "“Why do they need another try? What was wrong with the first one?”",
  six: "“That's what I've been told as well. Why does it take so long?”",
  third: "“That's how mistakes got past a reader. Why did it take three tries?”",
  code: "“So it would miss the same things. Which things are they?”",
  twenty: "“What was wrong with the other 30?”",
  read: "“So reading alone doesn't stop it. Why was there so much wrong with them?”",
  two: "“That's two of ten. What about the other eight?”",
  summer: "“That's how long it took. What does it do for them?”",
  half: "“That's a pity, and it's what the problem costs us. What causes it?”",
};
export type Answer = { point: "working" | "why"; says: string };
/** What Odile still doubts. Nothing, once both answers are right and backed up by what's on the board. */
export function doubts({ verdict, cause, proof }: Case, pins: string[]): Answer[] {
  const on = (p: Point) => (proof[p] && pins.includes(proof[p]!) ? proof[p]! : null);
  const out: Answer[] = [];
  const say = (point: Answer["point"], says: string) => out.push({ point, says });
  if (!verdict) say("working", "“I asked if it's working. You haven't said.”");
  else if (verdict !== "some") say("working", AGAINST[verdict]);
  else if (on("working") !== "byteam") say("working", on("working") ? (DOUBTS[on("working")!] ?? "“I don't see how that tells me whether it's working.”") : "“Which finding tells you that?”");

  const why = [on("one"), on("two")].filter((f): f is string => !!f);
  const weak = why.find((f) => !BACKS.includes(f));
  if (!cause) say("why", "“And why is everybody waiting? You haven't said.”");
  else if (cause !== "untried") say("why", AGAINST[cause]);
  else if (weak) say("why", WEAK[weak] ?? "“That's worth knowing. But how does it show that nobody tries them first?”");
  else if (new Set(why).size < 2) say("why", why.length ? "“That's one document. Is there something else that says the same?”" : "“It could be. What did you see that shows it?”");
  return out;
}

/* ---------- The plan ---------- */

type Option<T> = { id: T; text: string; note?: string; /** You only think of it once you've read one of these. */ after?: string[] };
export const START: Option<StartId>[] = [
  { id: "free", text: "As much as they like, as they do now" },
  { id: "two", text: "Seats and Money finish first: nobody there has more than two changes open", note: "Agents will often have nothing to do", after: ["line", "kinds", "reader"] },
  { id: "same", text: "Nobody at Footlight spends more than $1,200 a month on agents", note: "Imre's idea" },
  { id: "off", text: "No agents on any team, as it was in September", note: "Two of the readers' idea" },
];
export const BEFORE: Option<BeforeId>[] = [
  { id: "none", text: "Nothing new. The agent says that it works" },
  { id: "hand", text: "The engineer tries it in the app, every time", note: "Takes about an hour for each change" },
  { id: "build", text: "The agent tries it in a practice theater. Seats and Money each build one, as Door did", note: "Two months' work for four engineers, and the readers have to help", after: ["door"] },
];
export const READ: Option<ReadId>[] = [
  { id: "now", text: "Two people on each team, as they do now" },
  { id: "four", text: "Four people on each of Seats and Money", note: "Anders's idea. They'll have less time to build" },
  { id: "ai", text: "An AI reviewer reads it first, and then a person", note: "$6,000 a month" },
  { id: "aiOnly", text: "An AI reviewer reads it, and nobody else has to", note: "$6,000 a month" },
];
export const known = <T,>(list: Option<T>[], read: string[]) => list.filter((o) => !o.after || o.after.some((d) => read.includes(d)));

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
/** What each finished thing costs in agents, in dollars. */
export const each = (m: Month) => Math.round(m.bill / m.got / 10) * 10;

/** Odile's call at the end of February. */
export function call(plan: Plan): string {
  const m = halfYear(plan)[PAUSE - 1];
  const count = `Theaters got ${m.got} things in February.`;
  if (plan.start !== "off" && plan.before === "build")
    return `“${count} It was ${DECEMBER.got} before you started${m.got < DECEMBER.got ? ", so it's got worse" : ""}. Anders wants everybody to stop building and go back to normal work. The practice theaters will be ready on Monday. Do we go on?”`;
  const bad = [m.broke > DECEMBER.broke && `${m.broke} releases broke something`, m.wait > DECEMBER.wait && `a change now waits ${m.wait} days`].filter(Boolean).join(", and ");
  if (bad) return `“${count} But ${bad}. Do we go on?”`;
  if (m.got <= DECEMBER.got + 2) return `“${count} It was ${DECEMBER.got} in December${m.wait < DECEMBER.wait ? ", though I hear that nobody waits long anymore" : ""}. Do we go on?”`;
  return `“${count} It was ${DECEMBER.got} in December, so that's better. ${m.broke > GOAL.broke ? `But ${m.broke} releases broke something.` : `Only ${m.broke} releases broke something.`} Imre asks if it will stay like this. Do we go on?”`;
}

export type LessonId = "e21" | "e22" | "e23" | "e31" | "e33" | "j41" | "j42" | "j43" | "l12";
export const LESSONS: Record<LessonId, { href: string; name: string; for: string }> = {
  e21: { href: "/m/e2-team-workflows-that-work/01-same-ticket-twice", name: "E2.1", for: "which steps to take before a change is sent in" },
  e22: { href: "/m/e2-team-workflows-that-work/02-the-repo-is-the-interface", name: "E2.2", for: "a way for agents to find their own mistakes" },
  e23: { href: "/m/e2-team-workflows-that-work/03-task-fit-at-team-scale", name: "E2.3", for: "starting only as much as somebody will read" },
  e31: { href: "/m/e3-review-quality-and-security/01-when-pr-volume-triples", name: "E3.1", for: "looking at ten real changes, and what an AI reviewer can't do" },
  e33: { href: "/m/e3-review-quality-and-security/03-risk-classified-review-lanes", name: "E3.3", for: "what an AI reviewer may accept by itself" },
  j41: { href: "/m/j4-cost-and-impact/01-why-the-bill-rose-when-prices-fell", name: "J4.1", for: "asking what the biggest spenders got for the money" },
  j42: { href: "/m/j4-cost-and-impact/02-metrics-that-resist-gaming", name: "J4.2", for: "counting what customers get, and deciding beforehand what would change your mind" },
  j43: { href: "/m/j4-cost-and-impact/03-the-misleading-dashboard", name: "J4.3", for: "asking who is inside an average" },
  l12: { href: "/m/l1-leading-adoption/02-where-it-gets-stuck", name: "L1.2", for: "finding out why work piles up at one step" },
};
/** Where to go back to for an answer that Odile didn't accept. */
export function revisit(c: Case): LessonId[] {
  const out: LessonId[] = [];
  if (c.verdict !== "some") out.push(c.verdict === "yes" ? "j42" : "j43");
  const by: Record<CauseId, LessonId[]> = { slow: ["l12"], worse: ["e22"], extra: ["e31"], long: ["e33"], spend: ["j41"], untried: ["e31"] };
  return c.cause ? [...out, ...by[c.cause]] : out;
}

export type EndId = "build" | "hand" | "late" | "off" | "same" | "alone" | "aiFirst" | "readers" | "limit" | "nothing" | "ceiling";
export type End = { id: EndId; good: boolean; title: string; text: string; cost: string; months: Month[]; revisit: LessonId[] };

/** June, after one plan until the end of February and one after that. */
export function ending(first: Plan, then: Plan = first): End {
  const months = halfYear(first, then);
  const june = months[5], feb = months[PAUSE - 1];
  const good = reached(june);
  const end = (id: EndId, title: string, text: string, cost: string, revisit: LessonId[] = []): End => ({ id, good, title, text, cost, months, revisit });
  const changed = first.start !== then.start || first.before !== then.before || first.read !== then.read;
  const dropped = first.start !== "off" && first.before === "build" && then.before !== "build";
  const late = dropped ? " You also stopped building the practice theaters a few days before they were ready, so two months of work are lost." : "";
  const over = `The bill is ${usd(june.bill)} a month`;

  if (then.start === "off")
    return end("off", "It's quiet again, and theaters get less",
      `Nobody waits, and ${june.broke} releases a month break something, as in September. Theaters also get ${june.got} things a month, as in September. Most of the difference is the Door team, which had been finishing 32 by itself.`,
      `You've saved the whole bill, and you've stopped the one team where it was working.${late}`, ["j43"]);
  if (then.start === "same")
    return end("same", "The limit hit the team that was doing well",
      `Door's agents spend more because they try each change before they send it in. With $1,200 each, that team starts half as many. ${then.before === "none" ? "On Seats and Money the limit changed little, because their changes were cheap to start and expensive to read." : "Seats and Money do better now, but it doesn't make up for what Door lost."}`,
      `${over}. Theaters get ${june.got} things, and it was ${DECEMBER.got} before.${late}`, ["j41"]);
  if (then.read === "aiOnly")
    return end("alone", "Nothing waits, and theaters find the mistakes",
      `The line was gone in a week. But the AI reviewer reads the code and doesn't open the app, so it missed more than half of what was wrong. One Friday, a theater in Ohio sold row K twice. ${june.broke} releases broke something in June.`,
      `Engineers spend much of their time putting things right, so theaters get ${june.got} things a month.${late}`, ["e33", "e31"]);
  if (good) {
    const helper = then.read === "ai" ? " The AI reviewer is $6,000 of that, and it finds little, because most mistakes are gone before it looks." : then.read === "four" ? " Eight people read now, and four would be enough." : "";
    const lost = changed ? ` You lost January and February to the first plan.${late}` : "";
    if (then.before === "build")
      return end("build", "Two hard months, and then it works",
        `Agents on Seats and Money find most of their own mistakes now, so 1 change in 10 comes back and not 6. Each one is read about once. Theaters get ${june.got} things a month, and somebody reads a change on the day it's sent in.`,
        `${over}, about ${(june.bill / BUDGET).toFixed(1)} times what Imre planned, because agents that try things run for longer. Each finished thing costs ${usd(each(june))}, though, and in December it was ${usd(each(DECEMBER))}. ${feb.got < DECEMBER.got && !changed ? `In January and February, theaters got only ${feb.got} things a month, and Odile had to explain that to them.` : "And it took two months of building, with nothing to show for it."}${helper}${lost}`);
    return end("hand", "Fewer changes, and they work",
      `Engineers on Seats and Money try everything themselves, so 2 changes in 10 come back and not 6. ${changed ? "The old line went quickly" : "The old line was gone by the end of January"}, and theaters get ${june.got} things a month.`,
      `Those two teams start 180 changes a month, and it was 300. Their engineers spend an hour trying each one, and some of them say that it's the dullest part of the day. It can't grow much from here, unless you hire people or build something that does the trying.${` ${over}, and Imre had planned ${usd(BUDGET)}.`}${helper}${lost}`);
  }
  if (then.before === "build")
    return end("late", first.before === "build" ? "The new changes are good, and they're at the back of the line" : "It's working, but it isn't finished",
      june.wait > GOAL.wait
        ? `Since the practice theaters were ready, hardly anything comes back. But while they were being built, Seats and Money went on sending in changes that nobody had tried, and the readers had less time. In June a change still waits ${june.wait} days.`
        : `Hardly anything comes back now, but ${june.broke} releases still broke something in June, because the readers are working through what had piled up.`,
      `Theaters get ${june.got} things a month, so you're nearly there. It would have been quicker to stop the line from growing while you built. ${over}.`, ["e23"]);
  if (then.before === "hand")
    return end("ceiling", "Good changes, and too few of them",
      `Little comes back, and nobody waits. But engineers spend an hour trying each change, and ${then.read === "four" ? "four more of them have been asked to read. There isn't enough to read for eight people, and nobody is building" : "that leaves less time to start new ones"}.`,
      `Theaters get ${june.got} things a month. Odile had asked for ${GOAL.got}.${late}`, ["l12"]);
  if (then.read === "four")
    return end("readers", "More people read the same changes twice",
      `The line ${june.wait > GOAL.wait ? "is getting shorter" : "is nearly gone"}, and at first that looked like success. But 6 changes in 10 still come back. With more people reading, more second and third tries get through, and ${june.broke} releases broke something in June.`,
      `Eight people now find mistakes that the engineers could have seen by trying their own change. Theaters get ${june.got} things a month.${late}`, ["l12", "e21"]);
  if (then.read === "ai")
    return end("aiFirst", "It helps, and it isn't enough",
      `The AI reviewer finds 4 in 10 of the mistakes before a person has to, and theaters get ${june.got} things a month. But it doesn't open the app, so the rest still reach the readers, and they have its comments to answer as well. ${june.wait > GOAL.wait ? `The line grows more slowly than before, and a change waits ${june.wait} days.` : `${june.broke} releases still broke something in June.`}`,
      `${over}. The AI reviewer does some of the reading. Nobody has asked why there's so much wrong with the changes.${late}`, ["e31", "e22"]);
  if (then.start === "two")
    return end("limit", "The line is gone, and not much else has changed",
      `A change is read within two days now, because engineers start fewer. But 6 in 10 still come back, so the readers do as much for as little. Theaters get ${june.got} things a month, and ${june.broke} releases broke something in June.`,
      `${over}, which Imre likes. You've made the waiting shorter and left the reason for it alone.${late}`, ["e21", "e22"]);
  return end("nothing", "The line keeps growing",
    `Seats and Money send in more than their readers can read, and 6 changes in 10 come back to be read again. In June a change waits ${june.wait} working days. Some engineers have forgotten what theirs were for.`,
    `Theaters get ${june.got} things a month, and ${june.broke} releases broke something. ${over}.${late}`, ["l12", "e23"]);
}

/* ---------- Further down the lesson ---------- */

/** How often readers read, to finish ten changes, when `back` in ten readings end with the change being sent back. */
export const readsForTen = (back: number) => Math.round(100 / (10 - back));
/** On Seats and Money, four readers can read 400 times a month, and 300 new changes are sent in. */
export const CAN_READ_FOR_TEN = 13;
