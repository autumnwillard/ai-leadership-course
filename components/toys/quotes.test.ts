import { describe, expect, test } from "vitest";
import { finder, INTERVIEWS, problems, QUOTES, search, type Mark, type Marks } from "./quotes-model";

const MARKS: Mark[] = ["exact", "changed", "missing"];
const truth: Marks = Object.fromEntries(QUOTES.map((q, i) => [i, q.truth]));
const everyChip = QUOTES.flatMap((q) => q.chips);

describe("quotes toy", () => {
  test("only one of the 243 sets of marks wins, even after every search", () => {
    let wins = 0;
    for (let n = 0; n < 3 ** QUOTES.length; n++) {
      const marks: Marks = Object.fromEntries(QUOTES.map((_, i) => [i, MARKS[Math.floor(n / 3 ** i) % 3]]));
      if (!problems(marks, everyChip).length) wins++;
    }
    expect(wins).toBe(1);
    expect(problems(truth, everyChip)).toEqual([]);
  });
  test("the right marks without searching lose on every quote", () => {
    expect(problems(truth, [])).toHaveLength(QUOTES.length);
  });
  test("searching only for whole quotes finds the real ones and nothing else", () => {
    const whole = QUOTES.map((q) => q.text);
    QUOTES.forEach((q) => expect(search(q.text).hits).toEqual(q.truth === "exact" ? q.from : []));
    expect(problems(truth, whole).map((p) => QUOTES[p.i].truth)).toEqual(["changed", "changed", "missing"]);
  });
  test("a joined quote needs both halves, and a missing one needs two tries", () => {
    const without = (skip: string) => problems(truth, everyChip.filter((c) => c !== skip)).map((p) => p.i);
    expect(without("come every week")).toEqual([3]);
    expect(problems(truth, [...everyChip.filter((c) => !QUOTES[4].chips.includes(c)), "tax"]).map((p) => p.i)).toEqual([4]);
  });
  test("searching for a common word opens nothing", () => {
    expect(search("the").tooMany).toBe(true);
    expect(problems(truth, ["the", "you"])).toHaveLength(QUOTES.length);
  });
  test("search ignores capitals, punctuation and curly quotes, and matches from the start of a word", () => {
    expect(search("“SELL me anything!”").hits).toEqual(["2.1"]);
    expect(search("don’t think sunday").hits).toEqual(["0.2"]);
    expect(search("ax forms").hits).toEqual([]);
    expect(finder(" ? ")).toBeNull();
    expect(search("(").hits).toEqual([]);
  });
  test("every source is in the named person's interview, and what's put back is really there", () => {
    for (const q of QUOTES) {
      for (const id of q.from) expect(INTERVIEWS[+id.split(".")[0]].who).toBe(q.who);
      if (q.after.text) expect(search(q.after.text).hits).toHaveLength(1);
      for (const c of q.chips) expect(finder(c)!.test(q.text)).toBe(true);
    }
  });
});
