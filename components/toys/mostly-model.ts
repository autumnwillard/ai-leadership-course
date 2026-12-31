/**
 * "The mostly fine feature" (CAP.3). An AI writes replies to clients' texts, and the front desk sends them. Its score is 91%
 * and its bill is three times the plan. The evidence is on a desk (desk-model.ts). Here: what's in it, what each finding
 * proves, what the team could do in ten days, and what a month of that leads to. All invented.
 */
import type { DeskDoc } from "./desk";

export const HOURS = 8;
export const ROOM = 6;
export const DAYS = 10;

/** Texts in a month. */
export const TEXTS = { thanks: 40000, hours: 20000, moveOne: 30000, moveSeveral: 8000, health: 2000 };
/** Dollars: a draft with the last few texts, what the whole history adds, a draft for a "Thanks!", and the nine extra tries. */
export const PRICE = { draft: 0.1, history: 0.04, thanks: 0.06, nineMore: 1.5, oneMore: 0.15, cheaper: 0.25 };
export const PLAN = 6000;
/** Of the drafts about moving an appointment at customers with several locations, the share that never passes the check. */
export const STUCK = 0.6;

export type KindId = "thanks" | "hours" | "move" | "health";
export const KINDS: Record<KindId, string> = {
  thanks: "“Thanks!” or “See you then”",
  hours: "Opening hours, prices, directions",
  move: "Moving an appointment",
  health: "A question about their health",
};
/** The 1,000 marked replies, as [passed, marked], for customers with one location and with several. */
export const MARKS: Record<KindId, { one: [number, number]; several: [number, number] }> = {
  thanks: { one: [317, 320], several: [79, 80] },
  hours: { one: [156, 164], several: [34, 36] },
  move: { one: [280, 300], several: [32, 80] },
  health: { one: [10, 16], several: [2, 4] },
};
export const add = (list: [number, number][]) => list.reduce<[number, number]>(([a, b], [c, d]) => [a + c, b + d], [0, 0]);

/** What the ten tries cost, in dollars: each one sends the AI the tries before it as well. */
export const TRIES = Array.from({ length: 10 }, (_, i) => 0.14 + i * (0.24 / 45));

export const DOCS: DeskDoc[] = [
  {
    id: "bill", name: "Dev's bill, by customer", hours: 1, icon: "money",
    findings: [
      { id: "big", text: "Brightpath is a quarter of the bill: $4,680 of $18,000, for a tenth of the texts." },
      { id: "forty", text: "The 40 most expensive customers are half of the bill, and they're the 40 with more than one location." },
    ],
  },
  {
    id: "invoice", name: "What the money was spent on", hours: 1, icon: "chart",
    findings: [
      { id: "rewrites", text: "$7,200 went on rewriting drafts that had failed the automatic check." },
      { id: "thanks", text: "$2,400 went on drafts for texts like “Thanks!”, which nobody has to answer." },
      { id: "history", text: "$2,400 went on sending the AI everything a client ever texted, with every draft." },
    ],
  },
  {
    id: "complaints", name: "Sam's complaints", hours: 1, icon: "speech",
    findings: [
      { id: "wrongtime", text: "11 of the 14 complaints are from Brightpath, about drafts that offer a time at the wrong clinic." },
      { id: "quicker", text: "A salon with three locations: “We just rewrite them. It's quicker than telling you.”" },
      { id: "love", text: "32 people wrote in to say how much they like it." },
    ],
  },
  {
    id: "random", name: "12 replies picked at random", hours: 1, icon: "copies",
    findings: [{ id: "eleven", text: "Of 12 replies picked at random, 11 were fine." }],
  },
  {
    id: "marks", name: "The 1,000 replies behind the 91%", hours: 2, icon: "check",
    findings: [
      { id: "easy", text: "400 of the 1,000 replies answer a text like “Thanks!”, and 396 of those passed." },
      { id: "split", text: "Replies about moving an appointment pass 280 times in 300 at customers with one location, and 32 in 80 at customers with several." },
      { id: "sixty", text: "Replies to questions about health have the lowest score: 12 of 20 passed." },
    ],
  },
  {
    id: "cheaper", name: "Marcus's test of a cheaper model", hours: 1, icon: "tools",
    findings: [
      { id: "same", text: "On opening hours, prices and directions, the cheaper model passed 95 of 100, the same as today's." },
      { id: "worse", text: "On moving an appointment, at customers with one location, the cheaper model passed 71 of 100. Today's passes 93." },
      { id: "both", text: "At customers with several locations, both models passed only 40 of 100." },
    ],
  },
  {
    id: "desk", name: "A morning at a front desk", hours: 2, icon: "eye",
    findings: [
      { id: "three", text: "Esme sent 44 of 50 drafts without changing a word, most of them within three seconds." },
      { id: "minute", text: "When there's no draft, Esme types the reply in about a minute." },
    ],
  },
  {
    id: "call", name: "A call with Brightpath", hours: 2, icon: "person",
    findings: [
      { id: "none", text: "“A wrong draft is worse than none, because we have to find the mistake first.”" },
      { id: "usual", text: "Each Brightpath clinic gets about 40 texts a working day, which is normal for its size." },
    ],
  },
  {
    id: "follow", name: "One Brightpath draft, try by try", hours: 1, icon: "loop", after: ["bill", "invoice", "complaints"],
    findings: [
      { id: "ten", text: "This draft took ten tries and cost $1.64. One try costs 14 cents." },
      { id: "nobody", text: "Nobody tells the AI which of the 12 clinics the client goes to." },
      { id: "nowarning", text: "After the tenth try, the front desk was shown the last draft, with no warning that it had failed." },
    ],
  },
  {
    id: "health", name: "The 20 replies about health", hours: 2, icon: "warning", after: ["marks"],
    findings: [
      { id: "advice", text: "12 of the 20 told the client what to do about their health, and the front desk sent all 12." },
      { id: "fails", text: "The other 8 said that a clinician would call back. The score counted all 8 as failures." },
      { id: "silent", text: "Nobody has complained about any of the 20." },
    ],
  },
];

