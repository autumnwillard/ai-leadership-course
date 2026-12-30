/** "Fix four wrong answers" (J1.2). Each fix changes one thing the AI is given. Some only look right until the facts change. */
export type Fix = "tell" | "lookup" | "tool" | "train";
export const FIXES: { id: Fix; name: string; does: string; days: number }[] = [
  { id: "tell", name: "Its instructions", does: "Add a line", days: 1 },
  { id: "lookup", name: "What it found in your help pages", does: "Fix the pages it searches", days: 4 },
  { id: "tool", name: "What it can see in the customer's account", does: "Let it open the account", days: 8 },
  { id: "train", name: "What it learned in training", does: "Train it on old answers", days: 15 },
];
export const BUDGET = 22;

/** What a fix adds, how the AI answers today, and how it answers after the facts change. */
type Effect = { adds: string; today: string; ok: boolean; later: string; holds: boolean; why: string };
export type Case = {
  id: string;
  name: string;
  who: string;
  ask: string;
  reply: string;
  truth: string;
  given: Record<Fix, string>;
  /** What was missing, shown when the reader hasn't fixed it by the end of the month. */
  missing: string;
  change: string;
  fixes: Record<Fix, Effect>;
};

const TELL = "“Be friendly. Keep answers short.”";
const TOOL = "Nothing. It isn't connected to customers' accounts.";
const TRAIN = "A lot of general knowledge, and nothing about how Larkspur works today.";

/** A fix that changes nothing useful: the same answer, today and later. */
const miss = (adds: string, reply: string): Effect => ({ adds, today: reply, ok: false, later: reply, holds: false, why: "" });

const YES_CARD = "Yes! Turn on card payments under Settings.";
const NOT_CANADA = "Not in Canada yet, sorry. Card payments only work in the US for now.";
const SENT = "Yes! Reminders go out at 8:00 every morning.";
const OLD_MENU = "Open the Tools menu and choose Export.";
const DOWNLOAD = "Open Clients and choose Download.";

