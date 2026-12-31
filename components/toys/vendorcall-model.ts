/** "Thirty minutes with Wren" (J2.3). A sales call: what you ask, and how, decides what you know when you have to choose. */
export const MINUTES = 30;

/** 0: answers by the book. 1: friendly, and selling. 2: talks to you like a colleague. */
export type Mood = 0 | 1 | 2;
export type Topic = "cases" | "people" | "data" | "price" | "wrong" | "leave";
export type Fact = Topic | "paper" | "busy" | "deleted" | "held" | "list" | "trial";
type Kind = "plain" | "vague" | "hard";
type Line = {
  ask: string;
  kind: Kind;
  says: string;
  does: string;
  gives?: Fact;
  /** What Wren says instead while they're still selling. */
  selling?: string;
};
export const TOPICS: Record<Topic, { label: string; ways: [Line, Line, Line]; next: [Line, Line] }> = {
  cases: {
    label: "How well it works",
    ways: [
      { ask: "How accurate is it?", kind: "vague", says: "Very. Our customers see 97%, and they love it. One of them called it magic!", does: "Wren brings up a page of customer logos." },
      { ask: "Could you run it on 50 of our own old books, with the names taken out, including some that went wrong for us?", kind: "plain", says: "Yes. Send them tonight and you'll have the results before you decide. I should say that the book in the demo was a tidy spreadsheet. Yours won't all be.", does: "Wren writes down “50 books” and looks pleased to have something to do.", gives: "cases" },
      { ask: "The demo was perfect. What did you do to make it look that good?", kind: "hard", says: "Nothing was faked, if that's what you mean. It was our standard demo.", does: "Wren sits back from the camera." },
    ],
    next: [
      { ask: "If you were us, which books wouldn't you send yet?", kind: "plain", says: "Photos of paper diaries. It misreads handwriting. I'd start with the spreadsheets and keep doing the paper ones by hand for now.", selling: "Honestly? I'd send you all of them. It copes with anything.", does: "Wren thinks before answering.", gives: "paper" },
      { ask: "So the demo was misleading?", kind: "hard", says: "It was a demo. It showed what the product does.", does: "Wren's smile goes." },
    ],
  },
  people: {
    label: "Who does the work",
    ways: [
      { ask: "Which parts does the AI do, and which parts do people do?", kind: "plain", says: "The AI reads every book. Then somebody on our team checks the entries it wasn't sure of. Right now that's about 4 books in 10.", does: "Wren draws two boxes on a notepad and holds it up.", gives: "people" },
      { ask: "Is it all done by AI?", kind: "vague", says: "It's powered by AI from start to finish, yes.", does: "Wren nods quickly." },
      { ask: "It's really just people typing, isn't it?", kind: "hard", says: "No. It's an AI product. I can send you our technical overview.", does: "Wren looks at something off screen." },
    ],
    next: [
      { ask: "Come on, isn't that a bit dishonest?", kind: "hard", says: "It's in our documents. We don't hide it.", does: "Wren folds their arms." },
      { ask: "What happens to those books in your busiest month?", kind: "plain", says: "They wait. Last January some took four days. We've hired since then, but I'd want a deadline in writing if I were you.", selling: "We scale up. It's never been a problem.", does: "Wren winces a little.", gives: "busy" },
    ],
  },
  data: {
    label: "Our clients' data",
    ways: [
      { ask: "Is our data safe with you?", kind: "vague", says: "Absolutely. We take security very seriously, and we have the certificates to prove it.", does: "Wren gives a thumbs-up." },
      { ask: "How do we know you aren't selling it?", kind: "hard", says: "We aren't, and our terms say so. Your lawyers can read them.", does: "Wren's voice goes flat." },
      { ask: "Where do our clients' names go, who can see them, and how long do you keep them?", kind: "plain", says: "They go to our servers and to the company that runs the AI model. The people who check can see them. We keep books for 12 months, and we use them to improve the product unless you tell us not to.", does: "Wren counts the places off on their fingers.", gives: "data" },
    ],
    next: [
      { ask: "Could the contract say that ours are deleted after 30 days and never used to improve the product?", kind: "plain", says: "Yes to both. Two other customers have that. Your legal team should look at the exact words with ours.", selling: "I'm sure we can work something out once you've signed.", does: "Wren makes a note.", gives: "deleted" },
      { ask: "And you were going to tell us that when?", kind: "hard", says: "It's on page six of the terms.", does: "Wren looks down at the desk." },
    ],
  },
  price: {
    label: "The price",
    ways: [
      { ask: "Your price is a joke, isn't it?", kind: "hard", says: "It's our price. Other customers think it's fair.", does: "Wren stops smiling." },
      { ask: "For 60 books a month, what would we pay this year, and what would we pay when we renew?", kind: "plain", says: "$20 a book in the first year, and at least $1,000 a month. When you renew, it goes to our normal price, which is $35.", does: "Wren reads it from the price list and says the last part more quietly.", gives: "price" },
      { ask: "Can you do anything on the price?", kind: "vague", says: "I could take 10% off if you sign by Friday.", does: "Wren brightens up. They were ready for that one." },
    ],
    next: [
      { ask: "Is that how you get people? Cheap first, then you put it up?", kind: "hard", says: "It's a normal discount for new customers.", does: "Wren glances at the clock." },
      { ask: "By hand, a book costs us about $30. Could you put a top price for the second year in writing?", kind: "plain", says: "I'd need my manager's OK, but $24 should be possible. They'd sooner keep you than lose you over that.", selling: "Let's get you started first. We can talk about renewal next year.", does: "Wren types a message to somebody.", gives: "held" },
    ],
  },
  wrong: {
    label: "When it gets one wrong",
    ways: [
      { ask: "If it moves an appointment to the wrong time, who notices, and who puts it right?", kind: "plain", says: "Your clinic would probably notice first, when the client turns up. Tell us, and we redo the book within two working days, for free.", does: "Wren doesn't enjoy saying it.", gives: "wrong" },
      { ask: "What happens if it makes a mistake?", kind: "vague", says: "That's very rare, and our support team is amazing.", does: "Wren smiles." },
      { ask: "Will you pay us when it ruins a clinic's week?", kind: "hard", says: "Our terms cover that. I can't promise anything on a call.", does: "Wren chooses the words carefully." },
    ],
    next: [
      { ask: "Is there a way for us to find out before the clinic does?", kind: "plain", says: "There is. Every book comes with a list of the entries it wasn't sure of. Hardly anyone opens it. You should.", selling: "You won't need one. Trust me.", does: "Wren leans in.", gives: "list" },
      { ask: "So clinics are doing your testing for you?", kind: "hard", says: "I wouldn't put it like that.", does: "Wren goes quiet." },
    ],
  },
  leave: {
    label: "Stopping",
    ways: [
      { ask: "Are we locked in?", kind: "vague", says: "Nobody ever wants to leave!", does: "Wren laughs." },
      { ask: "You're hoping we forget to cancel, aren't you?", kind: "hard", says: "The notice period is in the contract, like everybody's.", does: "Wren doesn't laugh." },
      { ask: "If we want to stop after a year, what do we have to do, and by when?", kind: "plain", says: "Tell us in writing 90 days before the year ends. If you don't, it renews for another year. People do miss that date.", does: "Wren reads out the clause.", gives: "leave" },
    ],
    next: [
      { ask: "Sounds like a trap to me.", kind: "hard", says: "It's a standard term.", does: "Wren shrugs." },
      { ask: "Would you do a short paid trial first, and write down what counts as a pass?", kind: "plain", says: "I'd get in trouble for offering it, but yes. Six weeks for $1,500. I'd rather do that than have a customer who's unhappy by March.", selling: "The year is the best value, so that's what I'd recommend.", does: "Wren lowers their voice.", gives: "trial" },
    ],
  },
};
const IDS = Object.keys(TOPICS) as Topic[];