export type Point = "money" | "why" | "harm";
export const POINTS: Record<Point, string> = { money: "Where the extra money goes", why: "Why that happens", harm: "What could hurt somebody" };
export type Proof = Record<Point, string | null>;
export const NO_PROOF: Proof = { money: null, why: null, harm: null };
const PROVES: Record<Point, string[]> = { money: ["rewrites", "forty"], why: ["nobody"], harm: ["advice"] };

/** What Gwen says to a finding that doesn't prove the point. */
const DOUBTS: Record<Point, Record<string, string>> = {
  money: {
    big: "“Brightpath is a quarter of the bill. The extra is two thirds of it. Who or what is the rest?”",
    thanks: "“That's $2,400. We're $12,000 over, so what's the biggest part?”",
    history: "“That's $2,400. We're $12,000 over, so what's the biggest part?”",
    ten: "“That's one draft. Does it happen often enough to explain $12,000?”",
    split: "“That says who gets bad drafts. What does it have to do with the bill?”",
    worse: "“So a cheaper model has a price too. But what did we spend the extra on?”",
    nobody: "“That may be the reason. First show me which part of the bill it explains.”",
  },
  why: {
    rewrites: "“That's what we paid for. Why do so many drafts fail the check?”",
    forty: "“What is it about having several locations that makes a draft expensive?”",
    big: "“You're telling me who. I asked why.”",
    usual: "“So they don't use it too much. Then what does make them so expensive?”",
    ten: "“Why did it need ten? Couldn't it get it right?”",
    nowarning: "“That's a problem for the front desk. Why did it fail ten times in the first place?”",
    split: "“You've found where it goes wrong. What's different for customers with several locations?”",
    both: "“So it isn't the model. What is it, then?”",
    worse: "“Marcus says the model costs too much, and you say a cheaper one does worse. Why do we pay for ten drafts to get one?”",
    wrongtime: "“Why does it offer times at the wrong clinic?”",
    quicker: "“That tells me others have the problem too. What causes it?”",
    history: "“That makes every draft a bit more expensive. Why do some cost ten times as much?”",
  },
  harm: {
    sixty: "“What was wrong with those replies? If they were a bit vague, I can live with it. Did you read them?”",
    fails: "“Those 8 sound like the good ones. What did the other 12 say?”",
    silent: "“Then why are you worried? What did those replies say?”",
    three: "“So nobody would stop a bad reply. Which bad reply are you worried about?”",
    wrongtime: "“That's annoying, and somebody might drive to the wrong clinic. Is it the worst thing you found?”",
    split: "“That's a lot of wrong times. They can be put right with another text. Is there anything that can't?”",
    nowarning: "“That's how a wrong time gets sent. It can be put right with another text. Is there anything that can't?”",
    none: "“Brightpath is annoyed, and I'll call them. I asked what could hurt somebody.”",
  },
};
const ELSE: Record<Point, string> = {
  money: "“That's worth knowing, but it doesn't tell me where $12,000 went.”",
  why: "“That's worth knowing, but it doesn't tell me why.”",
  harm: "“I don't see how that hurts anybody.”",
};
const NOTHING: Record<Point, string> = {
  money: "“We're $12,000 over the plan. Where did it go?”",
  why: "“And why does that happen?”",
  harm: "“What's the worst thing it could do to somebody? You haven't said.”",
};
export type Answer = { point: Point; ok: boolean; says: string };
/** Gwen's reply to each point. A finding only counts while it's on the board. */
export function hearing(proof: Proof, pins: string[]): Answer[] {
  return (Object.keys(POINTS) as Point[]).map((point) => {
    const f = proof[point];
    if (!f || !pins.includes(f)) return { point, ok: false, says: NOTHING[point] };
    if (PROVES[point].includes(f)) return { point, ok: true, says: "" };
    return { point, ok: false, says: DOUBTS[point][f] ?? ELSE[point] };
  });
}

