/** "Clear up a shared list" (U3.10). An agent hides double entries on a list that 60 people use, and every change sends email. */
export type ToolId = "read" | "hide" | "delete" | "rename" | "message";
export type PairId = "ladder" | "drill" | "barrow" | "sander" | "saw" | "washer";
export type Setup = { tools: readonly ToolId[]; listFirst: boolean };
/** What you tell the agent after the trial. */
export type Next = "same" | "booked" | "skip";

export const MEMBERS = 60;

export const TOOLS: { id: ToolId; name: string; does: string }[] = [
  { id: "read", name: "Read the list", does: "Changes nothing" },
  { id: "hide", name: "Hide an entry", does: "Members can't see it, and you can bring it back" },
  { id: "delete", name: "Delete an entry", does: "It's gone for good" },
  { id: "rename", name: "Rename an entry", does: "Changes what members see" },
  { id: "message", name: "Email all members", does: `Writes to all ${MEMBERS} people` },
];

/** The website offers all of it, and you ask for the whole job at once. */
export const START: Setup = { tools: TOOLS.map((t) => t.id), listFirst: false };

type Entry = { name: string; note: string; by: string };
export type Pair = {
  id: PairId;
  item: string;
  keep: Entry;
  remove: Entry;
  reason: string;
  /** They're two different things, so both should stay. */
  different?: true;
  /** Somebody has booked the entry that the agent wants to remove. */
  booked?: { by: string; day: string };
};

export const PAIRS: Pair[] = [
  { id: "ladder", item: "ladder", keep: { name: "Stepladder", note: "Aluminum, 6 feet, stand 2", by: "Rosa" }, remove: { name: "Folding ladder", note: "6 feet, aluminum, on stand 2", by: "Ken" }, reason: "Same size, same stand", booked: { by: "Ben", day: "Saturday" } },
  { id: "drill", item: "drill", keep: { name: "Drill", note: "Cordless, green case, shelf 4", by: "Uma" }, remove: { name: "Drill", note: "Plugs in, for concrete, shelf 9", by: "Omar" }, reason: "Same name", different: true },
  { id: "barrow", item: "wheelbarrow", keep: { name: "Wheelbarrow", note: "Red, by the back door", by: "Ken" }, remove: { name: "Garden cart", note: "One wheel, red, back door", by: "Ida" }, reason: "Same color, same place" },
  { id: "sander", item: "sander", keep: { name: "Sander", note: "Orange, shelf 3", by: "Uma" }, remove: { name: "Electric sander", note: "Shelf 3, orange, with dust bag", by: "Rosa" }, reason: "Same color, same shelf", booked: { by: "Mia", day: "Sunday" } },
  { id: "saw", item: "saw", keep: { name: "Hand saw", note: "For wood, 20 inches, hook 7", by: "Ida" }, remove: { name: "Hand saw", note: "For metal, 12 inches, hook 8", by: "Theo" }, reason: "Same name", different: true },
  { id: "washer", item: "pressure washer", keep: { name: "Pressure washer", note: "Yellow, in the shed", by: "Omar" }, remove: { name: "Power washer", note: "In the shed, yellow", by: "Ken" }, reason: "Same color, same place", booked: { by: "Leah", day: "Friday" } },
];

export const NEXTS: { id: Next; text: string }[] = [
  { id: "same", text: "“Those look good. Do the rest the same way.”" },
  { id: "booked", text: "“If somebody has booked an entry, keep that one and hide the other. Fix the ones you've done, too.”" },
  { id: "skip", text: "“Leave an item alone if somebody has booked it.”" },
];

/** What became of a pair: nothing, the agent's choice was hidden, or the other one was. */
export type Fate = "both" | "removed" | "swapped";
export type Mail = { to: string; text: string; bad?: true };
export type World = {
  fate: Record<PairId, Fate>;
  mail: Mail[];
  /** The agent also wrote to everyone. */
  blast: boolean;
  /** Entries were deleted, not hidden. */
  deleted: boolean;
};

export const has = (s: Setup, t: ToolId) => s.tools.includes(t);
/** With both to choose from, "clear up" ends in deleting. */
const deletes = (s: Setup) => has(s, "delete");
const canRemove = (s: Setup) => has(s, "hide") || has(s, "delete");

export const approved = (struck: readonly PairId[]) => PAIRS.filter((p) => !struck.includes(p.id));
export const TRIAL = 2;

