/** "Get the bills page right" (U4.1). A working page that splits a house's bills, and it changes with what you tell the agent that made it. */
export type Month = "May" | "June";
export const MONTHS: Month[] = ["May", "June"];
export type Who = "You" | "Ines" | "Kit" | "Bo";
export const PEOPLE: Who[] = ["You", "Ines", "Kit", "Bo"];
export type LineId = "look" | "room" | "check" | "food" | "bank" | "formula" | "away";

export const ROOM = 4;
export const RENT = 2000;
export const BIG_ROOM = 100;
export const BILLS: Record<Month, { power: number; food: number }> = { May: { power: 80, food: 360 }, June: { power: 84, food: 240 } };

/** `fact` marks what only somebody who lives in the house could know. */
export const LINES: { id: LineId; text: string; fact: boolean; did: string }[] = [
  { id: "look", text: "Make it look modern and professional.", fact: false, did: "The page looks different. Everybody owes the same as before." },
  { id: "room", text: "Ines has the big room, and pays $100 more rent than the rest of us.", fact: true, did: "Ines now pays $100 more rent than each of the others." },
  { id: "check", text: "Double-check all the math before you finish.", fact: false, did: "It went over the math again. It was already right, so nothing changed." },
  { id: "food", text: "Kit buys their own food, so leave them out of the food bill.", fact: true, did: "The food bill is now split without Kit." },
  { id: "bank", text: "This hangs on our fridge, so never show our bank details.", fact: true, did: "The bank details are gone from the page." },
  { id: "formula", text: "Use a formula to split the bills.", fact: false, did: "It was already using one. Everybody owes the same as before." },
  { id: "away", text: "Anyone who's away all month still pays rent, but not power or food. Bo was away in June.", fact: true, did: "In June, power and food are now split without Bo." },
];

export type Row = { who: Who; rent: number; power: number; food: number; total: number; says: string; ok: boolean };
export type Page = { rows: Row[]; bank: boolean; right: boolean };

export function page(month: Month, told: readonly LineId[]): Page {
  const knows = (id: LineId) => told.includes(id);
  const bill = BILLS[month];
  const away = (w: Who) => month === "June" && w === "Bo";
  const here = PEOPLE.filter((w) => !(knows("away") && away(w)));
  const eats = here.filter((w) => !(knows("food") && w === "Kit"));
  const base = knows("room") ? (RENT - BIG_ROOM) / PEOPLE.length : RENT / PEOPLE.length;

  const says = (w: Who): [string, boolean] => {
    if (w === "Kit" && !knows("food")) return ["I never eat with you. Why am I paying for food?", false];
    if (w === "Bo" && away(w) && !knows("away")) return ["I was away all June. Why am I paying for power and food?", false];
    if (w === "Bo" && !knows("room")) return ["Ines has the big room. Why do we pay the same rent?", false];
    if (w === "Ines" && !knows("room")) return ["Looks great to me!", true];
    return [w === "You" ? "That's what I'd have worked out." : "That's fair.", true];
  };

  const rows = PEOPLE.map((who): Row => {
    const rent = base + (knows("room") && who === "Ines" ? BIG_ROOM : 0);
    const power = here.includes(who) ? bill.power / here.length : 0;
    const food = eats.includes(who) ? bill.food / eats.length : 0;
    const [text, ok] = says(who);
    return { who, rent, power, food, total: rent + power + food, says: text, ok };
  });
  const bank = !knows("bank");
  return { rows, bank, right: !bank && rows.every((r) => r.ok) };
}

export const canAdd = (told: readonly LineId[]) => told.length < ROOM;
export const won = (told: readonly LineId[], seen: readonly Month[]) => MONTHS.every((m) => seen.includes(m) && page(m, told).right);

/** "Say what went wrong" (U4.1). Two months when something broke, and what each message does to them. */
export type SayId = "wrong" | "number" | "button" | "story";
type Outcome = { text: string; ok: boolean };
export const REPAIRS = { July: { what: "washing machine", cost: 120 }, October: { what: "window", cost: 80 } } as const;
export type RepairMonth = keyof typeof REPAIRS;

export const SAYS: { id: SayId; text: string; reply: string; after: string }[] = [
  {
    id: "wrong", text: "July is wrong. Please fix it.",
    reply: "Which number is wrong, and what should it be?",
    after: "It can't tell what you mean, because the math is right. The page doesn't know who pays for repairs, and you haven't said.",
  },
  {
    id: "number", text: "Change July's rent to $1,880.",
    reply: "Done. July's rent is now $1,880.",
    after: "July is right. But you gave it an answer without the reason, so the next repair goes wrong in the same way.",
  },
  {
    id: "button", text: "Add a button that removes a bill from the page.",
    reply: "Done. Every bill now has a Remove button.",
    after: "You told it what to build instead of what was wrong. Now you can hide the repair, but nobody gets their money back.",
  },
  {
    id: "story", text: "In July, it split the $120 repair between the four of us. Our landlord pays for repairs, so I wanted it taken off the rent.",
    reply: "Done. Repairs now come off that month's rent.",
    after: "You said what happened, what you wanted and why. That was enough to get July right, and every repair after it.",
  },
];

export function repair(month: RepairMonth, say: SayId | null): Outcome {
  const { cost } = REPAIRS[month];
  const split: Outcome = { text: `Each of you pays $${cost / 4} for the repair.`, ok: false };
  const off: Outcome = { text: `The rent is $${(RENT - cost).toLocaleString("en-US")}, with the $${cost} taken off.`, ok: true };
  if (say === "story") return off;
  if (say === "number") return month === "July" ? off : split;
  if (say === "button") return { text: `You can hide the repair. You've still paid the $${cost}, and the full rent.`, ok: false };
  return split;
}
