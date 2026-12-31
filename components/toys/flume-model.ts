/** "Send the tickets down" (E2.1). Two slides, four steps you can put on each, and six tickets that go wrong in different ways. */
export type StepId = "say" | "plan" | "copy" | "show";
export type SlideId = "quick" | "careful";
export type Setup = Record<SlideId, StepId[]>;

/** In the order a ticket meets them. The agent builds between "copy" and "show". */
export const STEPS: { id: StepId; name: string; mins: number }[] = [
  { id: "say", name: "Write what you want, and how you'll know", mins: 5 },
  { id: "plan", name: "Read the agent's plan", mins: 8 },
  { id: "copy", name: "Give the agent its own copy", mins: 1 },
  { id: "show", name: "Look at proof that it works", mins: 4 },
];
/** Minutes your team has for the week's tickets, and what each surprise costs. */
export const LIMIT = 60;
export const FIX_PLAN = { mins: 4, days: 1 };
export const BUILD_AGAIN = { mins: 6, days: 3 };
export const PUT_RIGHT = 30;

/** `vague` can be read in two ways. `cause` is a problem that nobody has explained yet. */
type Flaw = "none" | "vague" | "cause" | "slip" | "clash";
type How = "fine" | "said" | "plan" | "late" | "caught" | "apart" | "wrong";
export type Ticket = { id: string; text: string; flaw: Flaw } & { says: Partial<Record<How, string>> };

export const WEEKS: Ticket[][] = [
  [
    { id: "typo", flaw: "none", text: "The café page says “brekfast”.", says: { fine: "Fixed." } },
    {
      id: "kids", flaw: "vague", text: "The kids' price should go up to 13.",
      says: {
        said: "You wrote that 13-year-olds should get the kids' price. The agent did that.",
        plan: "The plan was to charge $13. You meant that 13-year-olds should get the kids' price, so you sent it back.",
        late: "The agent showed you a kids' price of $13. You meant 13-year-olds, so it was built again.",
        wrong: "Kids now pay $13. You meant that 13-year-olds should get the kids' price.",
      },
    },
    { id: "photos", flaw: "none", text: "Put this summer's photos on all 40 ride pages.", says: { fine: "All 40 pages have the new photos." } },
    {
      id: "waits", flaw: "cause", text: "The app says ten minutes and people wait an hour. Fix the wait times.",
      says: {
        plan: "The plan was to triple every wait time. You asked why they were wrong. One ride hadn't sent a number since Saturday, so the agent fixed that.",
        late: "You'd written that the app should match a stopwatch, and it didn't. The agent had tripled every wait time, so it was built again.",
        wrong: "Every wait time is now three times as long. The real cause was one ride that hadn't sent a number since Saturday.",
      },
    },
    {
      id: "locker", flaw: "slip", text: "Let people keep their locker for a second day.",
      says: { caught: "The proof showed the second day being charged twice. The agent fixed it before you'd finished your coffee.", wrong: "It works, but the second day is charged twice." },
    },
    {
      id: "hours", flaw: "clash", text: "Put Sunday's new hours on the front page.",
      says: { apart: "Nour was halfway through a new front page. The agent never touched it.", wrong: "Nour was halfway through a new front page in the same folder. Visitors got half of that too." },
    },
  ],
  [
    {
      id: "emails", flaw: "cause", text: "Some families get two emails for one booking. Stop the second one.",
      says: {
        plan: "The plan was to block every second email. You asked why there were two. The Book button was booking twice, so the agent fixed that.",
        late: "You'd written that one booking means one charge and one email, and there were still two charges. It was built again.",
        wrong: "The second email is gone. Those families are still being charged twice, and now nothing tells them.",
      },
    },
    { id: "year", flaw: "none", text: "The parking page still has last year's date on it.", says: { fine: "Fixed." } },
    {
      id: "cabana", flaw: "slip", text: "Let people cancel a cabana in the app.",
      says: { caught: "The proof showed a canceled cabana that nobody else could book. The agent fixed it the same morning.", wrong: "People can cancel, but nobody else can book the cabana afterward." },
    },
    {
      id: "concert", flaw: "vague", text: "Friday's concert has moved back an hour. Change the app.",
      says: {
        said: "You wrote that the concert starts at 8 instead of 7. The agent did that.",
        plan: "The plan was to change 7 to 6. The concert starts at 8, so you sent it back.",
        late: "The agent showed you a page that said 6. The concert starts at 8, so it was built again.",
        wrong: "The app says 6. The concert starts at 8, and 200 people are standing by an empty stage.",
      },
    },
    {
      id: "ride", flaw: "clash", text: "Add the new ride to the list of rides.",
      says: { apart: "Ines was halfway through sorting the list by height. The agent never touched it.", wrong: "Ines was halfway through sorting the list by height in the same folder. Half the rides are missing." },
    },
    { id: "rename", flaw: "none", text: "The Snack Shack is now called The Galley. Change it on every page.", says: { fine: "Changed on all 26 pages." } },
  ],
];

export const START: Setup = { quick: [], careful: [] };
export const minsOf = (steps: StepId[]) => STEPS.reduce((sum, s) => sum + (steps.includes(s.id) ? s.mins : 0), 0);

export function run(ticket: Ticket, steps: StepId[]) {
  const has = (s: StepId) => steps.includes(s);
  const how: How =
    ticket.flaw === "none" ? "fine"
    : ticket.flaw === "vague" ? (has("say") ? "said" : has("plan") ? "plan" : has("show") ? "late" : "wrong")
    : ticket.flaw === "cause" ? (has("plan") ? "plan" : has("say") && has("show") ? "late" : "wrong")
    : ticket.flaw === "slip" ? (has("show") ? "caught" : "wrong")
    : has("copy") ? "apart" : "wrong";
  const extra = how === "plan" ? FIX_PLAN : how === "late" ? BUILD_AGAIN : { mins: how === "wrong" ? PUT_RIGHT : 0, days: 0 };
  return { how, text: ticket.says[how]!, before: minsOf(steps), mins: minsOf(steps) + extra.mins, days: extra.days };
}
export type Result = ReturnType<typeof run>;

export type Kind = "wrong" | "slow" | "lucky" | "good";
/** `careful` holds the ids of the tickets that go down the careful slide. */
export function week(n: number, setup: Setup, careful: string[]) {
  const tickets = WEEKS[n];
  const slide = (t: Ticket): SlideId => (careful.includes(t.id) ? "careful" : "quick");
  const results = tickets.map((t) => run(t, setup[slide(t)]));
  const sum = (of: (r: Result) => number) => results.reduce((total, r) => total + of(r), 0);
  const wrong = results.filter((r) => r.how === "wrong").length;
  const mins = sum((r) => r.mins);
  // Nobody can tell from a ticket whether the agent will slip, or whose work it will meet.
  const open = tickets.some((t) => !setup[slide(t)].includes("copy") || !setup[slide(t)].includes("show"));
  const kind: Kind = wrong ? "wrong" : mins > LIMIT ? "slow" : open ? "lucky" : "good";
  return { results, wrong, mins, before: sum((r) => r.before), days: sum((r) => r.days), kind };
}
