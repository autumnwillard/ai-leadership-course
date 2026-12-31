/**
 * Two agents and one web page (U3.3). In one shared folder, a save replaces the whole page. With a
 * copy each, a save only reaches the agent's own branch, and a merge adds its lines to the main copy.
 */
export type Mode = "shared" | "copies";
export type AgentId = "raffle" | "parking";
export type Act = "save" | "merge";
export type State = { mode: Mode; log: { who: AgentId; act: Act }[] };
export type Word = "worktree" | "commit" | "branch" | "merge";

export const AGENTS: AgentId[] = ["raffle", "parking"];
export const start = (mode: Mode): State => ({ mode, log: [] });

const did = (s: State, act: Act) => s.log.filter((l) => l.act === act).map((l) => l.who);
export const saved = (s: State) => did(s, "save");
export const merged = (s: State) => did(s, "merge");

/** What this agent's button does next, if anything. */
export function next(s: State, who: AgentId): Act | null {
  if (!saved(s).includes(who)) return "save";
  return s.mode === "copies" && !merged(s).includes(who) ? "merge" : null;
}
export function press(s: State, who: AgentId): State {
  const act = next(s, who);
  return act ? { ...s, log: [...s.log, { who, act }] } : s;
}

/** Whose lines are on the page in the shared folder, or in the main copy. */
export const onPage = (s: State): AgentId[] => (s.mode === "shared" ? saved(s).slice(-1) : merged(s));
/** Whose lines were there and got saved over. */
export const lost = (s: State): AgentId | null => (s.mode === "shared" && saved(s).length === 2 ? saved(s)[0] : null);

/** The git words the picture has needed so far. */
export function words(s: State): Word[] {
  if (s.mode === "shared") return [];
  return ["worktree", ...(saved(s).length ? (["commit", "branch"] as const) : []), ...(merged(s).length ? (["merge"] as const) : [])];
}
