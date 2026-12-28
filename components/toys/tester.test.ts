import { describe, expect, test } from "vitest";
import { NOTE, omar, PARTS, SAYS, watch, type PartId } from "./tester-model";

const cuts = Array.from({ length: 2 ** PARTS.length }, (_, n) => PARTS.filter((_, i) => n & (1 << i)).map((p) => p.id));
const extras: PartId[] = ["discount", "icing", "shops"];

describe("tester toy", () => {
  test("only one page and one task give a useful test", () => {
    const useful = cuts.flatMap((cut) => SAYS.filter((s) => watch(cut, s.id).verdict === "useful").map((s) => ({ cut, say: s.id })));
    expect(useful).toEqual([{ cut: extras, say: "task" }]);
  });
  test("any extra left in spoils the test", () => {
    for (const left of extras) expect(watch(extras.filter((x) => x !== left), "task").verdict).toBe("distracted");
  });
  test("a hint gets the right answer without showing anything", () => {
    for (const cut of [[], extras]) {
      expect(watch(cut, "hint").answer).toContain("Dock Street");
      expect(watch(cut, "hint").verdict).toBe("hinted");
    }
  });
  test("cutting the pickup line or the order button is noticed", () => {
    expect(watch([...extras, "pickup"], "task").verdict).toBe("silent");
    expect(watch([...extras, "order"], "task").verdict).toBe("stuck");
  });
  test("she looks down the page in order, and only at what's there unless she's stuck", () => {
    for (const cut of cuts)
      for (const s of SAYS) {
        const w = watch(cut, s.id);
        const at = w.steps.map((x) => PARTS.findIndex((p) => p.id === x.part));
        expect(at).toEqual([...at].sort((a, b) => a - b));
        if (w.verdict !== "stuck") expect(w.steps.filter((x) => cut.includes(x.part))).toEqual([]);
      }
  });
  test("one note out of eighteen is honest and useful", () => {
    const notes = NOTE.who.options.flatMap((a) => NOTE.did.options.flatMap((b) => NOTE.open.options.map((c) => ({ who: a.id, did: b.id, open: c.id }))));
    expect(notes).toHaveLength(18);
    expect(notes.filter((n) => omar(n).ok)).toEqual([{ who: "one", did: "said", open: "hurry" }]);
  });
});
