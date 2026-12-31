/** "Three conversations" (L1.5). What you say changes how much each person trusts you, and that decides what they tell you. */
export const TALK_TURNS = 3;
export const TRUST_MAX = 5;
export const START = 2;
/** Said after a turn, so it reads as how they're being with you. */
export const TRUST_WORDS = ["Closed", "Guarded", "Careful", "Talking", "Open", "Open"];

export type PersonId = "lena" | "mina" | "raj";
/** `promise`: something comforting you can't be sure of. `won`: you won the argument. Both cost something later. */
type Flag = "promise" | "won";
type Reply = { says: string; does: string; trust: number };
export type Move = Reply & {
  id: string;
  you: string;
  /** Can only be said first. */
  first?: boolean;
  /** Can only be said once you know the thing they were slow to tell you. */
  knows?: boolean;
  /** They tell you the thing, if they trust you at least this much. If they don't, you get `shy`. */
  tells?: number;
  shy?: Reply;
  flag?: Flag;
  /** What happens if you'd already made the promise: you take it back. */
  mends?: Reply;
};
export type Deal = { id: string; text: string; /** Needs what they told you. */ knows?: boolean; good: boolean; title: string; later: string; cost: string };
export type Person = {
  id: PersonId;
  name: string;
  job: string;
  why: string;
  opens: string;
  fact: string;
  moves: Move[];
  deals: Deal[];
  /** What the broken promise, or the argument you won, does to a deal that was good. */
  broken: Partial<Record<Flag, { title: string; later: string; cost: string }>>;
};

