/** "One spreadsheet, eight answers" (U2.5). Counts from labs/u2-2-data-analysis/usage-export.csv; the test checks them. */
export type Who = "all" | "self";
export type Split = "date" | "saw";
/** How many days of use in week four count as staying. */
export type Days = "one" | "two";
export type Choice = { who: Who; split: Split; days: Days };

/** `late` = created on or after Sep 14. Self-serve accounts are the only ones that could see the checklist. `once` = used it on exactly one day. Customers with no week four yet are left out. */
type Rows = { late: boolean; self: boolean; saw: boolean; stayed: number; once: number; left: number };
export const ROWS: Rows[] = [
  { late: false, self: true, saw: false, stayed: 26, once: 0, left: 26 },
  { late: false, self: false, saw: false, stayed: 5, once: 0, left: 1 },
  { late: true, self: true, saw: false, stayed: 4, once: 0, left: 4 },
  { late: true, self: true, saw: true, stayed: 16, once: 2, left: 12 },
  { late: true, self: false, saw: false, stayed: 13, once: 0, left: 1 },
];

export type Group = { stayed: number; once: number; total: number; rate: number };

/** `once` is part of `stayed` when one day is enough, and part of those who left when it isn't. */
function group(rows: Rows[], days: Days): Group {
  const sum = (k: "stayed" | "once" | "left") => rows.reduce((n, r) => n + r[k], 0);
  const once = sum("once");
  const stayed = sum("stayed") + (days === "one" ? once : 0);
  const total = sum("stayed") + once + sum("left");
  return { stayed, once, total, rate: (stayed / total) * 100 };
}

export function answer({ who, split, days }: Choice) {
  const rows = ROWS.filter((r) => who === "all" || r.self);
  const second = (r: Rows) => (split === "date" ? r.late : r.saw);
  const before = group(rows.filter((r) => !second(r)), days);
  const after = group(rows.filter(second), days);
  return { before, after, diff: after.rate - before.rate };
}

export const keyOf = (c: Choice) => `${c.who}-${c.split}-${c.days}`;
export const ALL: Choice[] = (["all", "self"] as const).flatMap((who) =>
  (["date", "saw"] as const).flatMap((split) => (["one", "two"] as const).map((days) => ({ who, split, days }))),
);

/** The three headlines to find. Two settings give Gwen's number, and one gives each of the others. */
export const HEADLINES: { id: string; text: string; found: (c: Choice) => boolean }[] = [
  { id: "gwen", text: "Gwen’s “up 10 points”", found: (c) => Math.round(answer(c).diff) === 10 },
  { id: "flop", text: "“Down 7 points”", found: (c) => Math.round(answer(c).diff) === -7 },
  { id: "team", text: "The team’s own rules", found: (c) => c.who === "self" && c.split === "saw" && c.days === "two" },
];
