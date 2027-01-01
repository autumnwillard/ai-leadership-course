/**
 * "Plan the second quarter" (P1.4). The same twelve weeks, but now few customers ask for the AI assistant and the
 * ones who tried it used it every day. Refusing it again costs customers, and so does building all of it at once.
 */
export type Id = "assistant" | "colors" | "reminders";
/** thin: only the simple moves. full: every message a client might send. */
export type Kind = "thin" | "full" | "build" | "small";
export type Pick = `${Kind}:${Id}`;
export type History = Pick[][];

export const MONTHS = ["April", "May", "June"];
export const MONTH = 4;
export const COST: Record<Kind, number> = { thin: 3, full: 3, build: 3, small: 1 };
/** What the two customers who leave paid: 50 seats each on the Team plan, at $12 a month. */
export const LOST = 2 * 50 * 12 * 12;
/** Simple moves in June that you said you'd need to see, and how many there were. */
export const BAR = 60;
export const MOVED = 81;

export const IDEAS: { id: Id; name: string; from: string; know: string; did: string[]; options: { pick: Pick; label: string }[] }[] = [
  {
    id: "colors", name: "Color-code appointments", from: "Fourteen customers asked",
    know: "Each kind of appointment would get its own color on the calendar.",
    did: ["Four of the fourteen tried a rough version for two weeks in March. All four chose their colors on the first day. By the second week, one of them was still using it.", "Most of them only want to see which visits are for new clients."],
    options: [{ pick: "build:colors", label: "Build it this month" }, { pick: "small:colors", label: "Add a “New client” label instead" }],
  },
  {
    id: "reminders", name: "Stop sending reminders twice", from: "Two customers complained",
    know: "Since February, some clients get every reminder two times.",
    did: ["It happens to about 300 clients a week. About 10 of them a week reply STOP, and then they don't get any reminders at all."],
    options: [{ pick: "build:reminders", label: "Fix it this month" }],
  },
  {
    id: "assistant", name: "Jordan's AI assistant", from: "Three customers asked",
    know: "Clients text it, and it moves their appointment. You turned it down in December.",
    did: [
      "All three customers used the hand-run version every working day in March. 140 clients sent a text, mostly after closing time, when nobody used to read them. 90 only wanted another time, and got one. Before, most clients like that just missed their appointment.",
      "Marcus gave the same 140 texts to the AI. It got 88 of those 90 right, but only 30 of the other 50.",
      "Another company now sells something like it. It has made two of the three an offer, and they'll decide at the end of May.",
    ],
    options: [
      { pick: "thin:assistant", label: "Build a small version: simple moves only, and a person gets the rest" },
      { pick: "full:assistant", label: "Build all of it, for any message" },
      { pick: "small:assistant", label: "Agree what result you need by June 30, and set up the count" },
    ],
  },
];

export const weeks = (picks: Pick[]) => picks.reduce((n, p) => n + COST[p.split(":")[0] as Kind], 0);
const times = (h: History, p: Pick) => h.filter((m) => m.includes(p)).length;
const thin = (h: History) => times(h, "thin:assistant");
const full = (h: History) => times(h, "full:assistant");
export const counted = (h: History) => times(h, "small:assistant") > 0;
/** Months of building each idea needs. All of the assistant would take four, so it can't be done by June. */
const NEEDS: Record<Id, number> = { assistant: 2, colors: 2, reminders: 1 };
const FULL = 4;
export const done = (h: History, id: Id) => (id === "assistant" ? thin(h) : times(h, `build:${id}`)) >= NEEDS[id];
/** The small version has to be there by the end of May, when two customers decide and the month you can measure starts. */
export const inTime = (h: History) => done(h.slice(0, 2), "assistant");
export const left = (h: History) => h.length >= 2 && !inTime(h);

export const canPick = (h: History, p: Pick) => {
  const [kind, id] = p.split(":") as [Kind, Id];
  if (kind === "small") return !times(h, p) && !(id === "colors" && done(h, id));
  return !done(h, id) && !(kind === "full" && thin(h) > 0);
};
/** Building that hasn't led to anything customers can use. */
export const unused = (h: History, p: Pick) => p.startsWith("full") || (!p.startsWith("small") && !done(h, p.split(":")[1] as Id));

