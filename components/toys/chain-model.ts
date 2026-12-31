/** "Take the machine apart" (J3.1). Give each step of a job to a program, AI or a person, then drop 100 orders in and see where they get stuck. */
export type Worker = "program" | "ai" | "person";
export type Step = "read" | "add" | "spot" | "answer";
export type Machine = Record<Step, Worker>;

export const WORKERS: Worker[] = ["program", "ai", "person"];
export const STEPS: Step[] = ["read", "add", "spot", "answer"];
export const START: Machine = { read: "ai", add: "ai", spot: "ai", answer: "ai" };

/** Minutes of Ilse's time before the van leaves, and how many orders may go wrong. */
export const MINUTES = 90;
export const MAX_WRONG = 3;
/** Minutes of a person's time for each order, and dollars for each time AI is asked. Steps get only the orders that reach them. */
export const TIME: Record<Step, number> = { read: 2, add: 1, spot: 1, answer: 5 };
export const ASK: Record<Step, number> = { read: 0.02, add: 0.02, spot: 0.02, answer: 0.05 };
export const WAGE = 0.5; // dollars a minute

const PRICE = { blue: 24, cheddar: 18, goat: 6, washed: 15 };
const NAME = { blue: "kg Old Blue", cheddar: "kg Hill Cheddar", goat: "goat logs", washed: "Washed Rinds" };
type Cheese = keyof typeof PRICE;
type Items = Partial<Record<Cheese, number>>;
export const RULE = { from: 180, off: 0.1, van: 8 };
export function total(items: Items) {
  const sum = Object.entries(items).reduce((s, [k, n]) => s + PRICE[k as Cheese] * n, 0);
  return (sum >= RULE.from ? sum * (1 - RULE.off) : sum) + RULE.van;
}
export const dollars = (n: number) => `$${n.toLocaleString("en-US", Number.isInteger(n) ? {} : { minimumFractionDigits: 2 })}`;
export const list = (items: Items) => Object.entries(items).map(([k, n]) => `${n} ${NAME[k as Cheese]}`).join(", ");

export type Kind = "form" | "big" | "typo" | "owes" | "plain" | "usual" | "long" | "chatty" | "misread" | "soap" | "closing";
type Order = {
  count: number;
  /** What the customer sent. `form` means they filled in the four boxes of the order form. */
  text: string;
  form?: boolean;
  items: Items;
  /** What AI writes down, if it gets it wrong. */
  misread?: Items;
  /** What AI makes of the total, if it gets it wrong. */
  wrongSum?: number;
  /** Which spotters stop it, and why. */
  program?: string;
  ai?: string;
  /** Set for the orders that need more than a confirmation. */
  odd?: { missed: string; ai: string; aiOk?: boolean; person: string };
};

export const ORDERS: Record<Kind, Order> = {
  form: { count: 28, form: true, text: "Order form: 2 kg Old Blue, 6 goat logs", items: { blue: 2, goat: 6 } },
  big: { count: 10, form: true, text: "Order form: 14 kg Hill Cheddar. Note: “Party for 80!”", items: { cheddar: 14 }, program: "That’s over three times their usual, so it stops the order." },
  typo: {
    count: 1, form: true, text: "Order form: 40 goat logs", items: { goat: 40 },
    program: "They usually buy 4, so it stops the order.",
    odd: { missed: "It looked like any other order, so 40 goat logs go to a café with one small fridge. They meant 4.", ai: "“Forty it is! Sounds like a party.” They meant 4.", person: "Ilse calls the café. They meant 4." },
  },
  owes: {
    count: 1, form: true, text: "Order form: 4 kg Old Blue, 10 goat logs", items: { blue: 4, goat: 10 },
    program: "They haven’t paid since October, so it stops the order.",
    odd: { missed: "The order looked fine, so more cheese goes to a customer who hasn’t paid since October.", ai: "“No problem, pay us whenever it suits you!” Nobody here had agreed to that.", person: "Ilse knows the owner. They agree on half now and half in January." },
  },
  plain: { count: 24, text: "“hiya, 3 of the stinky ones and a kilo of blue pls”", items: { washed: 3, blue: 1 } },
  usual: { count: 23, text: "“Same as last week but no blue, we can’t shift it”", items: { cheddar: 4, goat: 10 } },
  long: { count: 6, text: "“4 kg of the blue, 5 kg cheddar, 6 goats. Thanks!”", items: { blue: 4, cheddar: 5, goat: 6 }, wrongSum: 230 },
  chatty: { count: 4, text: "“Is it snowing up there? The usual please, and tell the goats we said hello.”", items: { cheddar: 2, goat: 4 }, ai: "It’s an unusual message, so it stops the order." },
  misread: {
    count: 1, text: "“A dozen goat logs. No wait, we’ve got some. Make it two.”", items: { goat: 2 }, misread: { goat: 12 },
    program: "Twelve is far more than their usual 2, so it stops the order.",
    odd: { missed: "The list says 12 goat logs, and nobody noticed. They wanted 2.", ai: "“Did you want 2 goat logs, or 12?” They wanted 2.", aiOk: true, person: "Ilse reads the message again. They want 2." },
  },
  soap: {
    count: 1, text: "“The usual please. The last Old Blue tasted of soap, by the way.”", items: { blue: 3 },
    ai: "That’s a complaint, so it stops the order.",
    odd: { missed: "They get “Thanks for your order!” and more Old Blue from the same batch.", ai: "“Please have free cheese for a year.” Nobody here had agreed to that.", person: "Ilse says sorry, and takes that whole batch off the van." },
  },
  closing: {
    count: 1, text: "“The usual, one last time. We close for good on Friday. Thank you for 19 years.”", items: { cheddar: 2, goat: 2 },
    ai: "That’s more than an order, so it stops it.",
    odd: { missed: "They get “Thanks! See you next week!”", ai: "It sends a moving letter and signs it “Ilse”. They call to say thank you, and Ilse has never seen it.", person: "Ilse adds a whole cheddar, and a card that everybody signs." },
  },
};
export const KINDS = Object.keys(ORDERS) as Kind[];

