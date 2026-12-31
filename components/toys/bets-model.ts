/** "Plan the first quarter" (P1.4). Four ideas, twelve weeks of engineering time, and news at the end of each month. */
export type Id = "outlook" | "moves" | "setup" | "assistant";
export type Kind = "build" | "small";
/** What you paid for in one month, such as "build:outlook". */
export type Pick = `${Kind}:${Id}`;
export type History = Pick[][];

export const MONTHS = ["January", "February", "March"];
/** Weeks of engineering time to give out each month, and what each kind of work takes. */
export const MONTH = 4;
export const COST: Record<Kind, number> = { build: 3, small: 1 };
/** New customers who give up during setup each month, out of about 40, before the setup is fixed. */
export const GIVE_UP = 15;

export const IDEAS: { id: Id; name: string; from: string; know: string; small: string }[] = [
  {
    id: "outlook", name: "Finish the Outlook fix", from: "Two customers need it",
    know: "Bookings go missing for customers on an old Outlook server. One is Brightpath Clinics, which pays you the most: $84,000 a year. It decides on January 15 whether to renew. You'll stop supporting that server on March 31.",
    small: "List the missing bookings each day, so Support can add them by hand",
  },
  {
    id: "moves", name: "Let clients move their own appointments", from: "Six customers asked",
    know: "Today a client has to phone. The engineers think it takes 5 to 7 weeks. Until Brightpath's calendars work, each extra move is one more change they could miss.",
    small: "Try a plain page with two customers",
  },
  {
    id: "setup", name: "Save answers during setup", from: "Nobody asked, but you've seen it fail",
    know: "New customers who stop partway lose everything they typed. You tried it and it happened to you. Each month, about 15 of 40 new customers give up.",
    small: "Keep the answers by hand for 20 new customers",
  },
  {
    id: "assistant", name: "Jordan's AI assistant", from: "One customer asked",
    know: "Clients text it, and it moves their appointment. An agent built the demo in a day, and it's impressive. The engineers need about 6 weeks to make it safe to use with real calendars.",
    small: "Let three customers try the demo, with somebody watching",
  },
];

export const weeks = (picks: Pick[]) => picks.reduce((n, p) => n + COST[p.split(":")[0] as Kind], 0);
const times = (h: History, p: Pick) => h.filter((m) => m.includes(p)).length;
export const built = (h: History, id: Id) => times(h, `build:${id}`);
export const tried = (h: History, id: Id) => times(h, `small:${id}`) > 0;

/** Months of building an idea needs. A trial shows that a smaller version of the moves page is enough. */
export const needs = (h: History, id: Id) => (id === "setup" ? 1 : id === "moves" && !tried(h, id) && built(h, id) > 0 ? 3 : 2);
export const done = (h: History, id: Id) => built(h, id) >= needs(h, id);
/** Which month an idea was finished in, counting from 1, or 0. */
const doneIn = (h: History, id: Id) => h.findIndex((_, i) => done(h.slice(0, i + 1), id)) + 1;

/** Brightpath decides in the middle of January, so only January's work counts. */
export type Brightpath = "year" | "short" | "lost";
export const brightpath = (h: History): Brightpath => (h[0].includes("build:outlook") ? "year" : h[0].includes("small:outlook") ? "short" : "lost");

export const canPick = (h: History, p: Pick) => {
  const [kind, id] = p.split(":") as [Kind, Id];
  if (done(h, id) || (id === "outlook" && h.length > 0 && brightpath(h) === "lost")) return false;
  return kind === "build" || !tried(h, id);
};

export type Tone = "teal" | "amber" | "red" | "cyan" | "off";
export type News = { id: Id; tone: Tone; text: string };

