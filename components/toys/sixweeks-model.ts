/** "Look into it, then tell Gwen" (P5.7). Spend five hours finding out, decide for each group of customers, then see three months later. */
export type GroupId = "new" | "small" | "large";
export type LookId = "total" | "thumbs" | "who" | "ask" | "anyway" | "compare" | "cost" | "instead";
export type Move = "keep" | "change" | "out";
export type Measure = "asked" | "liked" | "all" | "howto";
export type When = "planned" | "year" | "later";
export type Exit = "tonight" | "notice";
export type Plan = { moves: Record<GroupId, Move | null>; measure: Measure | null; when: When | null; exit: Exit | null };

export const HOURS = 5;
/** What one how-to ticket costs Larkspur to answer, in dollars of staff time. */
export const TICKET_COST = 12;

/**
 * Half of Larkspur's customers have the assistant, picked at random, and the other half are just like them.
 * Everything is for four weeks and one half: how-to tickets without it, with it, and after the change, and the AI bill.
 */
export const GROUPS: { id: GroupId; name: string; about: string; n: number; used: number; again: number; without: number; with: number; cost: number; changed: { with: number; cost: number } }[] = [
  { id: "new", name: "New customers", about: "in their first three months, still setting up", n: 72, used: 65, again: 2, without: 144, with: 72, cost: 720, changed: { with: 70, cost: 560 } },
  { id: "small", name: "Small customers", about: "past setup, with fewer than ten staff", n: 750, used: 290, again: 1, without: 384, with: 386, cost: 3750, changed: { with: 382, cost: 450 } },
  { id: "large", name: "Large customers", about: "past setup, with ten staff or more", n: 178, used: 160, again: 7, without: 312, with: 310, cost: 10230, changed: { with: 262, cost: 550 } },
];
export const group = (id: GroupId) => GROUPS.find((g) => g.id === id)!;
export const sum = (of: (g: (typeof GROUPS)[number]) => number) => GROUPS.reduce((s, g) => s + of(g), 0);
/** How-to tickets in each half in the four weeks before launch. */
export const BEFORE = 900;

export const LOOKS: { id: LookId; name: string; hours: number; found: string }[] = [
  { id: "total", name: "Total questions asked", hours: 1, found: "More questions a week than at the start. This doesn't tell you who asked, or whether the answers helped." },
  { id: "thumbs", name: "Thumbs-up rate", hours: 1, found: "Of the people who clicked, 94% gave a thumbs up. Only 1 person in 50 clicked anything." },
  { id: "who", name: "Who uses it", hours: 1, found: "Customers who asked it something in the last four weeks." },
  { id: "ask", name: "Read 30 conversations", hours: 2, found: "A typical one from each group." },
  { id: "anyway", name: "Who asks, then writes to Support anyway", hours: 1, found: "Of every 10 customers who asked it something, how many also sent Support a ticket about it." },
  { id: "compare", name: "Customers who don't have it yet", hours: 2, found: "How-to tickets in the same four weeks, from the half that has it and the half that doesn't." },
  { id: "cost", name: "What it costs for each group", hours: 1, found: "The AI bill for the last four weeks. For comparison, a how-to ticket costs about $12 of staff time to answer." },
  { id: "instead", name: "What the team would do instead", hours: 1, found: "Two engineers spend about half their time keeping it running, says Marcus. If only one group had it, they could go back to fixing missing calendar bookings, which cause about a quarter of all tickets." },
];
export const look = (id: LookId) => LOOKS.find((l) => l.id === id)!;

/** What a typical conversation in each group looks like. */
export const TALK: Record<GroupId, string> = {
  new: "“How do I connect my calendar?” It gives the steps, and they finish that part of the setup.",
  small: "“Where do I change my hours?” It answers. The search box in the help center finds the same article.",
  large: "“How do I add a second location?” No help article covers that, so it says it doesn't know.",
};

export const MOVE: Record<Move, string> = { keep: "Keep it", change: "Change it", out: "Take it out" };
export const MEASURE: Record<Measure, string> = {
  asked: "How many questions people ask it",
  liked: "How many customers say they'd miss it",
  all: "All support tickets, for the whole company",
  howto: "How-to tickets from each group that has it",
};
export const WHEN: Record<When, string> = {
  planned: "In six weeks, which is three months after launch",
  year: "At the yearly planning meeting, ten months from now",
  later: "Once there's more data",
};
export const EXIT: Record<Exit, string> = {
  tonight: "Switch it off tonight, so it stops costing money",
  notice: "Give two weeks' notice, and call the customers who use it most",
};
export const EMPTY: Plan = { moves: { new: null, small: null, large: null }, measure: null, when: null, exit: null };