type Open = { id: "open"; ask: string; says: string; does: string; cost: number; mood: Mood };
const OPENINGS: Open[] = [
  { id: "open", ask: "Sure, take us through your slides.", says: "Great! So, our story began in a small office with one very tired receptionist...", does: "Wren shows 24 slides. They're nice slides.", cost: 10, mood: 1 },
  { id: "open", ask: "I have to tell my boss yes or no this week, and I'm worried about our messier books. Could we use the time for my questions?", says: "Of course. That's more useful for me, too. Ask me anything.", does: "Wren closes the slides.", cost: 2, mood: 2 },
  { id: "open", ask: "I've seen plenty of demos like yours, and most of them fall apart. Convince me.", says: "OK. Well. I can send you our case studies.", does: "Wren's shoulders go up.", cost: 1, mood: 0 },
];
/** Saying why you're asking. It works on a Wren who's still selling, and on one you've put off. */
const WHY = { ask: "Can I tell you why I'm asking? If this goes badly, new clinics lose appointments, so I need to know where it struggles.", says: "That helps. OK, I'll be straight with you.", does: "Wren puts the sales notes down.", cost: 3 };
const MEND = { ask: "Sorry, that came out wrong. If this goes badly, new clinics lose appointments, so I need to know where it struggles.", says: "That's fair. I'd want to know that, too. Go on.", does: "Wren's shoulders come down.", cost: 3 };
const FORMAL = "I'll send you the document that covers that.";

