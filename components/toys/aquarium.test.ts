import { describe, expect, test } from "vitest";
import { ANIMALS, answer, canSend, clock, fate, hold, look, NO_AUDIT, PARTS, report, ROOM, saturday, schedule, send, START, story, tickets, timeLeft, type AnimalId, type Audit, type PartId, type Setup } from "./aquarium-model";

const flags = [false, true];
const SETUPS: Setup[] = (["now", "list"] as const).flatMap((trucks) => (["now", "list", "trucks"] as const).flatMap((tanks) => flags.flatMap((l) => flags.flatMap((r) => flags.map((k) => ({ trucks, tanks, sources: { list: l, trucks: r, tanks: k } }))))));
const IDS = ANIMALS.map((a) => a.id);
type Act = "skip" | "look" | "hold" | PartId | "both";
const ACTS: Act[] = ["skip", "look", "hold", ...PARTS, "both"];

/** Plays an afternoon. Null if there isn't time for it. */
function play(s: Setup, acts: Partial<Record<AnimalId, Act>>): Audit | null {
  let a = NO_AUDIT;
  for (const [id, act] of Object.entries(acts) as [AnimalId, Act][]) {
    if (act === "skip") continue;
    const before = a;
    a = look(s, a, id);
    if (a === before) return null;
    if (act === "hold") { const b = hold(a, id); if (b === a) return null; a = b; }
    for (const p of act === "both" ? (["trucks", "tanks"] as const) : PARTS.filter((p) => p === act)) { const b = send(s, a, id, p); if (b === a) return null; a = b; }
  }
  return a;
}
const FIVE: AnimalId[] = ["jellies", "rays", "octopus", "seahorses", "eel"];
function* games(s: Setup) {
  for (let n = 0; n < ACTS.length ** FIVE.length; n++) {
    let k = n;
    const acts = Object.fromEntries(FIVE.map((id) => { const x = ACTS[k % ACTS.length]; k = Math.floor(k / ACTS.length); return [id, x]; }));
    const a = play(s, acts);
    if (a) yield a;
  }
}
const setup = (trucks: Setup["trucks"], tanks: Setup["tanks"], ...src: PartId[]): Setup => ({ trucks, tanks, sources: { list: src.includes("list"), trucks: src.includes("trucks"), tanks: src.includes("tanks") } });
const end = (s: Setup, acts: Partial<Record<AnimalId, Act>>) => saturday(s, play(s, acts)!);

describe("the afternoon", () => {
  test("waiting and proof both use it up", () => {
    expect(clock(0)).toBe("2:30");
    expect(clock(210)).toBe("6:00");
    expect(schedule(START).left).toBe(150);
    expect(schedule(setup("list", "list", "list")).left).toBe(75);
    expect(schedule(setup("list", "trucks", "list")).left).toBe(15);
    expect(schedule(setup("now", "trucks")).left).toBe(90);
  });
  test("a part that started too early gives itself away in its count", () => {
    expect(report(START, "trucks")).toContain("All 7");
    expect(report(setup("list", "now"), "trucks")).toContain("All 8");
  });
});

describe("lazy and safe choices lose", () => {
  test("believing the reports loses, however it was set up", () => {
    for (const s of SETUPS) expect(saturday(s, NO_AUDIT).good).toBe(false);
  });
  test("everything in order, with proof for all of it, isn't ready in time", () => {
    expect(saturday(setup("list", "trucks", "list", "trucks", "tanks"), NO_AUDIT).kind).toBe("late");
  });
  test("looking at the four that can wait finds only the eel", () => {
    const a = play(START, { eel: "tanks", crabs: "look", lobsters: "look", starfish: "look" })!;
    expect(fate(START, a, "eel")).toBe("fine");
    expect(saturday(START, a).title).toMatch(/^Four of the eight/);
  });
  test("there are two places on Monday's truck", () => {
    const a = play(START, { jellies: "hold", rays: "hold", octopus: "look" })!;
    expect(a.held).toHaveLength(ROOM);
    expect(hold(a, "octopus")).toBe(a);
    expect(hold(NO_AUDIT, "rays")).toBe(NO_AUDIT);
  });
  test("without the source, nothing on the jellyfish's tickets looks wrong", () => {
    for (const s of SETUPS) {
      const x = tickets(s, NO_AUDIT, "jellies");
      expect([x.list.says, x.trucks.says, x.tanks.says].join()).toMatch(/24.*Warm.*24/);
      expect(x.list.source).toContain("14");
    }
    expect(end(setup("list", "list"), { jellies: "look", rays: "tanks" }).cost).toContain("copied the first");
  });
});

describe("every game", () => {
  const wins = SETUPS.flatMap((s) => [...games(s)].filter((a) => saturday(s, a).good).map((a) => ({ s, a, e: saturday(s, a) })));
  test("ends well in more than one way, each with a cost", () => {
    expect(new Set(wins.map((w) => w.e.kind))).toEqual(new Set(["one", "two"]));
    for (const w of wins) expect(w.e.cost).toContain("Monday's truck costs $400");
  });
  test("the jellyfish and one more were always dealt with, unless the tanks waited for the trucks", () => {
    for (const { s, a } of wins) {
      expect(a.looked).toContain("jellies");
      if (s.tanks !== "trucks") expect(a.looked).toContain("rays");
    }
  });
  test("starting everything at once can end well, but it always takes both places on Monday's truck and more of your time", () => {
    const atOnce = wins.filter((w) => w.s.trucks === "now" && w.s.tanks === "now");
    const inOrder = wins.filter((w) => w.s.trucks === "list" && w.s.tanks === "list");
    expect(new Set(atOnce.map((w) => w.e.kind))).toEqual(new Set(["two"]));
    expect(new Set(inOrder.map((w) => w.e.kind))).toEqual(new Set(["one", "two"]));
    const least = (l: typeof wins) => Math.min(...l.map((w) => w.a.looked.length * 15 + w.a.sent.length * 30));
    expect(least(atOnce)).toBeGreaterThan(least(inOrder) * 2);
  });
});

test("good afternoons", () => {
  const two = setup("list", "list", "list");
  expect(end(two, { jellies: "hold", rays: "tanks" }).kind).toBe("one");
  expect(end(two, { jellies: "hold", rays: "trucks" }).kind).toBe("one");
  expect(end(two, { jellies: "hold", rays: "hold", octopus: "look", seahorses: "look" }).kind).toBe("two");
  expect(end(two, { jellies: "hold", rays: "hold", eel: "tanks" }).cost).not.toContain("eel");
  expect(end(setup("list", "trucks", "list"), { jellies: "hold" }).cost).toContain("lucky");
  expect(end(setup("now", "now", "list"), { jellies: "hold", octopus: "hold", rays: "tanks", seahorses: "trucks" }).kind).toBe("two");
});

test("sending back the wrong part costs time and changes nothing", () => {
  const s = setup("list", "list", "list");
  const a = play(s, { jellies: "trucks" })!;
  expect(answer(s, a, "jellies", "trucks")).toContain("my part fits the list");
  expect(fate(s, a, "jellies")).toBe("trouble");
  expect(timeLeft(s, a)).toBe(30);
  expect(canSend(s, a, "jellies", "list")).toBe(false);
});

test("whoever didn't simply arrive has a story, and time never runs below zero", () => {
  for (const s of SETUPS) for (const a of games(s)) {
    if (schedule(s).left >= 0) expect(timeLeft(s, a)).toBeGreaterThanOrEqual(0);
    for (const id of IDS) if ((fate(s, a, id) === "fine") !== (story(s, a, id) === "")) throw new Error(`${id} has no story`);
  }
});
