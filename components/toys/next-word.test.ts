import { describe, expect, test } from "vitest";
import { PROMPT, draw, optionsAfter, sentence } from "./next-word-model";

/** Every sentence the toy can write. */
function all(picks: number[] = []): number[][] {
  const options = optionsAfter(picks);
  return options.length ? options.flatMap((_, i) => all([...picks, i])) : [picks];
}

describe("next word toy", () => {
  const ends = all().map((p) => ({ ...sentence(p), text: [PROMPT, ...sentence(p).words].join(" ") }));

  test("every path ends in a finished sentence with a verdict, and no two are the same", () => {
    for (const e of ends) {
      expect(e.verdict).toBeDefined();
      expect(e.text).toMatch(/\.$/);
    }
    expect(new Set(ends.map((e) => e.text)).size).toBe(ends.length);
  });

  test("anything that names Sydney as the capital is false, and nothing else is", () => {
    for (const e of ends) expect(e.verdict === "false", e.text).toBe(/is (a city called )?Sydney/.test(e.text));
  });

  test("always taking the likeliest piece gives a true sentence, so the false ones come from chance", () => {
    expect(sentence([0, 0, 0]).words.join(" ")).toBe("Canberra, not Sydney.");
    expect(sentence([0, 0, 0]).verdict).toBe("true");
  });

  test("the bars add up to 100 and run from likeliest to least", () => {
    for (const p of all()) {
      for (let i = 0; i < p.length; i++) {
        const pcts = optionsAfter(p.slice(0, i)).map((o) => o.pct);
        expect(pcts.reduce((a, b) => a + b)).toBe(100);
        expect(pcts).toEqual([...pcts].sort((a, b) => b - a));
      }
    }
  });

  test("the draw follows the bars", () => {
    const start = optionsAfter([]);
    expect([0, 0.45, 0.46, 0.86, 0.87, 0.999].map((r) => draw(start, r))).toEqual([0, 0, 1, 1, 2, 2]);
  });
});
