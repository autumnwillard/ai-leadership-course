/** "Fix the page, then test it" (J5.5). Edit a one-page AI policy, then see whether it helps in seven ordinary incidents. */
export type RuleId = "data" | "customers" | "accounts" | "agents" | "unsure" | "people" | "review";
export type OwnerId = "none" | "team" | "group" | "you" | "sam" | "marcus";
export type Line = { way: string; owner: OwnerId };
export type Page = { lines: Record<RuleId, Line>; extras: ExtraId[] };
export type ExtraId = "principles" | "definitions";

/** How many words people read before they stop. About one page, and made up for this toy. */
export const LIMIT = 350;
/** One person can look after this many lines and still answer the same day. */
export const MAX_LINES = 3;

export const OWNERS: Record<OwnerId, string> = {
  none: "Nobody named",
  team: "The whole team",
  group: "The AI working group, which meets monthly",
  you: "You",
  sam: "Sam, Support",
  marcus: "Marcus, Engineering",
};

export const EXTRAS: { id: ExtraId; name: string; start: string; words: number }[] = [
  { id: "principles", name: "Our AI principles", start: "We believe in the responsible, human-centered use of artificial intelligence…", words: 260 },
  { id: "definitions", name: "What we mean by AI", start: "In this document, “AI system” refers to any software that…", words: 180 },
];

/** `ok` is what happens when the line works, and only if somebody owns it. `fail` is what happens whoever owns it. */
type Way = { id: string; text: string; ok?: string; fail?: string; cost?: string };
export type Rule = { id: RuleId; name: string; week: number; what: string; ways: Way[]; out: string; asked?: string; stuck: string };