export type MoveId = `open:${number}` | "mend" | `${Topic}:${number}` | `${Topic}+${number}`;
export type Turn = { move: MoveId; you: string; says: string; does: string; cost: number; mood: Mood; kind: Kind; gives?: Fact };
export type Choice = { id: MoveId; ask: string; cost: number };

const COST = { plain: 5, vague: 3, hard: 3 };
const FOLLOW = 4;
export const left = (log: Turn[]) => MINUTES - log.reduce((n, t) => n + t.cost, 0);
export const moodNow = (log: Turn[]): Mood => log.at(-1)?.mood ?? 1;
export const facts = (log: Turn[]) => new Set(log.flatMap((t) => t.gives ?? []));
const fits = (log: Turn[]) => (c: Choice) => c.cost <= left(log);

export const openings = (): Choice[] => OPENINGS.map((o, i) => ({ id: `open:${i}`, ask: o.ask, cost: o.cost }));

const topicOf = (t?: Turn) => IDS.find((id) => t?.move.startsWith(id));
/** A line is used up once Wren has given their own answer to it. */
const used = (log: Turn[], id: MoveId) => log.some((t) => t.move === id && t.says !== FORMAL);

/** What follows on from Wren's last answer, and a way to be plain about why you're asking. */
export function followUps(log: Turn[]): Choice[] {
  if (!log.length) return [];
  const topic = topicOf(log.findLast((t) => t.move !== "mend"));
  const open = topic && facts(log).has(topic) && !facts(log).has(TOPICS[topic].next.find((l) => l.gives)!.gives!);
  const next = open ? TOPICS[topic].next.map((l, i): Choice => ({ id: `${topic}+${i}`, ask: l.ask, cost: FOLLOW })).filter((c) => !used(log, c.id)) : [];
  const mood = moodNow(log);
  if (mood < 2) next.push({ id: "mend", ask: (mood ? WHY : MEND).ask, cost: MEND.cost });
  return next.filter(fits(log));
}
/** The ways to raise a subject. Once you've had a real answer, there's nothing left to raise. */
export function waysTo(log: Turn[], topic: Topic): Choice[] {
  if (facts(log).has(topic)) return [];
  return TOPICS[topic].ways.map((l, i): Choice => ({ id: `${topic}:${i}`, ask: l.ask, cost: COST[l.kind] })).filter((c) => !used(log, c.id) && fits(log)(c));
}
export const topicsLeft = (log: Turn[]) => IDS.filter((t) => waysTo(log, t).length > 0);
export const isOver = (log: Turn[]) => log.length > 0 && !followUps(log).length && !topicsLeft(log).length;