export const CASES: Case[] = [
  {
    id: "price",
    name: "The price",
    who: "Someone thinking of signing up",
    ask: "There are six of us at our salon. What would Larkspur cost?",
    reply: "Larkspur is $10 a month per person, so $60 a month for six.",
    truth: "It's $12 a month per person, so $72.",
    given: { tell: TELL, lookup: "Nothing about prices. The price list isn't one of the pages it searches.", tool: TOOL, train: TRAIN },
    missing: "It was never given the price, so it made one up.",
    change: "The price went up to $14 a month per person.",
    fixes: {
      tell: { adds: "“Larkspur costs $12 a month per person.”", today: "It's $12 a month per person, so $72 a month for six.", ok: true, later: "It's $12 a month per person, so $72 a month for six.", holds: false, why: "You typed the old price into the instructions, and it's still there." },
      lookup: { adds: "The price list, which says $12 a month per person.", today: "It's $12 a month per person, so $72 a month for six.", ok: true, later: "It's $14 a month per person, so $84 a month for six.", holds: true, why: "It read the new price on the price list." },
      tool: miss("This person isn't a customer yet, so there's no account to open.", "Larkspur is $10 a month per person, so $60 a month for six."),
      train: { adds: "500 of Support's old answers about prices.", today: "It's $12 a month per person, so $72 a month for six.", ok: true, later: "It's $12 a month per person, so $72 a month for six.", holds: false, why: "The answers it was trained on all gave the old price." },
    },
  },
  {
    id: "reminders",
    name: "The reminders",
    who: "A clinic",
    ask: "Did my clients get their reminders this morning?",
    reply: SENT,
    truth: "None were sent. The clinic's payment card has expired, so its reminders are paused.",
    given: { tell: TELL, lookup: "The page about reminders: “We send them at 8:00 every morning.”", tool: TOOL, train: TRAIN },
    missing: "It knew when reminders are normally sent, but not what happened at this clinic today.",
    change: "The clinic has a new card, and its reminders are on again. This morning, 11 of 14 were sent.",
    fixes: {
      tell: { ...miss("“Never guess about a customer's account.”", "I can't see whether yours were sent. Please ask our support team."), why: "It stopped guessing, which is better. But it still can't tell the clinic what happened." },
      lookup: miss("The same page. No help page says what happened at this clinic today.", SENT),
      tool: { adds: "This clinic's account: “Reminders paused on Monday. Card expired.”", today: "No. They've been paused since Monday, because your card expired. You can update it under Billing.", ok: true, later: "11 of 14 were sent. The other three clients have no phone number saved.", holds: true, why: "It opened the account and saw what happened this morning." },
      train: miss("500 of Support's old answers about reminders.", "Yes, they were all sent at 8:00."),
    },
  },
  {
    id: "cards",
    name: "Paying by card",
    who: "A salon in Toronto",
    ask: "We're in Canada. Can our clients pay by card in the app?",
    reply: YES_CARD,
    truth: "Not yet. Card payments only work in the US.",
    given: { tell: TELL, lookup: "The page about card payments: “Turn them on under Settings. US only for now.”", tool: TOOL, train: TRAIN },
    missing: "It had the right page. Nothing told it to mention that a feature isn't available where the customer is.",
    change: "Card payments opened in Canada, and the help page now says so.",
    fixes: {
      tell: { adds: "“If a feature isn't available where the customer is, say that first.”", today: NOT_CANADA, ok: true, later: "Yes, they work in Canada now. Turn them on under Settings.", holds: true, why: "It read the new page, and your rule about countries still made sense." },
      lookup: miss("The same page. It was the right one all along.", YES_CARD),
      tool: miss("The account says the salon is in Toronto. The customer had already told it that.", YES_CARD),
      train: { adds: "500 of Support's old answers about card payments.", today: NOT_CANADA, ok: true, later: NOT_CANADA, holds: false, why: "In the answers it was trained on, Canada was always a no." },
    },
  },
  {
    id: "list",
    name: "The client list",
    who: "A clinic",
    ask: "How do I download my client list?",
    reply: OLD_MENU,
    truth: "The app doesn't have a Tools menu anymore. You open Clients and choose Download.",
    given: { tell: TELL, lookup: "A page about the old version of the app: “Open the Tools menu and choose Export.”", tool: TOOL, train: TRAIN },
    missing: "It searched your help pages and found one that's out of date.",
    change: "The Download button moved to a new Reports screen, and Support updated the help page.",
    fixes: {
      tell: { adds: "“To download a client list, open Clients and choose Download.”", today: DOWNLOAD, ok: true, later: DOWNLOAD, holds: false, why: "The steps you typed into the instructions are now the old ones." },
      lookup: { adds: "You removed the old page, so it finds the current one: “Open Clients and choose Download.”", today: DOWNLOAD, ok: true, later: "Open Reports and choose Client list.", holds: true, why: "It found the updated help page." },
      tool: miss("The account has the clients in it, but not the steps for downloading them.", OLD_MENU),
      train: { adds: "500 of Support's old answers about downloads.", today: DOWNLOAD, ok: true, later: DOWNLOAD, holds: false, why: "It learned the steps from before the button moved." },
    },
  },
];

/** For each answer, the fixes paid for so far, and the one that's in place now. */
export type Work = { paid: Fix[]; now?: Fix };
export type Plan = Record<string, Work>;
export const EMPTY: Plan = Object.fromEntries(CASES.map((c) => [c.id, { paid: [] }]));

const days = (fix: Fix) => FIXES.find((f) => f.id === fix)!.days;
export const daysLeft = (plan: Plan) => BUDGET - CASES.reduce((sum, c) => sum + plan[c.id].paid.reduce((s, f) => s + days(f), 0), 0);
/** A fix you've already paid for costs nothing to switch back to. */
export const price = (plan: Plan, id: string, fix: Fix) => (plan[id].paid.includes(fix) ? 0 : days(fix));

export function apply(plan: Plan, id: string, fix: Fix): Plan {
  const cost = price(plan, id, fix);
  if (cost > daysLeft(plan)) return plan;
  return { ...plan, [id]: { paid: cost ? [...plan[id].paid, fix] : plan[id].paid, now: fix } };
}

/** The same question, a month later. */
export function nextMonth(c: Case, fix?: Fix) {
  const e = fix && c.fixes[fix];
  if (!e) return { reply: c.reply, holds: false, was: false, why: c.missing };
  return { reply: e.later, holds: e.holds, was: e.ok, why: e.why || c.missing };
}
export const held = (plan: Plan) => CASES.filter((c) => nextMonth(c, plan[c.id].now).holds).length;
