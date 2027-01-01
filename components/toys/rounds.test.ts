import { describe, expect, test } from "vitest";
import { EVENINGS, FIRST, finished, HAPPENED_ORDER, HOMES, LEFT, listed, openProblems, PANELS, QUEUES, saturday, send, ending, WANT, type Happened, type Panel, type Tool, type Want } from "./rounds-model";

const say = (t: Tool, h: Happened | null, w: Want | null, cut: Panel[] = []) => send(t, h, w, cut).tool;
const play = (...turns: [Happened | null, Want | null, Panel[]?][]) => turns.reduce((t, [h, w, c]) => say(t, h, w, c), FIRST);
const won = (t: Tool, used = 1) => ending(t, used).won;
const wants = WANT.map((w) => w.id);

describe("rounds toy", () => {
  test("the first version isn't ready, and a clear message about each problem solves it", () => {
    expect(won(FIRST, 0)).toBe(false);
    const both = play(["eggs", "before"], ["ticks", "kept"]);
    expect(won(both, 2)).toBe(true);
    expect(finished(both)).toBe(false); // good enough, with something left
    const all = play(["eggs", "before", ["weather", "weeks"]], ["ticks", "kept"], ["find", "fast"]);
    expect(finished(all)).toBe(true);
  });
  test("fixing one serious problem isn't enough", () => {
    for (const t of [play(["eggs", "before"]), play(["ticks", "kept"]), play(["eggs", "before"], ["find", "fast"])]) expect(won(t)).toBe(false);
  });
  test("saying what's wrong vaguely, or asking for a look, never fixes the eggs", () => {
    for (const w of wants) expect(say(FIRST, "messy", w).eggs).toBe(false);
    for (const h of HAPPENED_ORDER) for (const w of ["clean", "chart", "bigger", "fast"] as Want[]) expect(say(FIRST, h, w).eggs).toBe(false);
  });
  test("repeating any one message never wins", () => {
    for (const h of HAPPENED_ORDER)
      for (const w of wants) {
        let t = FIRST;
        for (let i = 0; i < EVENINGS; i++) t = say(t, h, w, ["weather", "weeks"]);
        expect(won(t)).toBe(false);
      }
  });
  test("one more evening can make a finished tool worse", () => {
    const all = play(["eggs", "before", ["weather", "weeks"]], ["ticks", "kept"], ["find", "fast"]);
    expect(won(say(all, "messy", "clean"))).toBe(false); // the egg notes go back behind an icon
    for (const w of wants) expect(finished(say(all, "messy", w))).toBe(w === "bigger" || w === "kept" || w === "fast");
  });
  test("cutting everything isn't the answer, because one of the three is used", () => {
    const t = play(["eggs", "before", Object.keys(PANELS) as Panel[]], ["ticks", "kept"], ["find", "fast"]);
    expect(saturday(t).filter((r) => r.grade !== "good").map((r) => r.id)).toEqual(["left"]);
  });
  test("every message gets a reply, and a change the screen can show or a reason there isn't one", () => {
    const states = [FIRST, play(["eggs", "before"]), play(["ticks", "kept"], ["find", "fast"])];
    for (const t of states)
      for (const h of openProblems(t))
        for (const w of wants) {
          const { tool, reply } = send(t, h, w, []);
          expect(reply.length).toBeGreaterThan(20);
          expect(tool.changed.length > 0 || /left it|nothing to change/.test(reply)).toBe(true);
        }
  });
  test("the people in the queue are on the list, and far enough down to scroll in the first version", () => {
    for (const q of QUEUES) {
      expect(HOMES.indexOf(q.find)).toBeGreaterThan(10);
      expect([q.find.been, q.note.been, q.partner.been, q.note.note]).toEqual([undefined, undefined, true, true]);
    }
    expect(LEFT).toBe(7);
    expect(listed({ ...FIRST, find: true }).map((h) => h.last).slice(0, 3)).toEqual(["Arroyo", "Bell", "Calder"]);
    expect(HOMES).toHaveLength(16);
  });
});