/** What you learn at the end of the latest month. */
export function news(h: History): News[] {
  const now = h[h.length - 1];
  const first = h.length === 1;
  const out: News[] = [];
  const add = (id: Id, tone: Tone, text: string) => out.push({ id, tone, text });
  const b = brightpath(h);

  if (first && b === "year") add("outlook", "amber", "Brightpath saw the fix working at two of its 12 locations, and renewed for a year. It still fails at the other ten. That needs 3 more weeks.");
  if (first && b === "short") add("outlook", "amber", "Support adds Brightpath's missing bookings by hand every day. Brightpath renewed, but only for three months, to see if things get better.");
  if (first && b === "lost") add("outlook", "red", "Brightpath didn't renew. Bookings were still going missing on January 15 and you had nothing to show it. That's $84,000 a year.");
  if (first && b !== "lost") add("outlook", "cyan", "News from Brightpath: it's moving to a newer Outlook server in the middle of March. After that, it won't need the fix.");
  if (!first && now.includes("build:outlook"))
    add("outlook", "amber", done(h, "outlook") ? "The fix is finished. Brightpath will use it for about two weeks, until it changes servers." : "The fix works at two of Brightpath's 12 locations. The rest need 3 more weeks, and Brightpath changes servers in two.");
  if (!first && now.includes("small:outlook")) add("outlook", "teal", "Support now adds Brightpath's missing bookings by hand, until it changes servers.");
  if (!first && b === "year" && built(h, "outlook") === 1 && !now.includes("build:outlook"))
    add("outlook", "off", "You stopped the Outlook fix, so 3 weeks of work is set aside. Brightpath has to correct some bookings itself until it changes servers.");

  if (now.includes("small:moves"))
    add("moves", "teal", "Clients at the two customers made 41 of 80 moves themselves. Nearly all of them picked another time with the same person. So a smaller version is enough, and it takes 6 weeks in all.");
  if (now.includes("build:moves")) {
    if (done(h, "moves"))
      add("moves", "teal", `Clients can now move their own appointments.${b !== "lost" && !done(h, "outlook") ? " At Brightpath, those moves don't reach the calendars yet, so there's twice as much to correct by hand until it changes servers." : ""}`);
    else if (tried(h, "moves")) add("moves", "teal", "The page for moving appointments is half built, and on time. It needs 3 more weeks.");
    else add("moves", "amber", "This is harder than it looked. Covering every rule that customers asked for needs 6 more weeks. A smaller version needs 3, but you don't know if it would be enough.");
  }

  if (now.includes("build:setup")) add("setup", "teal", "The setup now saves every answer. About 35 of 40 new customers finish it, up from 25.");
  else if (now.includes("small:setup")) add("setup", "off", "16 of the 20 customers finished the setup. That's good, but you'd already seen the problem yourself, so you spent a week on something you mostly knew.");

  if (now.includes("small:assistant"))
    add("assistant", "off", "The assistant moved 23 of 30 appointments correctly and put 2 on the wrong day. The other 5 clients asked for a person. Most of them only wanted to see the free times and pick one.");
  if (now.includes("build:assistant"))
    add("assistant", done(h, "assistant") ? "red" : "amber", done(h, "assistant")
      ? "The assistant is live. One customer uses it, and somebody at Larkspur has to check its moves every day."
      : "With real messages, the assistant puts about 1 appointment in 15 on the wrong day, so somebody has to check them all. It needs 3 more weeks, and still only one customer wants it.");
  return out;
}

/** What it cost this month to leave something undone. */
export function waited(h: History): string[] {
  return [
    !done(h, "setup") && `${GIVE_UP} new customers gave up during setup.`,
    !done(h, "moves") && "Staff at one law firm spent about 24 hours on the phone, moving appointments.",
    !built(h, "assistant") && "Jordan asked about the assistant again.",
  ].filter((t) => t !== false);
}

export type End = "lost" | "assistant" | "nothing" | "late" | "detour" | "idle" | "thin" | "most" | "moves" | "setup";
export const GOOD: End[] = ["moves", "setup", "most"];

export function ending(h: History): End {
  const b = brightpath(h);
  const moves = done(h, "moves");
  const setup = done(h, "setup");
  if (b === "lost") return "lost";
  if (done(h, "assistant")) return "assistant";
  if (!moves && !setup) return "nothing";
  if (done(h, "outlook")) return "late";
  if (built(h, "assistant")) return "detour";
  if (moves && setup) return "most";
  if (b === "short") return "thin";
  if (h.length * MONTH - weeks(h.flat()) > 4) return "idle";
  return moves ? "moves" : "setup";
}

