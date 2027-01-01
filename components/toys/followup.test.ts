import { describe, expect, test } from "vitest";
import { LINES, MEETING, SAID, START, week, type Draft } from "./followup-model";

const drafts = LINES.reduce<Draft[]>((ds, l) => ds.flatMap((d) => l.options.map((o) => ({ ...d, [l.id]: o.id }))), [{} as Draft]);
const RIGHT: Draft = { new: "decided", date: "open", riverside: "read", email: "ask", banner: "hold" };

describe("the follow-up message", () => {
  test("only one message gets through the week, and it's the one that matches what was said", () => {
    expect(drafts).toHaveLength(72);
    expect(drafts.filter((d) => week(d).win)).toEqual([RIGHT]);
  });
  test("the draft has three wrong lines, so both leaving it and doubting everything lose", () => {
    expect(week(START).wrong.map((l) => l.id)).toEqual(["date", "email", "banner"]);
    expect(week({ ...RIGHT, new: "open" }).win).toBe(false);
    expect(week({ ...RIGHT, riverside: "somebody" }).win).toBe(false);
  });
  test("a wrong line always shows something going wrong, and a right message never does", () => {
    for (const d of drafts) {
      const w = week(d);
      const bad = w.days.flatMap((x) => x.events).filter((e) => e.bad).length;
      expect(bad >= w.wrong.length && bad > 0 === w.wrong.length > 0, JSON.stringify(d)).toBe(true);
    }
  });
  test("time lost fits inside the next meeting", () => {
    for (const d of drafts) expect(week(d).left).toBeGreaterThanOrEqual(0);
    expect(week(START).left).toBe(10);
    expect(week(RIGHT).left).toBe(MEETING);
  });
  test("every line points to something that was said", () => {
    for (const l of LINES) for (const i of l.said) expect(SAID[i], l.id).toBeDefined();
  });
});