export function say(log: Turn[], id: MoveId): Turn[] {
  const mood = moodNow(log);
  if (id === "mend") {
    const { ask, says, does, cost } = mood ? WHY : MEND;
    return [...log, { move: id, you: ask, says, does, cost, mood: 2, kind: "plain" }];
  }
  const follow = id.includes("+");
  const [topic, n] = id.split(/[:+]/) as [Topic | "open", string];
  if (topic === "open") {
    const o = OPENINGS[+n];
    return [...log, { move: id, you: o.ask, says: o.says, does: o.does, cost: o.cost, mood: o.mood, kind: o.mood === 2 ? "plain" : o.mood ? "vague" : "hard" }];
  }
  const l = TOPICS[topic][follow ? "next" : "ways"][+n];
  const turn: Turn = { move: id, you: l.ask, says: l.says, does: l.does, cost: follow ? FOLLOW : COST[l.kind], mood: l.kind === "hard" ? 0 : mood, kind: l.kind, gives: l.gives };
  if (l.kind !== "hard" && mood === 0) Object.assign(turn, { says: FORMAL, does: "Wren is polite, and gives nothing away.", gives: undefined });
  else if (l.selling && mood === 1) Object.assign(turn, { says: l.selling, does: "Wren is back to selling.", gives: undefined });
  return [...log, turn];
}

/** What goes in your notes. */
export const NOTES: Record<Fact, string> = {
  cases: "They'll run 50 of our own books before we decide.",
  paper: "Wren wouldn't send them our paper diaries yet.",
  people: "People at Bookferry check about 4 books in 10.",
  busy: "In a busy month, some books take four days.",
  data: "They keep clients' names for 12 months, and use them to improve the product.",
  deleted: "They'd agree to delete ours after 30 days. Legal has to check the wording.",
  price: "$20 a book now, at least $1,000 a month, and $35 a book when we renew.",
  held: "They could probably cap the second year at $24.",
  wrong: "The clinic would notice a mistake first. Bookferry redoes the book in two days.",
  list: "Each book comes with a list of entries the AI wasn't sure of.",
  leave: "It renews for a year unless we write 90 days before.",
  trial: "They'd do six weeks for $1,500, with a pass mark in writing.",
};
/** The 50 books Bookferry ran, if you asked. */
export const RESULTS = { sheets: { n: 35, right: 34 }, paper: { n: 15, right: 6 } };

export type Decision = "sign" | "trial" | "walk";
export type End = { good: boolean; title: string; text: string; cost: string; hint?: string; also: string[] };