export const PEOPLE: Person[] = [
  {
    id: "lena",
    name: "Lena",
    job: "Staff engineer",
    why: "Lena has worked on the app for years and reads most of the changes before they go in.",
    opens: "I've read about forty AI-written changes this month. The app's getting worse, and nobody wants to say so.",
    fact: "Nine of the forty changes had a serious mistake, and seven of those nine were in the calendar code. Lena is the only one who knows that code well enough to catch them.",
    moves: [
      { id: "faster", you: "We're releasing twice as much as in the summer, though. Customers are getting more.", first: true, says: "Twice as much. Does that include the ones we had to take out again?", does: "Lena folds their arms.", trust: -1 },
      { id: "which", you: "Which ones worried you most?", first: true, says: "The calendar ones. On Tuesday, a change moved every evening appointment by an hour. I found it at nine at night.", does: "Lena pulls their chair in.", trust: 1 },
      { id: "models", you: "I hear you. It'll get better as the models improve.", first: true, says: "People said that in the spring.", does: "Lena looks at the clock.", trust: -1 },
      { id: "others", you: "Is anybody else finding this too?", says: "They'll tell you it's fine. They don't see the mistakes, because I take them out first.", does: "Lena shrugs.", trust: 0 },
      { id: "tests", you: "Couldn't our automatic tests catch mistakes like that?", says: "Some of them. Somebody who knows what goes wrong would have to write the tests first.", does: "Lena tilts their head.", trust: 0 },
      { id: "happy", you: "What would it take for you to be happy with a change an agent wrote?", says: "Somebody who knows that part of the app has read it, and can tell me why it's right.", does: "Lena thinks about it before answering.", trust: 1 },
      { id: "kept", you: "Have you kept track of what you found?", tells: 2, says: "I have, actually. Nine of the forty had a serious mistake, and seven of those were in the calendar code. I'm the only one who knows it well, so I read those in the evenings.", does: "Lena turns their laptop around to show you.", trust: 1, shy: { says: "Some of it. I didn't think anybody would want to see it.", does: "Lena closes their laptop.", trust: 1 } },
      { id: "fine", you: "So 31 of the 40 were fine. That's most of them.", knows: true, flag: "won", says: "If that's how you want to count it, yes.", does: "Lena turns the laptop back.", trust: -2 },
    ],
    deals: [
      { id: "open", text: "Could you give it another month, with an open mind?", good: false, title: "Lena stops telling you", later: "Lena gives it a month and says nothing more about it. In January, a calendar mistake reaches 60 clinics, and people turn up at the wrong time. Lena had seen others like it.", cost: "Lena brought you evidence, and you asked for a better attitude." },
      { id: "rule", text: "Would you write our rule for calendar changes, by Friday? I'll take you off weekend support while we try it for two weeks.", knows: true, good: true, title: "The team has a rule that Lena believes in", later: "Lena writes half a page: what a calendar change has to be tested with, and who may approve it. Lena teaches Raj enough to be the second person. Calendar mistakes mostly stop reaching the app, and Lena has their evenings back.", cost: "Calendar changes now take two days longer, and Jordan in Sales has complained to you about it." },
      { id: "all", text: "Then please read every AI-written change before it goes in.", good: false, title: "Lena is the only gate", later: "There are 30 changes waiting for Lena by the second week. They read them at night, and one bad one gets past. Everybody else has stopped looking carefully, because Lena will.", cost: "You took the worry seriously, and then handed all of it back to the person who was worried." },
      { id: "pause", text: "Let's keep agents out of the calendar code for two weeks, and go through your list with the team on Thursday.", knows: true, good: true, title: "The team sees what Lena saw", later: "On Thursday, Lena shows the seven mistakes. Raj recognizes one of their own. The team agrees on four tests that every calendar change must pass, and agents start working on that code again in the third week.", cost: "Two promised improvements to the calendar are late. You had to tell Gwen, the VP of Product, and Gwen wasn't happy." },
    ],
    broken: { won: { title: "Lena does what you asked, and no more", later: "The plan is a reasonable one, and Lena follows it. But you'd used their own list to argue that things were fine. In January they notice a problem in the billing code, and mention it to a colleague. You hear about it from a customer.", cost: "You were right that 31 of the 40 were fine. It didn't help anybody, and Lena stopped bringing you what they find." } },
  },
  {
    id: "mina",
    name: "Mina",
    job: "Junior engineer",
    why: "This is Mina's first job, and they've been on your team for a year.",
    opens: "Can I ask you something? Is there any point in me getting better at this? Raj's agent did my whole week's work in an hour.",
    fact: "Mina thinks you want speed above all, so they send in changes that they can't explain. They've stopped learning how the app works.",
    moves: [
      { id: "safe", you: "Don't worry about that. Your job's safe.", first: true, flag: "promise", says: "Oh. OK. Thank you, that really helps.", does: "Mina's shoulders drop, and they smile.", trust: 1 },
      { id: "course", you: "Everybody needs to get faster with AI now. Shall I book you on a course?", first: true, says: "Sure. I can do a course.", does: "Mina writes “course” in their notebook.", trust: -1 },
      { id: "now", you: "What happened that made you ask?", first: true, says: "I was stuck on the reminder bug on Monday. Raj's agent fixed it while I was at lunch. I never even found out what was wrong.", does: "Mina puts their pen down.", trust: 1 },
      { id: "worked", you: "People worried about this when I started, too. It all worked out.", says: "Maybe. Could something do your job while you were at lunch?", does: "Mina smiles, but only for a second.", trust: -1 },
      { id: "going", you: "How do you feel about the work you've sent in lately?", tells: 3, says: "It's fast. But I couldn't explain two of my four changes last week. The agent wrote them and they worked. I thought you wanted us to be quick.", does: "Mina says this to the table.", trust: 1, shy: { says: "Good, I think. I'm getting quicker.", does: "Mina nods a few times.", trust: 0 } },
      { id: "honest", you: "I don't know what this job will look like in three years. If I hear anything that affects you, I'll tell you as soon as I'm allowed to.", says: "OK. I'd rather hear that than something nice.", does: "Mina looks at you properly for the first time.", trust: 1, mends: { says: "But you just said it was safe.” You tell them you shouldn't have, because it isn't up to you. “OK. Thanks for saying so.", does: "Mina frowns, and then nods.", trust: -1 } },
      { id: "want", you: "What would you like to be good at a year from now?", says: "Working out why things break. That's the bit I like. But it takes me a day, and an agent takes ten minutes.", does: "Mina sits up.", trust: 1 },
    ],
    deals: [
      { id: "review", text: "Take the AI course first, and we'll talk about it at your next review.", good: false, title: "Mina is quicker, and still can't explain it", later: "Mina finishes the course and sends in even more. In February, one of their changes breaks, and they can't say how it works. They've started applying for jobs where somebody will teach them.", cost: "The review was four months away. Mina needed something this week." },
      { id: "bug", text: "Pick one bug a week to explain without an agent. Show me what you found on Fridays at two, until the end of February.", knows: true, good: true, title: "Mina finds the cause before the agent does", later: "The first two bugs take Mina all day. By the sixth, they can tell when an agent's fix only hides a problem, and they stop one of Raj's. They still ask you about the future, and you still don't know.", cost: "It takes a day of Mina's week and half an hour of yours, and the team finishes less because of it." },
      { id: "easy", text: "I'll give you some simpler jobs for a while, so there's less pressure.", good: false, title: "Mina has less to learn from", later: "Mina finishes the simple jobs in minutes, because an agent does most of them. The hard ones go to other people. Mina decides that you've answered their question.", cost: "It was meant kindly. But the hard jobs are how somebody learns to judge the work." },
      { id: "explain", text: "From your next change on, you write down how you'll test it before the agent starts. Then you explain the result to Lena. Let's see how it's going on the 15th.", knows: true, good: true, title: "Mina can answer for their own changes", later: "Mina still uses an agent, and now decides what “working” means before it starts. Lena asks hard questions, and Mina begins to ask them first. On the 15th, they show you a mistake that they caught.", cost: "Mina sends in half as many changes, and it takes two hours of Lena's week. You had to take something else off Lena's list." },
    ],
    broken: {
      promise: { title: "Mina remembers what you promised", later: "The plan you made is working. Then, in February, the company stops hiring and closes a team in another office. Your team isn't affected, but Mina asks, “Did you know, when you said my job was safe?” You didn't. Now they don't know which of the things you say to believe.", cost: "The promise made that day easier. It wasn't yours to make, and you never took it back." },
          },
  },
  {
    id: "raj",
    name: "Raj",
    job: "Engineer",
    why: "Raj sends colleagues long documents that an agent wrote. Two people have told you they've stopped opening them.",
    opens: "Did you see my plan for the waiting list? It's nineteen pages, and it only took ten minutes! I've sent you three more.",
    fact: "In September you showed the team a chart of how much each person used AI. Raj was second from the bottom, and has been trying to look busy with it ever since.",
    moves: [
      { id: "more", you: "I love how keen you are. Keep them coming!", first: true, flag: "promise", says: "Will do! I've got two more nearly ready.", does: "Raj grins and opens their laptop.", trust: 1 },
      { id: "page", you: "Which page should I read first?", first: true, says: "Um. The one about, hang on. I haven't been through all of it yet, to be honest.", does: "Raj scrolls for a while.", trust: 1 },
      { id: "stop", you: "Nobody can read all of this, Raj.", first: true, says: "Oh. I was trying to help. I'll send less.", does: "Raj closes their laptop.", trust: -1 },
      { id: "obvious", you: "If you'd read it yourself, you'd have seen that it's full of mistakes.", flag: "won", says: "Right. Sorry.", does: "Raj looks at the door.", trust: -2 },
      { id: "hope", you: "What do you hope happens when you send one?", says: "That somebody tells me if it's any good, I suppose. I can't always tell.", does: "Raj thinks for a moment.", trust: 1 },
      { id: "dana", you: "Page 14 described a screen we don't have, and Dana spent a day designing for it. I wanted you to know.", says: "A whole day? I didn't read page 14. I should tell Dana I'm sorry.", does: "Raj stops smiling and finds the page.", trust: 1, mends: { says: "A whole day? But you just told me to keep them coming.” You say you shouldn't have. “OK. I should talk to Dana.", does: "Raj looks confused, and then finds the page.", trust: -1 } },
      { id: "started", you: "What got you sending so many?", tells: 3, says: "That chart you showed us in September, with how much each of us used AI. I was second from the bottom. I didn't want to be there again.", does: "Raj laughs, but not for long.", trust: 1, shy: { says: "I just like it. It's fun.", does: "Raj looks at their screen.", trust: 0 } },
    ],
    deals: [
      { id: "less", text: "Could you use AI a bit less for a while?", good: false, title: "Raj goes quiet about it", later: "Raj stops sending documents, and stops telling anybody when an agent wrote something. Last week an agent's mistake went to a clinic, and nobody had known to look for one.", cost: "Using AI wasn't the problem. Sending things unread was." },
      { id: "one", text: "Pick the best of the four, cut it to one page you'd stand behind, and show us on Thursday. I'm getting rid of that chart.", knows: true, good: true, title: "One page, and people read it", later: "Raj spends a day on it and throws away eighteen pages. The page has one good idea about the waiting list, and the team builds it. Raj starts to ask, “Would I stand behind this?”", cost: "The other three plans are never used. Raj had been proud of them, and was quiet for a few days." },
      { id: "folder", text: "Put them all in a shared folder, and people can read them when they have time.", good: false, title: "Somebody uses page 14", later: "Nobody has time. In January, a colleague's agent finds the folder and builds something from page 14, which describes a screen that doesn't exist.", cost: "The documents still haven't been read by anybody, and now they look official." },
      { id: "rule", text: "New rule, for me too: read it before you send it, and say at the top what you checked. Let's start with this one, by Thursday. And that chart is going.", knows: true, good: true, title: "Fewer documents, and people open them", later: "Raj's next one is three pages. The top says, “I've read all of this. I'm not sure about page 2.” Two people answer the same day. The rule catches you out as well, in the second week.", cost: "Everybody is a bit slower to share things, and one good idea stayed in somebody's drafts for a week." },
    ],
    broken: {
      promise: { title: "Raj doesn't know which one you meant", later: "The next document is better. But you'd also said “keep them coming”, so five more arrive by Monday. When you bring it up, Raj says, “I thought you loved them.”", cost: "You were being kind, and it wasn't true. Now you need to have the conversation again." },
      won: { title: "Raj follows the plan, and stops trying things", later: "Everything Raj sends now is short and correct. Raj also stops trying new ways of working, and doesn't mention the good one they found in January. You hear about it from another team.", cost: "You were right about the mistakes. But Raj heard that they'd been foolish, and it was your chart that had started it." },
    },
  },
];