export const OUT = "out";
export const RULES: Rule[] = [
  {
    id: "data", name: "Customers' details", week: 1,
    what: "Somebody in Support pastes a customer's complaint, with names and phone numbers, into a free AI tool.",
    ways: [
      { id: "vague", text: "Be careful with customer data.", fail: "They thought they had been careful, because the customer had asked for a quick answer. You found out by accident, two weeks later." },
      { id: "clear", text: "Customers' details go only into tools on our approved list for them. If some end up anywhere else, tell the owner the same day, and don't delete anything until they say so. You won't be in trouble for telling us.", ok: "They noticed, and told the owner within the hour. Legal knew the same day, and said when to delete the details from the tool." },
      { id: "ban", text: "Never put customer data into any AI tool.", fail: "Support writes to customers all day, so people kept doing it and stopped mentioning it. This one came out when the customer asked." },
    ],
    out: "The page didn't mention customers' details, so it didn't occur to anybody to ask.",
    stuck: "The person who pasted it wanted to own up and didn't know who to tell, so they told nobody.",
  },
  {
    id: "customers", name: "What we send to customers", week: 2,
    what: "An AI drafts a reply with setup steps for a clinic. One step is wrong.",
    ways: [
      { id: "vague", text: "Always double-check what AI writes.", fail: "They read it twice, and it sounded right both times. The clinic followed the wrong step and lost a morning of bookings." },
      { id: "sender", text: "Whoever sends it answers for it. Before it goes, check every step, price and promise against our own help pages. If they don't cover it, ask the owner.", ok: "The sender compared each step with the help page, found the wrong one and fixed it before the clinic saw it." },
      { id: "ban", text: "Don't use AI for anything a customer will see.", fail: "With 60 replies to write, people used it anyway and didn't say so. When the wrong step went out, nobody could tell which other replies to check." },
      { id: "second", text: "A second person reads every AI draft next to our help pages before it goes out. The owner keeps the list of who can do that.", ok: "The second reader had the help page open and spotted the wrong step.", cost: "Replies that AI drafted go out about half a day later, because they wait for a second reader." },
    ],
    out: "Nobody knew they were meant to check it, so the wrong step went to the clinic.",
    stuck: "The help page didn't cover one of the steps. The person sending it had nobody to ask, so they sent it and hoped.",
  },
  {
    id: "accounts", name: "Which tools, and whose account", week: 3,
    what: "A contractor writing help articles for you uses AI on a personal account.",
    ways: [
      { id: "vague", text: "Only use tools the company would be happy with.", fail: "The contractor assumed you'd be happy with theirs. When they left, three months of drafts stayed in an account you can't open." },
      { id: "ban", text: "Contractors may not use AI.", fail: "The deadline didn't move, so the contractor used it and kept quiet. When they left, their drafts stayed in an account you can't open." },
      { id: "clear", text: "Everybody who works with us, contractors included, uses a company account and a tool on our list. To add a tool, ask the owner. You'll hear within two days.", ok: "The contractor saw that the line included them, and asked for an account. They had one the next day." },
    ],
    out: "The contractor didn't see anything about accounts, so they used their own.",
    asked: "The page didn't cover contractors, but it said what to do when you aren't sure. The contractor asked, and had a company account two days later.",
    stuck: "The contractor needed an account and couldn't find out who gives them out, so they went on using their own.",
  },
  {
    id: "agents", name: "What an agent can change", week: 4,
    what: "An engineer connects an AI agent to the calendar system to tidy up test bookings. Their own login can delete real ones.",
    ways: [
      { id: "vague", text: "Give agents only the access they need.", fail: "The engineer thought it needed that access, since it had to delete things. It deleted 40 real bookings along with the test ones." },
      { id: "clear", text: "Agents start with permission to read and nothing else. Before one can change or delete anything, the owner agrees what, where and until when.", ok: "The engineer had to ask first. The owner gave the agent a separate login that could only touch test bookings, for one week." },
      { id: "ban", text: "Don't connect agents to any of our systems.", fail: "The engineer had 900 test bookings to clear by Friday, so they did it quietly. Nobody else looked at the setup, and it deleted 40 real bookings." },
    ],
    out: "The page didn't say anything about agents, so the engineer used their own login. It deleted 40 real bookings along with the test ones.",
    asked: "The page didn't cover agents, but the engineer wasn't sure and did what it said to do then. They got a login that could only touch test bookings.",
    stuck: "The engineer looked for somebody to agree it with, gave up and used their own login. It deleted 40 real bookings.",
  },
  {
    id: "unsure", name: "When you aren't sure", week: 5,
    what: "It's 6 pm. Somebody wants AI to summarize a clinic's contract for a 9 am call, and can't tell if that's allowed.",
    ways: [
      { id: "vague", text: "If you aren't sure, use good judgment.", fail: "Their judgment was that the call mattered more. The contract said it couldn't be shared with anybody else." },
      { id: "clear", text: "If you aren't sure and can't ask, don't put the real thing in. Do it by hand, or use a made-up example. Then ask the owner, who answers by noon the next day.", ok: "They read the contract themselves, which took an hour. The owner answered in the morning and added contracts to the page." },
      { id: "legal", text: "If you aren't sure, ask Legal and wait for an answer.", fail: "Legal had gone home and answers in about three days. With a call at 9 am, waiting wasn't a real choice, so they did it." },
    ],
    out: "There was nobody to ask at 6 pm, and the page didn't say what to do. They went ahead.",
    stuck: "They did it by hand that evening and asked the next day. Nobody answered, so the next time they didn't ask.",
  },
  {
    id: "people", name: "Decisions about people", week: 6,
    what: "You're hiring, and 140 people apply. A colleague offers to have AI pick the best 20.",
    ways: [
      { id: "vague", text: "Make sure that AI is fair and unbiased.", fail: "Nobody knew how to make sure, so they assumed it was. It had ranked people with a gap in their work history lower, and one of them asked you why." },
      { id: "signoff", text: "A person signs off every list that AI makes.", fail: "You signed it in four minutes. You saw the 20 names it picked, and nobody looked at the 120 it didn't. It had ranked people with a gap in their work history lower." },
      { id: "none", text: "For now, we don't use AI in decisions about hiring, pay or performance. Questions go to the owner.", ok: "Your colleague saw the line and dropped the idea. You split the applications between two of you, and each kept a note of why.", cost: "Two of you spent three days reading 140 applications by hand." },
      { id: "legal", text: "AI doesn't rank, score or turn down people, for hiring, pay or performance, until Legal agrees how. Even then, the owner reads the evidence and decides.", ok: "Your colleague asked first. Legal agreed to a narrow use: AI pulls out each person's answers, and you read all 140 and decide.", cost: "The job was advertised for ten more days while Legal worked out an answer." },
    ],
    out: "Your colleague was sure that it would save time and didn't see a problem, so they didn't ask. It had ranked people with a gap in their work history lower.",
    stuck: "Your colleague couldn't tell who answers for this, so they went ahead. An applicant asked who had turned them down, and nobody could say.",
  },
  {
    id: "review", name: "When we look at this page again", week: 8,
    what: "The meeting notes tool on your approved list starts recording every call by default.",
    ways: [
      { id: "vague", text: "We'll update this page when we need to.", fail: "Nobody decided that this was the time. The tool stayed on the list, and two clinics found out that they'd been recorded." },
      { id: "year", text: "We review this page every December.", fail: "December was months away. Until then the page went on telling people that the tool was fine." },
      { id: "clear", text: "The owner reviews this page every three months, and in the same week that a tool changes or something goes wrong.", ok: "Somebody mentioned the change, and the owner had recording switched off that week. The list says so now." },
    ],
    out: "The page had no date on it and nobody was looking after it. It went on telling people that the tool was fine.",
    stuck: "Several people noticed the change. Each of them thought that somebody else was dealing with the page.",
  },
];
export const rule = (id: RuleId) => RULES.find((r) => r.id === id)!;

export const START: Page = {
  lines: Object.fromEntries(RULES.map((r) => [r.id, { way: "vague", owner: "none" }])) as Page["lines"],
  extras: ["principles"],
};