/** Three months later. No choice is always right: each one needs you to have found out certain things. */
export function threeMonths(log: Turn[], d: Decision): End {
  const f = facts(log);
  const has = (...x: Fact[]) => x.every((i) => f.has(i));
  const also: string[] = [];
  if (d !== "walk" && has("cases", "data")) {
    if (has("list")) also.push("Your team opens the list of entries the AI wasn't sure of, and has fixed six before the clinic saw them.");
    if (has("busy")) also.push("You had a two-day deadline written in, so your books didn't wait in the January rush.");
    else if (has("people")) also.push("In January, some books took four days. You knew that people check them, but you hadn't asked what happens when they're busy.");
  }
  const legal = "It was going well until Legal found out that people at Bookferry can see clients' names, and that the company keeps them for a year. They stopped everything while the two sides argue about the contract.";

  if (d === "walk") {
    if (has("price") && (has("cases") || has("people")))
      return {
        good: true, also, title: "You said no, and Gwen understood why",
        text: `You showed Gwen that a book costs $30 by hand and ${has("held") ? "about $24 with Bookferry, which isn't much to gain for a year's contract" : "would cost $35 from the second year"}${has("cases") ? ". You also showed them that 9 of your 15 paper diaries came back wrong" : ". People would still be checking 4 in 10, too"}. Your team made a template for clinics that have a spreadsheet, and that has taken care of about half the books.`,
        cost: "Two people still spend about 30 hours a month moving the rest by hand. Clinics with a paper diary wait as long as they did before, and Gwen is a little disappointed.",
      };
    return {
      good: false, also, title: "You're on the same call with another vendor",
      text: "You told Gwen that you didn't trust it. They asked what you'd found out, and you didn't have much to show. Two weeks later they saw another good demo, so here you are again. Bookferry might have been fine. You don't know.",
      cost: "Three months, and new clinics still wait five days for their appointments.",
      hint: "A no needs evidence as well. Find out what it would cost once the discount ends, and either how it does on your own books or who really does the work.",
    };
  }
  if (!has("cases"))
    return d === "sign"
      ? {
          good: false, also, title: "Clinics are finding the mistakes for you",
          text: "The spreadsheets go well. But 18 of your 60 books a month are photos of paper diaries, and more than half of those come back with appointments at the wrong time. Clinics find out when a client turns up. Your team now checks every book, which takes nearly as long as moving it by hand.",
          cost: "You've signed for a year, so nine months are left to pay.",
          hint: "Wren didn't hide this from you. The demo used a tidy spreadsheet, and nobody asked how it would do on your own books.",
        }
      : {
          good: false, also, title: "The trial ended, and nobody can say if it passed",
          text: "Bookferry suggested starting with some easy books, and they went well. Then a paper diary went badly. Gwen says that seven good ones out of eight is a pass. Your team says it isn't. You hadn't agreed on which books to try, or how many had to be right.",
          cost: "$1,500, six weeks, and an argument.",
          hint: "A trial only settles something if it uses books like yours, good and bad. Ask to have some of your own tried before you agree to anything.",
        };
  if (!has("data"))
    return {
      good: false, also, title: "Legal has stopped it", text: legal,
      cost: d === "sign" ? "You're paying at least $1,000 a month for something you aren't using." : "$1,500, and no result. The trial stopped in its second week.",
      hint: "You asked the right thing about how well it works. You didn't find out where your clients' names go, and that can stop a trial as well.",
    };
  if (d === "trial")
    return {
      good: true, also, title: "It passed on spreadsheets and failed on paper",
      text: "You wrote down which books to try, how many had to be right, and what happens to the names. Spreadsheets passed easily, so Bookferry now moves those. Paper diaries didn't pass, so your team still does them, and nobody argued about it.",
      cost: `$1,500 and six weeks. Gwen had wanted it running before the busy weeks in January, and it wasn't.${has("price") ? " You settled next year's price before you went on." : " You also learned about the $35 renewal price late, from the full contract, and had to argue about it then."}`,
    };
  if (!has("price"))
    return {
      good: false, also, title: "It works, and next year it costs more than doing it by hand",
      text: "You signed for the spreadsheets only, and they're going well. Then Dev, who works in Finance, read the contract while planning next year. The price goes from $20 to $35 a book when it renews. Moving one by hand costs you about $30.",
      cost: "You have to bargain again, now that your team depends on it.",
      hint: "A first-year price is a discount. Ask what you'd pay at your volume when you renew.",
    };
  return {
    good: true, also, title: "Clinics with a spreadsheet start the same day",
    text: "Your 50 books showed that it's good at spreadsheets and bad at paper, so you signed for spreadsheets only. You had the second-year price and the rules about clients' names written in. Legal took a week to agree on the wording.",
    cost: `You've promised to pay at least $1,000 a month for a year, and you send about 42 books, so each one really costs $24.${has("leave") ? " The date to give notice is in your calendar." : " It also renews by itself unless you give notice 90 days before, and nobody has noticed that yet."}`,
  };
}
