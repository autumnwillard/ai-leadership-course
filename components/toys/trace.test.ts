import { describe, expect, test } from "vitest";
import { CLAIMS, FILES, message, send, STEPS, type FileId, type Marks } from "./trace-model";

const CHOICES: (FileId | "" | undefined)[] = [undefined, "", ...FILES.map((f) => f.id)];
const every: Marks[] = CLAIMS.reduce<Marks[]>((all, c) => all.flatMap((m) => CHOICES.map((v) => (v === undefined ? m : { ...m, [c.id]: v }))), [{}]);

describe("trace toy", () => {
  test("only one of the 10,000 messages wins: the two guesses, each with its own file", () => {
    expect(every).toHaveLength(10_000);
    expect(every.filter((m) => send(m).win)).toEqual([{ allergy: "guest-forms.txt", hall: "hall-contract.txt" }]);
  });
  test("asking if it's sure, or to check again without a file, changes nothing", () => {
    expect(message({})).toEqual(["Are you sure about all of that?"]);
    for (const m of [{}, { allergy: "", hall: "" }] as Marks[]) expect(send(m)).toMatchObject({ reads: [], fixed: [], win: false });
  });
  test("rechecking everything fixes the answer but doesn't win", () => {
    const o = send(Object.fromEntries(CLAIMS.map((c) => [c.id, c.source])) as Marks);
    expect(o.fixed).toEqual(["allergy", "hall"]);
    expect(o.win).toBe(false);
  });
  test("the guesses are exactly the statements whose file wasn't read in full", () => {
    for (const c of CLAIMS) expect(!!c.fixed).toBe(FILES.find((f) => f.id === c.source)!.saw !== "all");
  });
  test("the step list and the folder agree about what was read", () => {
    expect(STEPS.flatMap((s) => s.file ?? []).sort()).toEqual(FILES.filter((f) => f.saw !== "none").map((f) => f.id).sort());
  });
});