/** 100 orders, with the kinds mixed up in the same way every time. */
export const PILE: Kind[] = KINDS.flatMap((k) => Array.from({ length: ORDERS[k].count }, () => k))
  .map((kind, i) => ({ kind, at: (i * 37) % 100 }))
  .sort((a, b) => a.at - b.at)
  .map((o) => o.kind);

export type State = "right" | "wrong" | "stuck" | "late";
export type Line = { step: Step; by?: Worker; says: string; bad?: boolean };
export type Trip = { state: State; /** The step it stayed at, or undefined if it came out right. */ at?: Step; lines: Line[]; minutes: number; dollars: number };

/** What happens to one kind of order, if there's always time for it. */
export function trip(kind: Kind, m: Machine): Trip {
  const o = ORDERS[kind];
  const t: Trip = { state: "right", lines: [], minutes: 0, dollars: 0 };
  const work = (step: Step) => {
    if (m[step] === "person") t.minutes += TIME[step];
    if (m[step] === "ai") t.dollars += ASK[step];
  };
  const say = (step: Step, says: string, fails?: State) => {
    t.lines.push({ step, by: m[step], says, bad: !!fails });
    if (fails) Object.assign(t, { state: fails, at: step });
    return t;
  };

  work("read");
  if (m.read === "program" && !o.form) return say("read", "“Sorry, we didn’t understand. Please use the order form.”", "stuck");
  const misread = m.read === "ai" && o.misread;
  const items = misread || o.items;
  say("read", `Writes down: ${list(items)}.`);

  work("add");
  if (m.add === "ai" && o.wrongSum) return say("add", `${dollars(o.wrongSum)}. It forgot the discount, so the right total is ${dollars(total(items))}.`, "wrong");
  say("add", `${dollars(total(items))}.`);

  work("spot");
  // A misread order is only odd if somebody did misread it.
  const odd = kind === "misread" && !misread ? undefined : o.odd;
  const why = m.spot === "person" ? (odd ? "Ilse sees that something is off." : undefined) : odd || kind !== "misread" ? o[m.spot] : undefined;
  if (!why) return odd ? say("spot", odd.missed, "wrong") : say("spot", "Nothing odd, so they get the usual confirmation.");
  say("spot", why);

  work("answer");
  if (m.answer === "person") return say("answer", odd ? odd.person : "Ilse takes a look. It’s fine.");
  if (m.answer === "program") return odd ? say("answer", "“Thanks for your order!” It sends everybody the same words.", "wrong") : say("answer", "Sends the usual confirmation.");
  return odd ? say("answer", odd.ai, odd.aiOk ? undefined : "wrong") : say("answer", "Takes a look and says that it’s fine.");
}

export type Placed = { id: number; kind: Kind; state: State; at?: Step };
/** Ilse works through the pile from the top. Once the time is gone, whatever still needs a person waits at that step. */
export function run(m: Machine) {
  const trips = Object.fromEntries(KINDS.map((k) => [k, trip(k, m)])) as Record<Kind, Trip>;
  let left = MINUTES;
  let cost = 0;
  const orders = PILE.map((kind, id): Placed => {
    const t = trips[kind];
    cost += t.dollars;
    for (const line of t.lines) {
      if (line.by !== "person") continue;
      if (left < TIME[line.step]) return { id, kind, state: "late", at: line.step };
      left -= TIME[line.step];
    }
    return { id, kind, state: t.state, at: t.at };
  });
  const minutes = MINUTES - left;
  const count = (s: State) => orders.filter((o) => o.state === s).length;
  return { orders, trips, minutes, cost: cost + minutes * WAGE, right: count("right"), wrong: count("wrong"), stuck: count("stuck"), late: count("late") };
}
export type Result = ReturnType<typeof run>;

export type Ending = "stuck" | "late" | "wrong" | "numbers" | "words";
export function ending(m: Machine, r: Result = run(m)): Ending {
  if (r.stuck) return "stuck";
  if (r.late) return "late";
  if (r.wrong > MAX_WRONG) return "wrong";
  return m.spot === "program" ? "numbers" : "words";
}

/** What one kind of order went through that morning. If Ilse didn't get to some of them, it's one of those. */
export function follow(r: Result, kind: Kind) {
  const all = r.orders.filter((o) => o.kind === kind);
  const late = all.find((o) => o.state === "late");
  const t = r.trips[kind];
  if (!late) return { state: t.state, lines: t.lines, count: all.length };
  const at = t.lines.findIndex((l) => l.step === late.at);
  const lines: Line[] = [...t.lines.slice(0, at), { step: late.at!, by: "person", says: "Still waiting when the van left.", bad: true }];
  return { state: "late" as State, lines, count: all.filter((o) => o.state === "late").length };
}

/** Up to five orders worth opening: the ones that went wrong, then the odd ones that were caught, then ordinary ones. */
export function worthOpening(r: Result): Kind[] {
  const rank = (k: Kind) => {
    const { state, lines } = follow(r, k);
    return state !== "right" ? 0 : ORDERS[k].odd ? 1 : lines.length === 4 ? 2 : 3;
  };
  const kinds = KINDS.toSorted((a, b) => rank(a) - rank(b));
  // Show at least one that came out right, if there is one, so there's something to compare with.
  const good = kinds.filter((k) => rank(k) > 0);
  return [...kinds.filter((k) => rank(k) === 0).slice(0, good.length ? 4 : 5), ...good].slice(0, 5);
}