export type Said = { move: string; you: string; says: string; does: string; change: number; trust: number; told: boolean };
export const person = (id: PersonId) => PEOPLE.find((p) => p.id === id)!;
const flagged = (p: Person, log: Said[], f: Flag) => log.some((s) => p.moves.find((m) => m.id === s.move)!.flag === f);
export const mended = (p: Person, log: Said[]) => log.some((s, i) => !!p.moves.find((m) => m.id === s.move)!.mends && flagged(p, log.slice(0, i), "promise"));
export const knows = (log: Said[]) => log.some((s) => s.told);
export const trust = (log: Said[]) => log.at(-1)?.trust ?? START;

/** What you could say now: three things to open with, and then up to four. */
export function moves(p: Person, log: Said[]): Move[] {
  if (!log.length) return p.moves.filter((m) => m.first);
  return p.moves.filter((m) => !m.first && !log.some((s) => s.move === m.id) && (!m.knows || knows(log)));
}

export function say(p: Person, log: Said[], id: string): Said[] {
  const m = p.moves.find((x) => x.id === id)!;
  const before = trust(log);
  const told = m.tells !== undefined && before >= m.tells;
  const r: Reply = m.mends && flagged(p, log, "promise") ? m.mends : m.shy && !told ? m.shy : m;
  const now = Math.max(0, Math.min(TRUST_MAX, before + r.trust));
  return [...log, { move: id, you: m.you, says: r.says, does: r.does, change: now - before, trust: now, told }];
}

export const deals = (p: Person, log: Said[]) => p.deals.filter((d) => !d.knows || knows(log));

export type End = { won: boolean; title: string; later: string; cost: string; hint?: string; /** How much they trust you by then. */ trust: number };
export function end(p: Person, log: Said[], dealId: string): End {
  const d = p.deals.find((x) => x.id === dealId)!;
  const { title, later, cost } = d;
  if (!d.good) {
    const hint = knows(log) ? `${p.name} had told you what was behind it. Your plan didn't use it.` : `There was something ${p.name} didn't tell you, and it would have changed what you did.`;
    return { won: false, title, later, cost, hint, trust: Math.max(1, Math.min(trust(log) - 1, 2)) };
  }
  const bad = flagged(p, log, "won") ? p.broken.won : flagged(p, log, "promise") && !mended(p, log) ? p.broken.promise : undefined;
  return bad ? { won: false, ...bad, trust: 1 } : { won: true, title, later, cost, trust: trust(log) };
}
