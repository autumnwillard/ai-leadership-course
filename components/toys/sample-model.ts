/** "Which ten do you read?" (P2.4). 25 routed items a week, two of them wrong: one risky, one that looks ordinary. */
export type Mix = "random" | "risky" | "mixed";
export type Item = { kind: "risky" | "unsure" | "plain"; wrong: boolean; read: boolean };
export const WEEKS = 10;
export const READ = 10;

/** Small seeded generator, so a week looks the same on the server, in the browser and in tests. */
function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: T[], next: () => number) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function week(n: number, mix: Mix): Item[] {
  const next = rng(n);
  const items = shuffle(
    Array.from({ length: 25 }, (_, i): Item => ({ kind: i < 5 ? "risky" : i < 10 ? "unsure" : "plain", wrong: i === 0 || i === 10, read: false })),
    next,
  );
  const order = shuffle(items, next);
  const of = (k: Item["kind"]) => order.filter((x) => x.kind === k);
  const picks =
    mix === "random" ? order.slice(0, READ) : mix === "risky" ? [...of("risky"), ...of("unsure")] : [...of("risky"), ...of("unsure").slice(0, 2), ...of("plain").slice(0, 3)];
  return items.map((x) => ({ ...x, read: picks.includes(x) }));
}

export const found = (items: Item[]) => ({
  risky: items.some((x) => x.wrong && x.read && x.kind === "risky"),
  plain: items.some((x) => x.wrong && x.read && x.kind === "plain"),
});

export const log = (mix: Mix, weeks: number) => Array.from({ length: weeks }, (_, i) => found(week(i + 1, mix)));

export const sampleSolved = (l: ReturnType<typeof log>) => l.length === WEEKS && l.every((w) => w.risky) && l.some((w) => w.plain);
