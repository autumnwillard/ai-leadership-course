import { expect, it } from "vitest";
import { covers, NEEDED, PRODUCTS, WEEK } from "./tryout-model";

it("only one product does what the week needed, and it has fewer features and a lower price", () => {
  expect(NEEDED).toEqual(["days", "other", "parts"]);
  expect(PRODUCTS.map((p) => covers(p.id))).toEqual([1, 0, 3]);
  const [grand, neat, plain] = PRODUCTS;
  expect(plain.price).toBeLessThan(Math.min(grand.price, neat.price));
  expect(plain.has.length).toBeLessThan(grand.has.length);
  expect(WEEK.some((d) => !d.needs)).toBe(true);
});
