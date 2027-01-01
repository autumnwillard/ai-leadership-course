import { describe, expect, it } from "vitest";
import { lessonTime, longTotal, shortTotal, sumTime } from "./time";

describe("lesson time", () => {
  it("splits a lesson into reading and lab", () => {
    expect(lessonTime({ minutes: 27, lab: { minutes: 15 } })).toEqual({ read: 12, lab: 15, chat: 0 });
    expect(lessonTime({ minutes: 27, lab: { minutes: 15, chat: true } })).toEqual({ read: 12, lab: 15, chat: 15 });
    expect(lessonTime({ minutes: 15 })).toEqual({ read: 15, lab: 0, chat: 0 });
  });
  it("adds times up", () => expect(sumTime([{ read: 12, lab: 15, chat: 15 }, { read: 15, lab: 10, chat: 0 }])).toEqual({ read: 27, lab: 25, chat: 15 }));
  it("words totals", () => {
    expect([45, 90, 114].map(shortTotal)).toEqual(["45 min", "1.5 h", "1.9 h"]);
    expect([45, 58, 60, 100, 660].map(longTotal)).toEqual(["45 minutes", "58 minutes", "1 hour", "1.5 hours", "11 hours"]);
  });
});
