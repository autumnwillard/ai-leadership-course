import { describe, expect, test } from "vitest";
import { CLAIMS, decide, LOOKS, NOTES, send, VENUES, type Marks, type NoteId } from "./handover-model";

const all = NOTES.map((n) => n.id);
const need: NoteId[] = ["size", "stairs", "budget", "thursday", "food", "source", "unsure"];
const stale: NoteId[] = ["friday", "kitchen"];
const sets = Array.from({ length: 2 ** all.length }, (_, n) => new Set(all.filter((_, i) => n & (1 << i))));

describe("the subagent's message", () => {
  test("wins only with everything that's still true, and nothing that changed", () => {
    for (const s of sets) expect(send(s).win, [...s].join()).toBe(need.every((id) => s.has(id)) && !stale.some((id) => s.has(id)));
  });
  test("carrying the whole conversation over finds nothing", () => expect(send(new Set(all)).pick).toBeUndefined());
  test("each gap leads to its own bad pick", () => {
    const pick = (without: NoteId) => send(new Set(need.filter((n) => n !== without))).pick?.name;
    expect(["stairs", "budget", "size", "thursday", "food", "unsure"].map((n) => pick(n as NoteId))).toEqual(["The Loft", "Grand Pavilion", "The Snug", "Harbor Rooms", "Garden Café", "The Orchard"]);
    expect(pick("source")).toBe("Mill House");
  });
  test("there are thirty listings, and the good message leads to the report in part 2", () => {
    expect(VENUES).toHaveLength(30);
    expect(new Set(VENUES.map((x) => x.name)).size).toBe(30);
    const { pick, aside } = send(new Set(need));
    expect(pick).toMatchObject({ name: "Mill House", seats: 20, price: 540 });
    expect(VENUES.indexOf(pick!)).toBe(8); // "Listing 9"
    expect(aside.map((x) => x.name)).toEqual(["The Orchard"]);
  });
});

describe("the subagent's report", () => {
  const truth = (ids: string[]): Marks => Object.fromEntries(ids.map((id) => [id, CLAIMS.find((c) => c.id === id)!.ok ? "same" : "differs"]));
  test("wins only if you look up both the stairs and the date", () => {
    const ids = CLAIMS.map((c) => c.id);
    for (let n = 0; n < 2 ** ids.length; n++) {
      const opened = ids.filter((_, i) => n & (1 << i));
      if (opened.length > LOOKS) continue;
      expect(decide(truth(opened), "back").win).toBe(opened.includes("stairs") && opened.includes("date"));
      expect(decide(truth(opened), "book").win).toBe(false);
    }
  });
  test("a listing you misread doesn't count", () => {
    expect(decide({ stairs: "same", date: "differs" }, "back").win).toBe(false);
    expect(decide({ stairs: "differs", date: "differs", price: "differs" }, "back").win).toBe(false);
  });
});
