/** "Which test tells you?" (L1.6). Choose what to look at before a step, and see what it would say in a good February and in a bad one. */
export type TestId = "time" | "used" | "quiet" | "five" | "sixty";
export type Future = "ready" | "early";
export const BOOKINGS = 60;
/** Bookings that somebody had to correct before they went out, by position. */
export const WRONG: Record<Future, number[]> = { ready: [22], early: [4, 11, 17, 26, 30, 39, 44, 51] };
export const MAX = 10;

type Test = { id: TestId; name: string; /** How many of the latest bookings somebody looks at. */ look: number; reads: string };
export const TESTS: Test[] = [
  { id: "time", name: "The setup has been in use for three months", look: 0, reads: "Three months" },
  { id: "used", name: "All 14 people who book visits use the setup", look: 0, reads: "14 of 14" },
  { id: "quiet", name: "No clinic has complained", look: 0, reads: "No complaints" },
  { id: "five", name: "The last five bookings", look: 5, reads: "" },
  { id: "sixty", name: "The last 60 bookings", look: BOOKINGS, reads: "" },
];
export const testOf = (id: TestId) => TESTS.find((t) => t.id === id)!;
/** Corrections that you'd see, looking back from the latest booking. */
export const seen = (id: TestId, f: Future) => WRONG[f].filter((i) => i >= BOOKINGS - testOf(id).look).length;
/** Whether the test says to move. Only counting corrections uses the limit. */
export const moves = (id: TestId, f: Future, limit: number) => !testOf(id).look || seen(id, f) <= limit;
export type Result = "same" | "strict" | "tells";
export const result = (id: TestId, limit: number): Result =>
  moves(id, "ready", limit) === moves(id, "early", limit) ? (moves(id, "ready", limit) ? "same" : "strict") : "tells";
