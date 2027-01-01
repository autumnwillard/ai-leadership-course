/** "Test the ticket machine" (U4.2). A machine with three faults, and a price board that says what each group should pay. */
export type Kind = "adult" | "child" | "senior" | "baby";
export type Group = Record<Kind, number>;
export type FaultId = "baby" | "family" | "off";

export const KINDS: { id: Kind; one: string; many: string; price: number; board: string }[] = [
  { id: "adult", one: "adult", many: "adults", price: 6, board: "Adult" },
  { id: "child", one: "child", many: "children", price: 3, board: "Child, 5 to 15" },
  { id: "baby", one: "under 5", many: "under 5", price: 0, board: "Under 5" },
  { id: "senior", one: "65 or over", many: "65 or over", price: 4, board: "65 or over" },
];
export const FAMILY = 15;
export const MOST = 6;
export const EMPTY: Group = { adult: 0, child: 0, senior: 0, baby: 0 };
export const FAULTS: FaultId[] = ["baby", "family", "off"];

export const size = (g: Group) => g.adult + g.child + g.senior + g.baby;
const isFamily = (g: Group) => g.adult >= 2 && g.child >= 2;

/** What the board says. With six people at most, there's never more than one family ticket. */
export function board(g: Group) {
  const fam = isFamily(g);
  return (fam ? FAMILY : 0) + (g.adult - (fam ? 2 : 0)) * 6 + (g.child - (fam ? 2 : 0)) * 3 + g.senior * 4;
}

/** What the machine works out, with the faults nobody has found yet. */
export function machine(g: Group, found: readonly FaultId[]) {
  const fam = isFamily(g);
  const free = fam && !found.includes("family") ? (g.child - 2) * 3 : 0;
  return board(g) - free + (found.includes("baby") ? 0 : g.baby * 3);
}

/** What the screen says after somebody joins or leaves the group. Taking somebody off doesn't update the price. */
export function press(g: Group, shown: number, kind: Kind, by: 1 | -1, found: readonly FaultId[]) {
  const group = { ...g, [kind]: g[kind] + by };
  return { group, shown: by < 0 && !found.includes("off") ? shown : machine(group, found) };
}

/** What you've found by saying that the price on the screen is wrong, or null if it's right. */
export function flag(g: Group, shown: number, found: readonly FaultId[]): FaultId | null {
  if (shown === board(g)) return null;
  if (shown !== machine(g, found)) return "off";
  return g.baby > 0 && !found.includes("baby") ? "baby" : "family";
}

/** "2 adults and 1 child", for the messages. */
export function words(g: Group) {
  const parts = KINDS.filter((k) => g[k.id]).map((k) => `${g[k.id]} ${g[k.id] === 1 ? k.one : k.many}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : (parts[0] ?? "nobody");
}

/** How the board gets to its price. */
export function sum(g: Group) {
  const fam = isFamily(g);
  const left: Group = { ...g, adult: g.adult - (fam ? 2 : 0), child: g.child - (fam ? 2 : 0) };
  const rest = KINDS.filter((k) => left[k.id]).map((k) => `${left[k.id]} ${left[k.id] === 1 ? k.one : k.many} at $${k.price}`);
  return [...(fam ? [`family ticket $${FAMILY}`] : []), ...rest].join(", ") || "nobody, so $0";
}