export const hoursLeft = (seen: LookId[]) => HOURS - seen.reduce((h, id) => h + look(id).hours, 0);
export const canLook = (seen: LookId[], id: LookId) => !seen.includes(id) && hoursLeft(seen) >= look(id).hours;

const some = (p: Plan, m: Move) => GROUPS.some((g) => p.moves[g.id] === m);
const every = (p: Plan, m: Move) => GROUPS.every((g) => p.moves[g.id] === m);
export const takesOut = (p: Plan) => some(p, "out");

/** The first thing still to decide, in words, or null. */
export function missing(p: Plan): string | null {
  const g = GROUPS.find((x) => !p.moves[x.id]);
  if (g) return `Decide what happens for ${g.name.toLowerCase()} first.`;
  if (takesOut(p) && !p.exit) return "Decide how you'll take it out.";
  if (every(p, "out")) return null;
  if (!p.measure) return "Choose the number you'll look at next.";
  return p.when ? null : "Choose when you'll look at it.";
}

export type EndId = "popular" | "flat" | "backwards" | "unproven" | "wrong" | "drift" | "thin" | "costly" | "abrupt" | "focus" | "rework" | "trial";
export type Row = { id: GroupId; move: Move; without: number; now: number; bill: number };
export type End = { id: EndId; good: boolean; title: string; text: string; cost: string; rows: Row[]; fewer: number; bill: number };

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const all = (move: Move): Record<GroupId, Move> => ({ new: move, small: move, large: move });

/** A month for all 2,000 customers, which is twice one half. `half` means only the first 1,000 still have it. */
function month(moves: Record<GroupId, Move>, { half = false, newNow }: { half?: boolean; newNow?: number } = {}): Row[] {
  return GROUPS.map((g) => {
    const move = moves[g.id];
    const has = move === "keep" ? g : move === "change" ? g.changed : { with: g.without, cost: 0 };
    const now = g.id === "new" && newNow ? newNow : half ? has.with + g.without : has.with * 2;
    return { id: g.id, move, without: g.without * 2, now, bill: has.cost * (half ? 1 : 2) };
  });
}