const wk = (months: number) => `${months * 3} weeks`;
/** How much building an idea has had and still needs, in months. */
export function progress(h: History, id: Id): { text: string; total: number; on: number } {
  if (done(h, id)) return { text: id === "assistant" ? "The small version is finished" : "Finished", total: NEEDS[id], on: NEEDS[id] };
  if (id === "assistant" && full(h) && !thin(h))
    return { text: `${wk(full(h))} spent on all of it, ${wk(FULL - full(h))} to go. A small version would take 6`, total: FULL, on: full(h) };
  const on = id === "assistant" ? thin(h) : times(h, `build:${id}`);
  if (on) return { text: `${wk(on)} spent, ${wk(NEEDS[id] - on)} to go`, total: NEEDS[id], on };
  return { text: id === "assistant" ? "About 6 weeks for a small version, or 12 for all of it" : `About ${wk(NEEDS[id])} to build`, total: NEEDS[id], on };
}

export type Tone = "teal" | "amber" | "red" | "cyan" | "off";
export type News = { id: Id; tone: Tone; text: string };

/** What you learn at the end of the latest month. */
export function news(h: History): News[] {
  const now = h[h.length - 1];
  const out: News[] = [];
  const add = (id: Id, tone: Tone, text: string) => out.push({ id, tone, text });

  if (now.includes("thin:assistant"))
    add("assistant", "teal", done(h, "assistant")
      ? "The small version is ready. It offers the client a new time, and moves the appointment only when they say yes. Anything else goes to the front desk."
      : "The small version moves simple appointments correctly in tests, and passes on the texts it can't handle. It needs 3 more weeks.");
  if (now.includes("full:assistant"))
    add("assistant", "amber", `Nothing is ready for customers yet. The engineers are working on the hard messages, such as one parent moving three children, and the AI still gets many of them wrong. It needs ${wk(FULL - full(h))} more.`);
  if (now.includes("small:assistant"))
    add("assistant", "teal", `You've written it down: at least ${BAR} appointments moved in June, and none without the client's yes. On June 30 you'll carry on or stop.`);
  if (h.length === 1)
    add("assistant", now.includes("thin:assistant") ? "teal" : "amber", now.includes("thin:assistant")
      ? "You could promise the three customers a date: June 1. The two with an offer from the other company say they'll wait for it."
      : "The two customers with an offer from the other company ask when yours is coming. You don't have a date for them.");
  if (h.length === 2) {
    if (left(h)) add("assistant", "red", `Two of the three customers that tried the assistant have moved to the other company. Together they paid $${LOST.toLocaleString("en-US")} a year.`);
    else {
      add("assistant", "teal", "All three customers that tried it are staying, and they start using it on June 1.");
      if (!counted(h)) add("assistant", "cyan", "Marcus asks how you'll decide on June 30 whether to offer it to more customers.");
    }
  }
  if (now.includes("build:reminders")) add("reminders", "teal", "It's fixed. Each client gets a reminder once.");
  if (now.includes("build:colors"))
    add("colors", "amber", done(h, "colors") ? "Colors are live. All fourteen customers thanked you, and after the first week three were still using them." : "Colors are half built. They need 3 more weeks.");
  if (now.includes("small:colors")) add("colors", "teal", "The label is live. Nine of the fourteen say that it's all they needed.");
  return out;
}

/** What it cost this month to leave something undone. */
export function waited(h: History): string[] {
  return [
    !done(h, "reminders") && "About 300 clients a week still got every reminder twice.",
    !done(h, "assistant") && "Nobody read the texts that came in after closing time.",
    !done(h, "colors") && !times(h, "small:colors") && "Some of the fourteen customers asked about colors again.",
  ].filter((t) => t !== false);
}

export type End = "bet" | "uncounted" | "twice" | "late" | "everything" | "dropped" | "no";
export const GOOD: End[] = ["bet"];
export const CLOSE: End[] = ["uncounted", "twice", "late"];

