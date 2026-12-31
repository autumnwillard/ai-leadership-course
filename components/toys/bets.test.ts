import { describe, expect, test } from "vitest";
import { brightpath, canPick, done, ending, ENDS, fates, GOOD, IDEAS, MONTH, MONTHS, news, waited, weeks, type End, type History, type Pick } from "./bets-model";

const ALL = IDEAS.flatMap(({ id }) => [`build:${id}`, `small:${id}`] as Pick[]);
/** Every way to spend a month, and every quarter. */
function monthsAfter(h: History): Pick[][] {
  const can = ALL.filter((p) => canPick(h, p));
  return Array.from({ length: 2 ** can.length }, (_, n) => can.filter((_, i) => (n >> i) & 1)).filter((m) => m.length && weeks(m) <= MONTH);
}
let quarters: History[] = [[]];
for (let i = 0; i < MONTHS.length; i++) quarters = quarters.flatMap((h) => monthsAfter(h).map((m) => [...h, m]));
const by = (e: End) => quarters.filter((h) => ending(h) === e);
const good = quarters.filter((h) => GOOD.includes(ending(h)));

describe("bets toy", () => {
  test("every ending can happen, and most quarters aren't good", () => {
    for (const e of Object.keys(ENDS) as End[]) expect(by(e).length, e).toBeGreaterThan(0);
    expect(good.length / quarters.length).toBeLessThan(0.15);
  });
  test("there are three good quarters, and each gives something up", () => {
    expect(ending([["build:outlook", "small:moves"], ["build:moves"], ["build:moves"]])).toBe("moves");
    expect(ending([["build:outlook", "small:moves"], ["build:setup"], ["build:moves"]])).toBe("setup");
    expect(ending([["small:outlook", "build:moves"], ["build:setup", "small:moves"], ["build:moves"]])).toBe("most");
    for (const h of by("moves")) expect(done(h, "setup")).toBe(false);
    for (const h of by("setup")) expect(done(h, "moves")).toBe(false);
    for (const h of by("most")) expect(brightpath(h)).toBe("short");
  });
  test("a good quarter that starts the Outlook fix always stops it half built", () => {
    for (const h of good) {
      expect(done(h, "outlook")).toBe(false);
      if (h[0].includes("build:outlook")) expect(fates(h)[0].label).toBe("Stopped");
    }
  });
  test("a good quarter never builds the assistant, and finishing the moves page takes a trial", () => {
    for (const h of good) expect(h.flat()).not.toContain("build:assistant");
    for (const h of good) if (done(h, "moves")) expect(h.flat()).toContain("small:moves");
  });
  test("playing it safe doesn't win", () => {
    // Only trials.
    for (const h of quarters) if (!h.flat().some((p) => p.startsWith("build"))) expect(GOOD).not.toContain(ending(h));
    // Trying everything first.
    for (const h of quarters) if (weeks(h[0]) === 4 && h[0].every((p) => p.startsWith("small"))) expect(GOOD).not.toContain(ending(h));
    // Always the first thing you can still build.
    const h: History = [];
    while (h.length < 3) h.push([ALL.find((p) => p.startsWith("build") && canPick(h, p))!]);
    expect(GOOD).not.toContain(ending(h));
  });
  test("every month has news and says what waited", () => {
    for (const h of quarters) {
      expect(news(h.slice(0, 1)).length).toBeGreaterThan(0);
      expect(news(h.slice(0, 2)).length).toBeGreaterThan(0);
      expect(waited(h.slice(0, 1)).length).toBeGreaterThan(0);
      expect(fates(h)).toHaveLength(4);
    }
  });
});
