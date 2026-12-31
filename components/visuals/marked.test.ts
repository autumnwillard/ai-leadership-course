import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { PROPOSAL } from "./marked-model";

test("the marked proposal quotes the lab's draft word for word, in order", () => {
  const memo = readFileSync("labs/u2-3-writing/draft-memo.md", "utf8");
  let from = memo.indexOf(`# ${PROPOSAL.heading}`);
  expect(from).toBe(0);
  for (const l of PROPOSAL.lines)
    for (const quote of [l.part && `## ${l.part}\n`, l.text.replaceAll("[…]", "").trim()]) {
      if (!quote) continue;
      const at = memo.indexOf(quote, from);
      expect(at, quote).toBeGreaterThan(-1);
      from = at + quote.length;
    }
});