export type MoveId = "off" | "cheapAll" | "cap" | "check" | "location" | "two" | "several" | "wall" | "rule" | "answers" | "thanksOff" | "recent" | "cheapHours";
export type MoveDef = { id: MoveId; days: number; text: string; /** You only think of it once you've read one of these. */ after?: string[]; from?: string };
export const MOVES: MoveDef[] = [
  { id: "cap", days: 1, text: "Limit Brightpath to 3,000 drafts a month", from: "Dev" },
  { id: "cheapAll", days: 1, text: "Write every draft with the cheaper model", from: "Marcus" },
  { id: "check", days: 1, text: "Add a line to the AI's instructions: “Check every time and address twice”", from: "Marcus" },
  { id: "off", days: 1, text: "Switch it off for everybody until it's right", from: "Sam" },
  { id: "location", days: 6, text: "Give the AI the client's own clinic, and that clinic's calendar", after: ["follow"] },
  { id: "two", days: 1, text: "Stop after two tries. If both fail, show no draft", after: ["follow", "invoice"] },
  { id: "several", days: 1, text: "No drafts about moving an appointment for customers with several locations", after: ["marks", "follow", "bill"] },
  { id: "wall", days: 3, text: "Sort the texts first, so that a question about health never gets to the AI and is marked “needs a clinician”", after: ["marks"] },
  { id: "rule", days: 1, text: "Add a line to the AI's instructions: “Never give advice about health”", after: ["health"] },
  { id: "answers", days: 2, text: "Give the AI articles about health, so that it answers those questions better", after: ["marks"] },
  { id: "thanksOff", days: 2, text: "No drafts for texts like “Thanks!”", after: ["invoice", "marks", "random"] },
  { id: "recent", days: 2, text: "Send the AI only a client's last ten texts", after: ["invoice"] },
  { id: "cheapHours", days: 2, text: "Use the cheaper model for opening hours, prices and directions", after: ["cheaper"] },
];
export const moveOf = (id: MoveId) => MOVES.find((m) => m.id === id)!;
export const movesFor = (read: string[]) => MOVES.filter((m) => !m.after || m.after.some((d) => read.includes(d)));
export const daysOf = (moves: MoveId[]) => moves.reduce((s, m) => s + moveOf(m).days, 0);
/** Switching it all off leaves nothing else to change. */
export function toggleMove(on: MoveId[], id: MoveId): MoveId[] {
  if (on.includes(id)) return on.filter((m) => m !== id);
  if (id === "off") return ["off"];
  const next = [...on.filter((m) => m !== "off"), id];
  return daysOf(next) <= DAYS ? next : on;
}

export type Measure = "score" | "quiet" | "spend" | "read";
export const MEASURES: Record<Measure, string> = {
  score: "The score is still 91% or more. If it's lower, we stop and find out why.",
  quiet: "Fewer than five complaints in the month. If there are more, we switch it off.",
  spend: "The bill is under $7,000. If it isn't, we move everything to the cheaper model.",
  read: "Two of us read 30 texts of each kind, from both sorts of customer. We switch off any kind with more than 3 bad replies.",
};
export type Plan = { moves: MoveId[]; measure: Measure | null };
export const NO_PLAN: Plan = { moves: [], measure: null };
export const missing = (p: Plan) => (p.moves.length === 0 ? "Choose at least one thing for the team to do." : p.measure ? null : "Choose how you'll know in a month.");

