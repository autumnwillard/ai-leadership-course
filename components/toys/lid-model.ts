/** "Move the shortcut" (E2.4). People take the way that costs them the fewest steps. Two changes, and the easy way has to be the right one. */
export type RouteId = "piano" | "floor" | "shelf";
export type ChangeId = "sign" | "lock" | "sheet" | "near" | "shapes";
export const PICKS = 2;
export const ROUTES: { id: RouteId; name: string; right?: boolean; steps: number }[] = [
  { id: "piano", name: "On the piano", steps: 4 },
  { id: "floor", name: "On the floor in the hall", steps: 8 },
  { id: "shelf", name: "On its own shelf", right: true, steps: 14 },
];
export const CHANGES: { id: ChangeId; name: string; text: string }[] = [
  { id: "sign", name: "Put up a sign", text: "“The piano is not a shelf!”" },
  { id: "lock", name: "Cover the piano", text: "A slanted cover, so nothing stays on it." },
  { id: "sheet", name: "Add a sheet to sign", text: "Everybody writes down when they put an instrument away." },
  { id: "near", name: "Move the shelves to the door", text: "They were at the end of the hall." },
  { id: "shapes", name: "Paint an outline for each one", text: "A violin fits only where the violin goes, so nobody has to search." },
];

export function stepsTo(id: RouteId, on: ChangeId[]): number | null {
  const has = (c: ChangeId) => on.includes(c);
  if (id === "piano") return has("lock") ? null : 4;
  if (id === "floor") return 8;
  return 14 - (has("near") ? 7 : 0) - (has("shapes") ? 4 : 0) + (has("sheet") ? 5 : 0);
}
export const easiest = (on: ChangeId[]) =>
  ROUTES.map((r) => ({ id: r.id, n: stepsTo(r.id, on) })).filter((r): r is { id: RouteId; n: number } => r.n !== null).sort((a, b) => a.n - b.n)[0].id;
export const fixed = (on: ChangeId[]) => easiest(on) === "shelf";

export function result(on: ChangeId[]): string {
  const at = easiest(on);
  const sign = on.includes("sign") ? " The sign worked for a day." : "";
  const sheet = on.includes("sheet") ? " The sheet made the right way longer, so fewer people take it." : "";
  if (at === "shelf") {
    return on.includes("lock")
      ? "The instruments go on the shelves, because the piano is covered and the floor is farther. It costs the pianist: they have to take the cover off every time."
      : "The instruments go on the shelves, because that's now the shortest way. The piano is still free to use, and nobody needs it as a shelf. It cost you some space by the door, and each new instrument needs its own outline.";
  }
  if (at === "floor") return `The piano is clear, and now there's a cello on the floor in the hall, where people walk. You closed one shortcut, so they took the next one.${sign}${sheet}`;
  return `Most instruments still end up on the piano, because it's the shortest way.${sign}${sheet}${on.includes("near") || on.includes("shapes") ? " You've made the right way shorter, but not short enough." : ""}`;
}
