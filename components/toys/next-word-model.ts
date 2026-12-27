/** "What comes next?" (U0.1). A tiny hand-made stand-in for a language model: at each point, a few pieces it might write next and how likely each is. */
export const PROMPT = "The capital of Australia is";

export type Verdict = "true" | "false" | "opinion";
export type Option = { word: string; pct: number; next?: NodeId; end?: Verdict };
type NodeId = "start" | "canberra" | "canberraNot" | "canberraA" | "canberraHome" | "sydney" | "sydneyA" | "sydneyHome" | "a" | "aCity" | "aLong";

const NODES: Record<NodeId, Option[]> = {
  start: [
    { word: "Canberra,", pct: 46, next: "canberra" },
    { word: "Sydney,", pct: 41, next: "sydney" },
    { word: "a", pct: 13, next: "a" },
  ],
  canberra: [
    { word: "not", pct: 44, next: "canberraNot" },
    { word: "a", pct: 32, next: "canberraA" },
    { word: "home to", pct: 24, next: "canberraHome" },
  ],
  canberraNot: [
    { word: "Sydney.", pct: 81, end: "true" },
    { word: "Melbourne.", pct: 19, end: "true" },
  ],
  canberraA: [
    { word: "city that was planned.", pct: 58, end: "true" },
    { word: "lovely place to live.", pct: 42, end: "opinion" },
  ],
  canberraHome: [
    { word: "the country's parliament.", pct: 73, end: "true" },
    { word: "a lot of politicians.", pct: 27, end: "true" },
  ],
  sydney: [
    { word: "home to", pct: 52, next: "sydneyHome" },
    { word: "a", pct: 48, next: "sydneyA" },
  ],
  sydneyHome: [
    { word: "the famous Opera House.", pct: 77, end: "false" },
    { word: "the country's parliament.", pct: 23, end: "false" },
  ],
  sydneyA: [
    { word: "busy city on the coast.", pct: 64, end: "false" },
    { word: "lovely place to live.", pct: 36, end: "false" },
  ],
  a: [
    { word: "city", pct: 68, next: "aCity" },
    { word: "long way", pct: 32, next: "aLong" },
  ],
  aCity: [
    { word: "called Canberra.", pct: 53, end: "true" },
    { word: "called Sydney.", pct: 47, end: "false" },
  ],
  aLong: [
    { word: "from everywhere.", pct: 60, end: "opinion" },
    { word: "from London.", pct: 40, end: "true" },
  ],
};

/** What could come after the pieces picked so far (by position). Empty once the sentence has ended. */
export function optionsAfter(picks: readonly number[]): Option[] {
  let options = NODES.start;
  for (const p of picks) {
    const next = options[p]?.next;
    if (!next) return [];
    options = NODES[next];
  }
  return options;
}

export function sentence(picks: readonly number[]): { words: string[]; verdict?: Verdict } {
  const words: string[] = [];
  let verdict: Verdict | undefined;
  picks.forEach((p, i) => {
    const o = optionsAfter(picks.slice(0, i))[p];
    words.push(o.word);
    verdict = o.end;
  });
  return { words, verdict };
}

/** How the model picks: likelier pieces come up more often, but not every time. `r` is a random number from 0 up to 1. */
export function draw(options: readonly Option[], r: number): number {
  let left = r * options.reduce((sum, o) => sum + o.pct, 0);
  const at = options.findIndex((o) => (left -= o.pct) < 0);
  return at < 0 ? options.length - 1 : at;
}
