import { expect, test } from "vitest";
import { OTHER_AGENTS, THINGS } from "./other-agents";

test.each(OTHER_AGENTS.map((a) => [a.name, a] as const))("%s: says something for every row, and links to its instructions", (_, { docs, does }) => {
  expect(Object.keys(does).sort()).toEqual(THINGS.map((t) => t.id).sort());
  for (const { id } of THINGS) expect(does[id].trim(), id).not.toBe("");
  expect(new URL(docs).protocol).toBe("https:");
});
