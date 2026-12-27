/** "One spreadsheet, eight answers" (U2.2). Counts from labs/u2-2-data-analysis/usage-export.csv; the test checks them. */
export type Who = "all" | "self";
export type Split = "date" | "saw";
export type Blanks = "out" | "zero";
export type Choice = { who: Who; split: Split; blanks: Blanks };

/** `late` = created on or after Sep 14. Self-serve accounts are the only ones that could see the checklist. */
type Rows = { late: boolean; self: boolean; saw: boolean; stayed: number; left: number; blank: number };
export const ROWS: Rows[] = [
  { late: false, self: true, saw: false, stayed: 26, left: 26, blank: 0 },
  { late: false, self: false, saw: false, stayed: 5, left: 1, blank: 0 },
  { late: true, self: true, saw: false, stayed: 4, left: 4, blank: 0 },
  { late: true, self: true, saw: true, stayed: 16, left: 14, blank: 26 },
  { late: true, self: false, saw: false, stayed: 13, left: 1, blank: 8 },
];

export type Group = { stayed: number; left: number; blank: number; total: number; rate: number };

function group(rows: Rows[], blanks: Blanks): Group {
  const sum = (k: "stayed" | "left" | "blank") => rows.reduce((n, r) => n + r[k], 0);
  const [stayed, left, blank] = [sum("stayed"), sum("left"), blanks === "zero" ? sum("blank") : 0];
  const total = stayed + left + blank;
  return { stayed, left, blank, total, rate: (stayed / total) * 100 };
}

export function answer({ who, split, blanks }: Choice) {
  const rows = ROWS.filter((r) => who === "all" || r.self);
  const second = (r: Rows) => (split === "date" ? r.late : r.saw);
  const before = group(rows.filter((r) => !second(r)), blanks);
  const after = group(rows.filter(second), blanks);
  return { before, after, diff: after.rate - before.rate };
}

export const keyOf = (c: Choice) => `${c.who}-${c.split}-${c.blanks}`;
export const ALL: Choice[] = (["all", "self"] as const).flatMap((who) =>
  (["date", "saw"] as const).flatMap((split) => (["out", "zero"] as const).map((blanks) => ({ who, split, blanks }))),
);

/** The three headlines to find. Each is one setting out of the eight. */
export const HEADLINES: { id: string; text: string; found: (c: Choice) => boolean }[] = [
  { id: "win", text: "“Up 10 points”", found: (c) => Math.round(answer(c).diff) >= 10 },
  { id: "flop", text: "“Down more than 25 points”", found: (c) => answer(c).diff < -25 },
  { id: "team", text: "The team’s own rules", found: (c) => c.who === "self" && c.split === "saw" && c.blanks === "out" },
];