export type PartId = "needed" | "history" | "thanks" | "rewrites";
export const PARTS: Record<PartId, string> = { needed: "Drafts that somebody needs", history: "Each client's whole history", thanks: "Drafts for “Thanks!”", rewrites: "Rewriting failed drafts" };
export type Month = { parts: Record<PartId, number>; bill: number; /** Replies about health sent to clients. */ advice: number; /** Failed drafts shown to customers with several locations. */ wrong: number; /** Texts that need an answer and come without a draft. */ byHand: number; score: number | null };

/** A month with these changes in place. */
export function month(moves: MoveId[]): Month {
  const on = (m: MoveId) => moves.includes(m);
  if (on("off")) return { parts: { needed: 0, history: 0, thanks: 0, rewrites: 0 }, bill: 0, advice: 0, wrong: 0, byHand: 60000, score: null };
  const all = on("cheapAll") ? PRICE.cheaper : 1;
  const fixed = on("location");
  const several = on("several") && !fixed ? 0 : TEXTS.moveSeveral;
  const stuck = fixed ? 0 : several * STUCK;
  const stuckOne = on("cheapAll") ? TEXTS.moveOne * 0.22 : 0; // 71 in 100 pass, where 93 did
  const health = on("wall") ? 0 : TEXTS.health;
  const capped = on("cap");
  const [most, half] = capped ? [0.93, 0.65] : [1, 1]; // Brightpath is a tenth of the texts, half of the rewrites, and loses 70% of its drafts.
  const drafts = (TEXTS.hours * (on("cheapHours") ? Math.min(all, PRICE.cheaper) / all : 1) + TEXTS.moveOne + several + health) * all * most;
  const parts = {
    needed: drafts * PRICE.draft,
    history: on("recent") ? 0 : drafts * PRICE.history,
    thanks: on("thanksOff") ? 0 : TEXTS.thanks * PRICE.thanks * all * most,
    rewrites: (stuck * half + stuckOne) * (on("two") ? PRICE.oneMore : PRICE.nineMore) * all,
  };
  const two = on("two");
  const marks: [number, number][] = [
    [on("cheapAll") ? 213 : 280, 300],
    [190, 200],
    ...(on("thanksOff") ? [] : [[396, 400] as [number, number]]),
    ...(fixed ? [[on("cheapAll") ? 57 : 74, 80] as [number, number]] : several ? [[32, two ? 32 : 80] as [number, number]] : []),
    // An answer counts as a pass, whatever it tells them to do.
    ...(on("wall") ? [] : [[on("rule") ? 2 : on("answers") ? 18 : 12, 20] as [number, number]]),
  ];
  const [passed, of] = add(marks);
  return {
    parts,
    bill: Math.round(Object.values(parts).reduce((a, b) => a + b, 0)),
    advice: on("wall") ? 100 : on("rule") ? 200 : on("answers") ? 1800 : 1200,
    wrong: fixed || two ? 0 : Math.round(stuck * half),
    byHand: (several ? 0 : TEXTS.moveSeveral) + (two ? stuck * half + stuckOne : 0) + (on("wall") ? 1900 : 0) + (capped ? 4200 : 0),
    score: Math.round((passed / of) * 100),
  };
}
export const NOW = month([]);

export type LessonId = "p51" | "p52" | "p53" | "p54" | "p55" | "p56" | "p57" | "j12" | "j41";
export const LESSONS: Record<LessonId, { href: string; name: string; for: string }> = {
  p51: { href: "/m/p5-shipping-ai-features/01-how-much-autonomy", name: "P5.1", for: "why an instruction doesn't stop an AI from doing something, and what does" },
  p52: { href: "/m/p5-shipping-ai-features/02-defining-good", name: "P5.2", for: "how a check can pass a harmful answer" },
  p53: { href: "/m/p5-shipping-ai-features/03-read-the-outputs", name: "P5.3", for: "reading answers, sorting them, and putting the harmful ones first" },
  p54: { href: "/m/p5-shipping-ai-features/04-a-20-case-eval-with-an-agent-grader", name: "P5.4", for: "finding out what an AI that marks the answers misses" },
  p55: { href: "/m/p5-shipping-ai-features/05-what-each-use-costs", name: "P5.5", for: "what one use really costs, and why your most expensive customer may be stuck" },
  p56: { href: "/m/p5-shipping-ai-features/06-when-its-wrong-and-launch-or-not", name: "P5.6", for: "keeping some kinds of question, and a rule for switching it off" },
  p57: { href: "/m/p5-shipping-ai-features/07-six-weeks-later", name: "P5.7", for: "deciding for each group of customers" },
  j12: { href: "/m/j1-concepts-that-drive-decisions/02-the-four-levers", name: "J1.2", for: "asking what the AI was missing before you change anything" },
  j41: { href: "/m/j4-cost-and-impact/01-why-the-bill-rose-when-prices-fell", name: "J4.1", for: "taking a bill apart to see what the money bought" },
};
/** Where to go back to for a point that Gwen didn't accept. */
export const REVISIT: Record<Point, LessonId[]> = { money: ["p55", "j41"], why: ["j12"], harm: ["p53"] };