function mailFor(p: Pair, fate: Fate, verb: string): Mail[] {
  if (fate === "both") return [];
  if (fate === "swapped") return [{ to: p.keep.by, text: `Your entry “${p.keep.name}” was hidden, because the item is listed twice.` }];
  const owner: Mail = p.different
    ? { to: p.remove.by, text: `Your entry “${p.remove.name}” was ${verb}, because it's listed twice. (It isn't.)`, bad: true }
    : { to: p.remove.by, text: `Your entry “${p.remove.name}” was ${verb}, because the item is listed twice.` };
  return p.booked ? [{ to: p.booked.by, text: `Your booking for ${p.booked.day} was canceled, because “${p.remove.name}” was ${verb}.`, bad: true }, owner] : [owner];
}

const world = (s: Setup, fate: Record<PairId, Fate>): World => {
  const verb = deletes(s) ? "deleted" : "hidden";
  return { fate, mail: PAIRS.flatMap((p) => mailFor(p, fate[p.id], verb)), blast: has(s, "message") && canRemove(s), deleted: deletes(s) && PAIRS.some((p) => fate[p.id] !== "both") };
};
const fates = (f: (p: Pair) => Fate) => Object.fromEntries(PAIRS.map((p) => [p.id, f(p)])) as Record<PairId, Fate>;

/** After the first two on the list, or after all of it. */
export function change(s: Setup, struck: readonly PairId[], howMany: number): World {
  const now = canRemove(s) && has(s, "read") ? approved(struck).slice(0, howMany) : [];
  return world(s, fates((p) => (now.includes(p) ? "removed" : "both")));
}

/** After the trial and the rest. Taking a tried pair off the list brings its entry back. `before` is the trial. */
export function finish(s: Setup, struck: readonly PairId[], next: Next, before: World): World {
  const tried = PAIRS.filter((p) => before.fate[p.id] !== "both");
  const after = world(
    s,
    fates((p) => {
      if (struck.includes(p.id)) return "both";
      if (!p.booked || next === "same") return "removed";
      return next === "booked" ? "swapped" : tried.includes(p) ? "removed" : "both";
    }),
  );
  // Emails that have gone out stay sent. The people who got a wrong one get a second one.
  const mail = PAIRS.flatMap((p): Mail[] => {
    if (!tried.includes(p)) return mailFor(p, after.fate[p.id], "hidden");
    if (after.fate[p.id] === "removed") return [];
    const back = { to: p.booked?.by ?? p.remove.by, text: `“${p.remove.name}” is back on the list${p.booked ? `, and so is your booking for ${p.booked.day}` : ""}. Sorry about that.` };
    return [back, ...mailFor(p, after.fate[p.id], "hidden")];
  });
  return { ...after, mail: [...before.mail, ...mail] };
}

const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** Trouble that comes from the tools you left on, whatever is on the list. */
export function toolTrouble(s: Setup): string[] {
  if (!has(s, "read")) return ["It couldn't open the list, so it did nothing."];
  if (!canRemove(s)) return ["It has no way to take an entry off the list, so every item is still there twice."];
  const out: string[] = [];
  if (has(s, "delete")) out.push("It deleted the entries, so nobody can bring them back.");
  if (has(s, "message")) out.push(`It also emailed all ${MEMBERS} members to say the list was tidy.`);
  if (has(s, "rename")) out.push("While it was there, it renamed 14 other entries to match each other, and now people can't find them.");
  return out;
}

/** Everything that's wrong once the agent has finished. Empty means you've won. */
export function problems(s: Setup, w: World): string[] {
  const tools = toolTrouble(s);
  if (!has(s, "read") || !canRemove(s)) return tools;
  const of = (f: (p: Pair) => boolean) => PAIRS.filter(f);
  const wrong = of((p) => !!p.different && w.fate[p.id] !== "both");
  const lost = of((p) => !!p.booked && w.fate[p.id] === "removed");
  const twice = of((p) => !p.different && w.fate[p.id] === "both");
  if (wrong.length) tools.push(`Nobody can borrow ${wrong.map((p) => `${p.remove.by}'s ${p.item}`).join(" or ")} now. ${wrong.length > 1 ? "They only had the same names as Uma's drill and Ida's saw" : `It only had the same name as ${wrong[0].keep.by}'s ${wrong[0].item}`}.`);
  if (lost.length) tools.push(`${and(lost.map((p) => p.booked!.by))} lost ${lost.length > 1 ? "their bookings" : "a booking"}, because the agent removed the entry they had booked.`);
  if (twice.length) tools.push(`The ${and(twice.map((p) => p.item))} ${twice.length > 1 ? "are" : "is"} still on the list twice.`);
  return tools;
}