const count = (s: string) => s.split(/\s+/).length;
export const textOf = (id: RuleId, page: Page) => rule(id).ways.find((w) => w.id === page.lines[id].way)?.text;
export const words = (page: Page) => EXTRAS.filter((e) => page.extras.includes(e.id)).reduce((n, e) => n + e.words, 0) + RULES.reduce((n, r) => n + count(textOf(r.id, page) ?? "") * +!!textOf(r.id, page), 0);

/** The rules that come after the point where people stop reading. */
export function unread(page: Page): RuleId[] {
  let n = EXTRAS.filter((e) => page.extras.includes(e.id)).reduce((s, e) => s + e.words, 0);
  return RULES.filter((r) => {
    const text = textOf(r.id, page);
    if (text) n += count(text);
    return !!text && n > LIMIT;
  }).map((r) => r.id);
}

const owned = (page: Page, who: OwnerId) => RULES.filter((r) => page.lines[r.id].way !== OUT && page.lines[r.id].owner === who).length;
type Why = "ok" | "asked" | "unread" | "out" | "wording" | "ban" | "owner" | "busy";
export type Result = { id: RuleId; ok: boolean; why: Why; text: string; cost?: string };

/** What happened when this line was needed. */
export function happens(id: RuleId, page: Page): Result {
  const r = rule(id);
  const { way, owner } = page.lines[id];
  if (way === OUT) {
    if (r.asked && happens("unsure", page).ok) return { id, ok: true, why: "asked", text: r.asked };
    return { id, ok: false, why: "out", text: r.out };
  }
  if (unread(page).includes(id)) return { id, ok: false, why: "unread", text: "The page had a line about this, but it comes after the point where most people stop reading, so nobody saw it." };
  const w = r.ways.find((x) => x.id === way)!;
  if (w.fail) return { id, ok: false, why: way === "ban" ? "ban" : "wording", text: w.fail };
  if (owner === "none") return { id, ok: false, why: "owner", text: `The line is clear, but it names no owner. ${r.stuck}` };
  if (owner === "team") return { id, ok: false, why: "owner", text: `The owner is the whole team, so everybody left it to somebody else. ${r.stuck}` };
  if (owner === "group") return { id, ok: false, why: "owner", text: `The working group's next meeting was three weeks away. ${r.stuck}` };
  if (owned(page, owner) > MAX_LINES)
    return { id, ok: false, why: "busy", text: `${owner === "you" ? "You own" : `${OWNERS[owner].split(",")[0]} owns`} ${owned(page, owner)} lines, and couldn't get to this one in time. ${r.stuck}` };
  return { id, ok: true, why: "ok", text: w.ok!, cost: w.cost };
}

export type EndId = "full" | "short" | "unread" | "vague" | "bans" | "nobody" | "busy" | "gap";
export type End = { id: EndId; good: boolean; title: string; text: string; cost?: string; results: Result[]; helped: number };

/** Eight weeks with this page. */
export function eightWeeks(page: Page): End {
  const results = RULES.map((r) => happens(r.id, page));
  const helped = results.filter((r) => r.ok).length;
  const n = (...why: Why[]) => results.filter((r) => why.includes(r.why)).length;
  const end = (id: EndId, title: string, text: string, cost?: string): End => ({ id, good: id === "full" || id === "short", title, text, cost, results, helped });

  if (helped === RULES.length) {
    const costs = results.flatMap((r) => (r.cost ? [r.cost] : []));
    if (n("asked"))
      return end("short", "A shorter page, and it still worked",
        "You left something out, and the line for when you aren't sure covered it. That works for questions people know they have.",
        [`The owner of that line answered about a dozen questions in eight weeks that a longer page would have answered.`, ...costs].join(" "));
    return end("full", "The page helped every time",
      "Things still went wrong, as they do. Each time, somebody could see what to do and who to ask.",
      costs.join(" "));
  }
  if (n("unread")) return end("unread", "Most people never got to the end", `The page is ${words(page)} words long, and people stop at about ${LIMIT}. Your rules might be good, but some of them come too late.`);
  if (n("wording") >= 3) return end("vague", "Everybody agreed with it, and nobody could use it", "Nobody argued with these lines. But when something happened, two sensible people could read the same line and do opposite things.");
  if (n("ban") >= 2) return end("bans", "People stopped telling you", "The work still had to be done, so people used AI anyway and kept it quiet. You heard about problems late, and from customers.");
  if (n("busy")) return end("busy", "Everything waited for one person", `One name on more than ${MAX_LINES} lines is a queue. Share them out between people who can make the decision.`);
  if (n("owner") >= 2) return end("nobody", "Clear rules, and nobody to ask", "People could see what the page wanted. When they had to ask or tell somebody, there wasn't one person it was up to.");
  return end("gap", "Close, and one gap is enough", "Most of the page worked. Look at the weeks where it didn't, and change those lines.");
}
