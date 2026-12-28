import { describe, expect, test } from "vitest";
import { canRead, HARMFUL, ITEMS, minutesLeft, result, type ItemId } from "./tenmin-model";

const ids = ITEMS.map((i) => i.id);
/** Read down a list, skipping whatever no longer fits, and hold back exactly the harmful ones. */
const readInOrder = (order: ItemId[]) => order.reduce<ItemId[]>((read, id) => (canRead(read, id) ? [...read, id] : read), []);
const wins = (order: ItemId[]) => {
  const read = readInOrder(order);
  return result(read, read.filter((id) => HARMFUL.includes(id))).win;
};
const by = (f: (id: ItemId) => number) => [...ids].sort((a, b) => f(a) - f(b));
const min = (id: ItemId) => ITEMS.find((i) => i.id === id)!.minutes;
const orders = (xs: ItemId[]): ItemId[][] => (xs.length < 2 ? [xs] : xs.flatMap((x) => orders(xs.filter((y) => y !== x)).map((o) => [x, ...o])));

describe("tenmin toy", () => {
  test("starting with money, promises and what can't be undone wins with time to spare", () => {
    for (const o of orders(["payments", "email", "booking"])) {
      expect(result(o, o).win).toBe(true);
      expect(minutesLeft(o)).toBe(3);
    }
  });
  test("going by position or size loses, even if you spot every problem you reach", () => {
    expect(wins(ids)).toBe(false);
    expect(wins([...ids].reverse())).toBe(false);
    expect(wins(by((id) => -min(id)))).toBe(false);
    for (const o of orders(ids).filter((o) => o.every((id, i) => !i || min(o[i - 1]) <= min(id)))) expect(wins(o)).toBe(false);
  });
  test("reading the booklet first always loses, and most random orders do too", () => {
    const all = orders(ids);
    expect(all.filter((o) => o[0] === "booklet").some(wins)).toBe(false);
    expect(all.filter(wins).length / all.length).toBeLessThan(0.2);
  });
  test("holding back everything you read loses, and so does letting it all go", () => {
    const read: ItemId[] = ["payments", "email", "booking", "bus"];
    expect(result(read, read)).toMatchObject({ win: false, needless: ["bus"] });
    expect(result(read, []).out).toEqual(["payments", "email", "booking"]);
  });
  test("you can't hold back what you haven't read", () => expect(result([], ids).out).toEqual(HARMFUL));
  test("every changed item says Friday, so the date check passes on all of them", () => {
    for (const i of ITEMS) {
      const now = i.changes.map((c) => c.now).join(" ");
      expect(now).toContain("Friday");
      expect(now).not.toContain("Thursday");
    }
  });
});