/** What the recommendation led to, three months on. */
export function threeMonths(plan: Plan, seen: LookId[]): End {
  const moves = plan.moves as Record<GroupId, Move>;
  const changes = GROUPS.filter((g) => moves[g.id] === "change");
  const end = (id: EndId, title: string, text: string, cost: string, rows = month(moves)): End => ({
    id, title, text, cost, rows,
    good: id === "focus" || id === "rework" || id === "trial",
    fewer: rows.reduce((s, r) => s + r.without - r.now, 0),
    bill: rows.reduce((s, r) => s + r.bill, 0),
  });

  if (every(plan, "out"))
    return end("flat", "The average looked flat, so it's gone",
      "On average it hardly helped, so taking it out looked sensible. But new customers had been sending half as many tickets with it. Now they send two each again, and wait about nine hours for an answer while they're still setting up.",
      "Larkspur saves the whole bill, and loses the one part that was worth paying for.");
  if (moves.new === "out")
    return end("backwards", "The wrong group lost it",
      "New customers were the ones it helped, and they're the ones who lost it. They send twice as many how-to tickets as they did with it. The groups that still have it send about as many as they would without it.",
      "Look at what changed for each group before you choose who keeps it.");
  if (every(plan, "keep"))
    return end("popular", "Still popular, and now everybody has it",
      "All 2,000 customers have it, and more of them use it every week. New customers send fewer tickets. Nothing has changed for the other two groups, and they run up most of the bill.",
      "It's harder to take out now, because twice as many people are used to it.");
  if (!seen.includes("compare"))
    return end("unproven", "Gwen couldn't tell if it was the assistant",
      "Gwen says, “Support rewrote some help articles in the same weeks, so tickets fell for everybody. How do you know the assistant did any of it?” You didn't have an answer, so nothing was decided. Three months later the first 1,000 customers still have it, as before.",
      "Next time, find out what happened to customers who didn't have it.", month(all("keep"), { half: true }));
  if (plan.measure === "asked" || plan.measure === "liked")
    return end("wrong", "The new number went up, so it went to everybody",
      plan.measure === "asked"
        ? "When the day came, people were asking it more questions than ever. That was the number you'd chosen, so Jordan asked for it to go back to every customer, and nobody had a reason to say no."
        : "When the day came, plenty of customers said they'd miss it. That was the number you'd chosen, so Jordan asked for it to go back to every customer, and nobody had a reason to say no.",
      "Before launch, you'd said it should cut how-to tickets. Nobody looked at those.", month(all("keep")));
  if (plan.measure === "all")
    return end("wrong", "Nobody could see the difference, so it's gone",
      "You looked at all 3,900 tickets a month. Most are about billing or missing bookings, which the assistant can't do anything about, and they go up and down by more than it saves. Gwen saw no difference and took it out for everybody, new customers included.",
      "The help it gave new customers was real, but too small to show in a number that big.", month(all("out")));
  if (plan.when !== "planned")
    return end("drift", "Nobody looked again",
      "Last month Larkspur renamed some menus, and the setup answers have been sending people to the wrong place since then. New customers' tickets are climbing back up. " +
        (plan.when === "later" ? "“Once there's more data” wasn't on anybody's calendar, so nobody has noticed." : "The meeting is still seven months away, so nobody has noticed."),
      "You chose the right number. It needed a day when somebody would look at it.", month(moves, { newNow: 236 }));
  if (changes.length > 1)
    return end("thin", "Two changes at once, and neither was ready",
      "Each change took the team three weeks, so the second one was finished on the day you'd planned to check. There were no tickets to judge it by. Gwen gave you another six weeks, and then the same thing happened with the fixes.",
      "Pick the group where a change could help most, and leave time to see whether it did.", month(Object.fromEntries(GROUPS.map((g) => [g.id, moves[g.id] === "change" ? "keep" : moves[g.id]])) as Record<GroupId, Move>));
  if (moves.small === "keep" || moves.large === "keep") {
    const kept = GROUPS.filter((g) => g.id !== "new" && moves[g.id] === "keep");
    return end("costly", "You're still paying where it doesn't help",
      `New customers send half as many how-to tickets. ${kept.map((g) => g.name).join(" and ")} send as many as they would without it, and keeping it for them costs ${usd(kept.reduce((s, g) => s + g.cost * 2, 0))} a month.`,
      "Using it a lot isn't the same as being helped by it.");
  }
  if (plan.exit === "tonight")
    return end("abrupt", "Switched off overnight, and back on by Friday",
      "Two clinics had put it in the instructions they give their staff, and found out it was gone when it stopped answering. By noon Support had 60 angry tickets. Gwen had it switched back on for everybody “until this is sorted out”, and it still is.",
      "Your decision was right, but it needed a plan for the people who relied on it.", month(all("keep")));
  if (moves.large === "change")
    return end("rework", "Kept for new customers, and fixed for large ones",
      "New customers in the second half got it too, and they also went from two tickets each to one. Large customers now see it only while they set up a location or staff, with articles that cover their questions. On the day you'd set, their tickets were down by about a sixth, so it stays.",
      "It took three weeks that could have gone to missing bookings, and it might not have worked. Some small customers were sorry to lose it.");
  if (moves.small === "change")
    return end("trial", "One part worked, one didn't, and you stopped it on time",
      "New customers in the second half got it too, and they also went from two tickets each to one. The change for small customers made no difference to their tickets. On the day you'd set, you showed Gwen the number and took it out for them, as you'd said you would.",
      "You spent three weeks of the team's time to find out. Large customers have to search the help center or write to Support again.");
  return end("focus", "Kept for the customers it helps",
    "New customers in the second half got it too, and they also went from two tickets each to one. On the day you'd set, you showed Gwen that number and it stays. The engineers are back on missing bookings.",
    "The people past setup who liked it have lost it, and some told you so. You also missed the goal from before launch, because how-to tickets are down by about a tenth and not a fifth." +
      (moves.new === "change" ? " And you spent three weeks changing it for new customers, when it already worked for them." : ""));
}