export const ENDS: Record<End, { title: string; text: string }> = {
  moves: {
    title: "A good quarter: clients can move their own appointments.",
    text: "Six customers got what they asked for, and Brightpath is staying for a year. You paid for it with the setup, which still loses people's answers.",
  },
  setup: {
    title: "A good quarter: new customers get through the setup.",
    text: "More of the people who sign up will stay, and Brightpath is staying for a year. You paid for it with the six customers whose clients still have to phone to move an appointment.",
  },
  most: {
    title: "A good quarter, with a risk: you finished two things.",
    text: "You did it by not paying for the Outlook fix. Support did extra work by hand for weeks, and your biggest customer only renewed for three months. It decides again in April.",
  },
  lost: {
    title: "You lost your biggest customer.",
    text: "Brightpath had a date, and the other ideas didn't. Even one week spent on its missing bookings would have kept it talking to you.",
  },
  assistant: {
    title: "You built the assistant, and one customer uses it.",
    text: "It took half of your twelve weeks. It was easy to start because the demo already worked, but the demo couldn't tell you how many customers wanted it.",
  },
  nothing: {
    title: "Everyone was busy, and customers got nothing new.",
    text: "The weeks went on trials and on work that isn't finished. Look at what each idea still needs before you start it, and leave yourself time to finish one.",
  },
  late: {
    title: "You finished the fix just before it stopped mattering.",
    text: "In January you learned that Brightpath would change servers in March. The last 3 weeks of work on the fix could have gone to something customers will still be using in summer.",
  },
  detour: {
    title: "You did finish something, but the assistant cost you 3 weeks.",
    text: "Stopping it was right. A one-week trial would have told you the same thing, and left time for something else.",
  },
  idle: {
    title: "You had time left that you didn't use.",
    text: "Brightpath is staying and you finished something. But engineers had weeks free while customers were waiting for something you could have started.",
  },
  thin: {
    title: "You took a risk with Brightpath, and didn't get much for it.",
    text: "Your biggest customer only renewed for three months, because all it got was help by hand. That can be worth it if it frees time for more than one other thing, and here you finished one.",
  },
};

export type Fate = { id: Id; tone: Tone; label: string; text: string };
/** Where each idea stands on March 31, including the ones you didn't pay for. */
export function fates(h: History): Fate[] {
  const b = brightpath(h);
  const givenUp = GIVE_UP * (doneIn(h, "setup") || h.length);
  const mb = built(h, "moves");
  const row = (id: Id, tone: Tone, label: string, text: string): Fate => ({ id, tone, label, text });
  return [
    b === "lost" ? row("outlook", "red", "Too late", "Brightpath left in January, and took $84,000 a year with it.")
    : done(h, "outlook") ? row("outlook", "amber", "Finished", "It took 6 weeks. Everyone who needed it has now moved off the old server.")
    : built(h, "outlook") ? row("outlook", "off", "Stopped", `3 weeks of work won't be used.${b === "year" ? " But it won you a year with Brightpath, so it was right to start it and right to stop." : " Brightpath had already said it was changing servers when you started."}`)
    : row("outlook", "amber", "Done by hand", "Support added bookings by hand until the middle of March. Brightpath decides again in April."),
    done(h, "moves") ? row("moves", "teal", "Finished", mb === 3 ? "It took 9 weeks, with every rule that anyone asked for. A trial would have shown you that a smaller version was enough." : "The smaller version is live. It took 6 weeks, and a trial to find out it was enough.")
    : mb ? row("moves", "amber", "Half built", `${mb * COST.build} weeks of work, and nothing customers can use yet. It needs ${(needs(h, "moves") - mb) * COST.build} more.`)
    : row("moves", "off", tried(h, "moves") ? "Only tried" : "Not done", `Clients at ${tried(h, "moves") ? "every customer but two" : "all your customers"} still have to phone to move an appointment.`),
    row("setup", done(h, "setup") ? "teal" : "off", done(h, "setup") ? "Finished" : "Not done", `${givenUp} new customers gave up ${done(h, "setup") ? "before the setup could save their answers. Far fewer do now." : "during setup in these three months, and it'll be the same in April."}`),
    done(h, "assistant") ? row("assistant", "red", "Finished", "One customer uses it, and somebody checks its moves every day.")
    : built(h, "assistant") ? row("assistant", "off", "Half built", "3 weeks of work that nobody will use.")
    : row("assistant", "off", tried(h, "assistant") ? "Only tried" : "Not done", "Jordan is disappointed, and one customer is still waiting. Nobody left because of it."),
  ];
}