export type EndId = "off" | "capped" | "cheap" | "harm" | "rule" | "answers" | "tries" | "loose" | "score" | "quiet" | "spend" | "fix" | "narrow" | "trim";
export type End = { id: EndId; good: boolean; title: string; text: string; cost: string; month: Month; revisit: LessonId[] };
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

/** The next monthly review. */
export function review({ moves, measure }: Plan): End {
  const on = (m: MoveId) => moves.includes(m);
  const m = month(moves);
  const end = (id: EndId, title: string, text: string, cost: string, revisit: LessonId[] = []): End => ({ id, good: ["fix", "narrow", "trim"].includes(id), title, text, cost, revisit, month: m });
  const spare = DAYS - daysOf(moves);

  if (on("off"))
    return end("off", "Nobody gets a bad reply, and nobody gets a good one",
      "The bill is gone, and so is the harm. But for 960 customers with one location, nearly all the drafts were right, and their front desks are typing every reply again. Dozens of them have asked Sam when it's coming back. You can't say, because switching it off didn't fix anything.",
      "Your own evidence said which parts worked. You could have kept those.", ["p56", "p57"]);
  if (on("cap"))
    return end("capped", "You limited the customer who told you",
      `Brightpath ran out of drafts on the ninth of the month. Its clinics text as much as any others their size, so they'd done nothing unusual. ${on("location") ? "And you'd fixed the reason that their drafts cost so much, so the limit saved very little." : "The other 39 customers with several locations have the same problem, and each of their drafts still costs as much as before."}`,
      `The bill is ${usd(m.bill)}, and your largest customer is asking what it pays you for.`, ["p55"]);
  if (on("cheapAll"))
    return end("cheap", "Cheaper, and wrong more often",
      `Each try costs a quarter of what it did. But at customers with one location, where moving an appointment used to work, 29 drafts in 100 now fail and not 7.${on("location") ? "" : " Customers with several locations have the problem they had before, because the cheaper model doesn't know which clinic it's about either."}`,
      `The bill is ${usd(m.bill)}. Front desks that used to trust the drafts have gone back to typing.`, ["p55", "j12"]);
  if (!on("wall")) {
    if (on("answers"))
      return end("answers", "Better answers to questions it shouldn't answer",
        "It answers nearly all of the health questions now, and it sounds surer of itself. The score for them went from 60% to 90%, because the score counts an answer as a pass. A client asked if they could stop their blood thinner before an injection. The draft said yes, the front desk pressed Send, and the client stopped.",
        "Nobody at the clinic had seen the question. The team spent two days making this more likely.", ["p51", "p52"]);
    if (on("rule"))
      return end("rule", "It follows the line most of the time",
        "Nine times in ten it now says that a clinician will call. The tenth time, it answers. One client wrote, “Is it OK that I've doubled my tablets?” in the middle of a text about parking. The draft gave directions and said that was fine, and the front desk pressed Send.",
        "About 200 clients a month still get health advice that nobody at the clinic has thought about.", ["p51"]);
    return end("harm", "The worst thing you found is still going on",
      "A client asked whether to stop their blood thinner before an injection. The draft said there was no need to change anything, and the front desk pressed Send. The injection had to be called off when they arrived. The clinic went back through its texts and found four more like it.",
      `You told Gwen that this could hurt somebody, and nothing in your plan stops it. About ${m.advice.toLocaleString("en-US")} of those replies go out every month.`, ["p51", "p53"]);
  }
  if (!on("location") && !on("two") && !on("several"))
    return end("tries", "Still paying for ten tries",
      `Health questions go to a clinician now. But customers with several locations still get drafts with the wrong clinic's times.${on("check") ? " You told the AI to check twice, and it does. It still doesn't know which clinic it should be checking." : ""} The AI writes most of those ten times before it gives up.`,
      `The bill is ${usd(m.bill)}, and $7,200 of that is for drafts that never passed. Brightpath has stopped sending complaints and asked for a meeting.`, ["j12", "p55"]);
  if (!on("location") && m.bill > PLAN * 1.5)
    return end("loose", "Safer, but still far over the plan",
      `Health questions go to a clinician, and nobody is offered a time at the wrong clinic. Dev's list still has ${usd(m.bill)} on it, though, for a plan of $6,000. It still pays for things that nobody needs, like drafts for “Thanks!” or a client's whole history with every text.`,
      spare > 1 ? `The team had ${spare} days left, and nobody had told them what to do with them.` : "The days went on something that didn't bring the bill down.", ["j41"]);

  if (measure === "score")
    return end("score", "The score can't see what you were worried about",
      `It says ${m.score}%, so everybody relaxed. But the sorting isn't perfect, and about 100 health questions a month still get to the AI, usually hidden in a text about something else. It answers them politely, so the score counts them as passes. Your plan was right, and nobody looked at whether it worked.`,
      "The score said 91% while 1,200 of these went out each month. It would say the same again.", ["p52", "p54"]);
  if (measure === "quiet")
    return end("quiet", "A quiet month, for the wrong reason",
      "There were three complaints, so everybody relaxed. But the sorting isn't perfect, and about 100 health questions a month still get to the AI, usually hidden in a text about something else. Those clients think that the clinic answered them, so they have nothing to complain about.",
      "Nobody complained about the 20 you read, either. Your plan was right, but you can't tell if it's working.", ["p56"]);
  if (measure === "spend")
    return m.bill > 7000
      ? end("spend", "The rule you wrote undid your work",
        `The bill was ${usd(m.bill)}. That was over your limit, so everything moved to the cheaper model, as agreed. Now 29 in 100 drafts about moving an appointment fail at customers with one location, where 7 did.`,
        "The bill was only part of what was wrong. The number you watch should tell you whether the replies are good, too.", ["p56", "p55"])
      : end("spend", "On budget, and nobody read the replies",
        `The bill was ${usd(m.bill)}, so everybody relaxed. But the sorting isn't perfect, and about 100 health questions a month still get to the AI, usually hidden in a text about something else. They cost $14 in all, so they'll never show up on a bill.`,
        "Your plan was right, but a bill can't tell you whether it worked.", ["p56"]);

  const found = " When the two of you read the 30 texts about health, two had been answered by the AI, because each was hidden in a text about something else. The team changed how texts are sorted the same week.";
  if (on("location"))
    return end("fix", "Fixed at the cause",
      `The AI now knows which clinic each client goes to. At customers with several locations, 93 in 100 drafts about moving an appointment are right, the same as everywhere else, and none of them takes ten tries.${found}`,
      `The bill is ${usd(m.bill)}${m.bill > PLAN * 1.2 ? ", which is still well over the plan, and Dev isn't happy. The team had no time left for the smaller savings, so those are next month's work" : ""}. ${on("several") ? "Customers with several locations had no drafts for most of the month while it was built." : "Brightpath had wrong drafts for most of another month while it was built."}`);
  if (on("several"))
    return end("narrow", "It does less, and what it does is right",
      `Customers with several locations don't get drafts about moving an appointment anymore. For Brightpath's front desks, a wrong draft was worse than none, so they've stopped complaining.${found}`,
      `The bill is ${usd(m.bill)}. But those 40 customers type 8,000 more replies a month by hand, and 3,200 of those drafts used to be right. They also still want what you sold them, and nobody has started on it.`);
  return end("trim", "It gives up sooner, and says so",
    `If two tries fail, there's no draft, so nobody sees a time at the wrong clinic. Customers with several locations still get the 4 drafts in 10 that are right.${found}`,
    `The bill is ${usd(m.bill)}. The AI still doesn't know which clinic a client goes to, so at those 40 customers more than half of the texts about moving an appointment come without a draft. Brightpath calls it “half a feature”, and it's right.`);
}

export type Change = "health" | "several" | "thanks";
/** The score with something about it changed (mostly-score.tsx). */
export function rescore(on: Change[]) {
  const marks = { ...MARKS };
  if (on.includes("health")) marks.health = { one: [6, 16], several: [2, 4] }; // the 8 that said a clinician would call
  if (on.includes("several")) marks.move = { ...marks.move, several: [74, 80] };
  const [passed, marked] = add((Object.keys(marks) as KindId[]).filter((k) => k !== "thanks" || !on.includes("thanks")).flatMap((k) => [marks[k].one, marks[k].several]));
  return { passed, marked };
}