export function ending(h: History): End {
  if (inTime(h)) return !counted(h) ? "uncounted" : done(h, "reminders") ? "bet" : "twice";
  if (done(h, "assistant")) return "late";
  if (full(h) > 1) return "everything";
  return full(h) || thin(h) ? "dropped" : "no";
}

export const ENDS: Record<End, { title: string; text: string }> = {
  bet: {
    title: "A good quarter: you said yes to the AI, and you know how it went.",
    text: "You built the part that it does well, in time for a full month of use, and agreed beforehand what would count as working. You paid for it with two more months of double reminders, and with the colors that fourteen customers asked for.",
  },
  uncounted: {
    title: "It's live, but you can't tell if it's working.",
    text: "The three customers like it, and Jordan wants to offer it to everybody. Nobody agreed what result you needed, and nobody counted. One week spent on that would have let you decide today.",
  },
  twice: {
    title: "The AI was a good bet, but the reminders are still broken.",
    text: "By the end of May the assistant had what it needed. June was the time to fix the reminders, and every week about 10 more clients stop getting any.",
  },
  late: {
    title: "You built the right thing a month too late.",
    text: "It went live on June 30. Two of the three customers that wanted it had already left, and you don't have a month of use to learn from.",
  },
  everything: {
    title: "You said yes to all of it, and customers got none of it.",
    text: "The AI was already good at the simple moves, and a small version could have been live on June 1. The hard messages used up the time, and two of the three customers didn't wait.",
  },
  dropped: {
    title: "You started the assistant, and customers never got it.",
    text: "Two of the three that tried it left at the end of May. They had a date to decide by, so this idea needed April and May.",
  },
  no: {
    title: "You said no again, and this time it was a mistake.",
    text: "Few customers asked for the assistant, but the ones who tried it used it every day. Two of them wanted it enough to change companies. Look again at what customers did with each idea.",
  },
};

export type Fate = { id: Id; tone: Tone; label: string; text: string };
/** Where each idea stands on June 30. */
export function fates(h: History): Fate[] {
  const row = (id: Id, tone: Tone, label: string, text: string): Fate => ({ id, tone, label, text });
  const gone = `Two customers left, and took $${LOST.toLocaleString("en-US")} a year with them.`;
  const b = times(h, "build:colors");
  const fixedIn = h.findIndex((m) => m.includes("build:reminders"));
  return [
    inTime(h)
      ? counted(h)
        ? row("assistant", "teal", "Live, and measured", `It moved ${MOVED} appointments in June, and you'd said ${BAR}. Twice it offered a wrong day, and the client said no. Next you can offer it to twenty more customers. With fewer than ${BAR}, you'd have stopped after 6 weeks of building and not 12.`)
        : row("assistant", "amber", "Live, not measured", "Three customers use it. You don't know how many appointments it moved, or how many it got wrong.")
      : done(h, "assistant") ? row("assistant", "amber", "Live today", gone)
      : full(h) || thin(h) ? row("assistant", "red", "Not finished", `${wk(full(h) + thin(h))} of work, and nothing that customers can use. ${gone}`)
      : row("assistant", "red", "Not built", gone),
    fixedIn >= 0
      ? row("reminders", "teal", "Fixed", fixedIn ? `It waited until ${MONTHS[fixedIn]}. Until then, about 10 clients a week stopped all their reminders.` : "You fixed it in April, so few clients were bothered for long.")
      : row("reminders", "red", "Not fixed", "About 300 clients a week still get every reminder twice, and about 10 a week stop them all."),
    done(h, "colors") ? row("colors", "amber", "Finished", "It took 6 weeks. Fourteen customers asked for it, and three use it.")
    : times(h, "small:colors") ? row("colors", "teal", "A label instead", `Nine of the fourteen say that it's all they needed.${b ? " The 3 weeks spent on colors won't be used." : ""}`)
    : b ? row("colors", "amber", "Half built", "3 weeks of work, and nothing that customers can use yet.")
    : row("colors", "off", "Not done", "Fourteen customers are still asking. None of them has left."),
  ];
}
