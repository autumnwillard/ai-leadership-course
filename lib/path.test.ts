import { existsSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import {
  coreDone,
  corePath,
  currentLesson,
  forTrack,
  inTrack,
  isAway,
  isCore,
  isOptional,
  isTrackChoice,
  lastOpened,
  neighbors,
  openObjectives,
  quizQuestions,
  trackUnpicked,
  type PathLesson,
  type PathProgress,
  type TrackChoice,
} from "./path";

const lesson = (key: string, over: Partial<PathLesson> = {}, objectives: string[] = []): PathLesson => {
  const [id, slug] = key.split("/");
  return { key, module: { id }, lesson: { slug, objectives }, written: true, deeper: false, ...over };
};
const deeper = { deeper: true };
// a: core, deeper, core, deeper · b: core, planned · c: core
const course = [
  lesson("a/1", {}, ["a.one"]),
  lesson("a/2", deeper, ["a.two"]),
  lesson("a/3", {}, ["a.three"]),
  lesson("a/4", deeper, ["a.two"]),
  lesson("b/1"),
  lesson("b/2", { written: false }),
  lesson("c/1"),
];
/** Lessons in the order they were opened; "+" marks a finished one. */
const seen = (...keys: string[]): PathProgress =>
  Object.fromEntries(keys.map((k, i) => [k.replace("+", ""), { status: k.endsWith("+") ? ("completed" as const) : ("started" as const), startedAt: new Date(1000 + i) }]));
const next = (...keys: string[]) => currentLesson(course, seen(...keys))?.key;

describe("what comes next", () => {
  it("starts at the first core lesson and steps over deeper and planned ones", () => {
    expect(next()).toBe("a/1");
    expect(next("a/1+")).toBe("a/3");
    expect(next("a/1+", "a/3+", "b/1+")).toBe("c/1");
  });
  it("continues a lesson in progress, deeper or not", () => {
    expect(next("a/1+", "a/2")).toBe("a/2");
    expect(next("a/1+", "a/3")).toBe("a/3");
  });
  it("goes on to the next core lesson after a deeper one", () => expect(next("a/1+", "a/2+")).toBe("a/3"));
  it("comes back for core lessons that were passed over", () => expect(next("c/1+")).toBe("a/1"));
  it("has nothing left once the core is done, unless a deeper lesson is open", () => {
    const core = ["a/1+", "a/3+", "b/1+", "c/1+"];
    expect(next(...core)).toBeUndefined();
    expect(next(...core, "a/4")).toBe("a/4");
  });
  it("knows the lesson opened last", () => expect(lastOpened(course, seen("a/3+", "a/1"))?.key).toBe("a/1"));
});

describe("done", () => {
  const mod = (id: string) => course.filter((l) => l.module.id === id);
  it("a module is done with its core lessons", () => {
    expect(coreDone(mod("a"), seen("a/1+", "a/2+"))).toBe(false);
    expect(coreDone(mod("a"), seen("a/1+", "a/3+"))).toBe(true);
    expect(coreDone(mod("b"), seen("b/1+"))).toBe(true);
  });
  it("a module with nothing written never is", () => expect(coreDone([lesson("d/1", { written: false })], {})).toBe(false));
});

describe("a module where you pick two", () => {
  const cap = ["1", "2", "3", "4"].map((n) => ({ ...lesson(`cap/${n}`, {}, [`cap.${n}`]), module: { id: "cap", pick: 2 } }));
  const all = [lesson("a/1"), ...cap];
  const counted = (...keys: string[]) => corePath(all, seen(...keys)).map((l) => l.key);
  it("counts two, whichever they are", () => {
    expect(counted()).toEqual(["a/1", "cap/1", "cap/2"]);
    expect(counted("cap/4+")).toEqual(["a/1", "cap/1", "cap/4"]);
    expect(counted("cap/2+", "cap/4+")).toEqual(["a/1", "cap/2", "cap/4"]);
    expect(counted("cap/1+", "cap/2+", "cap/3+")).toEqual(["a/1", "cap/1", "cap/2"]);
  });
  it("counts one in progress before one that isn't started", () => expect(counted("cap/3")).toEqual(["a/1", "cap/1", "cap/3"]));
  it("is done after any two, and suggests no more", () => {
    expect(coreDone(all, seen("a/1+", "cap/4+"))).toBe(false);
    expect(currentLesson(all, seen("a/1+", "cap/4+"))?.key).toBe("cap/1");
    expect(coreDone(all, seen("a/1+", "cap/3+", "cap/4+"))).toBe(true);
    expect(currentLesson(all, seen("a/1+", "cap/3+", "cap/4+"))).toBeUndefined();
  });
  it("still continues a third one once it's open", () => expect(currentLesson(all, seen("a/1+", "cap/3+", "cap/4+", "cap/1"))?.key).toBe("cap/1"));
  it("shows the objectives of the ones that count", () => expect([...openObjectives(cap, seen("cap/3+", "cap/4+"))]).toEqual(["cap.3", "cap.4"]));
});

describe("around a lesson", () => {
  const near = (key: string) => {
    const n = neighbors(course, key);
    return [n.prev?.key, n.next?.key, n.deeper.map((l) => l.key)];
  };
  it("goes through a module's deeper lessons in order, then on to the next module", () => {
    const m = [lesson("a/1"), lesson("a/2", deeper), lesson("a/3", deeper), lesson("b/1")];
    const beside = (key: string) => [neighbors(m, key).prev?.key, neighbors(m, key).next?.key];
    expect(beside("a/1")).toEqual([undefined, "b/1"]);
    expect(beside("a/2")).toEqual(["a/1", "a/3"]);
    expect(beside("a/3")).toEqual(["a/2", "b/1"]);
    expect(beside("b/1")).toEqual(["a/1", undefined]);
  });
  it("links core lessons to each other and offers the module's other deeper ones", () => {
    expect(near("a/1")).toEqual([undefined, "a/3", ["a/2", "a/4"]]);
    expect(near("a/2")).toEqual(["a/1", "a/3", ["a/4"]]);
    expect(near("b/1")).toEqual(["a/3", "c/1", []]);
  });
});

describe("the role track", () => {
  const eng = { track: "engineering" as const };
  const prod = { track: "product" as const };
  const all = [
    lesson("l/1"),
    lesson("l/2", deeper),
    lesson("e/1", eng, ["e.one"]),
    lesson("e/2", eng),
    lesson("p/1", prod, ["p.one"]),
    lesson("q/1", prod),
    lesson("cap/1"),
  ];
  const core = (choice: TrackChoice | null) => corePath(forTrack(all, choice)).map((l) => l.key);
  const up = (choice: TrackChoice | null, ...keys: string[]) => currentLesson(forTrack(all, choice), seen(...keys))?.key;
  const near = (choice: TrackChoice | null, key: string) => {
    const n = neighbors(forTrack(all, choice), key);
    return [n.prev?.key, n.chooseTrack ? "choose" : n.next?.key];
  };

  it("counts only the chosen one", () => {
    expect(core("engineering")).toEqual(["l/1", "e/1", "e/2", "cap/1"]);
    expect(core("product")).toEqual(["l/1", "p/1", "q/1", "cap/1"]);
    expect(core("both")).toEqual(["l/1", "e/1", "e/2", "p/1", "q/1", "cap/1"]);
    expect(core(null)).toEqual(["l/1", "cap/1"]);
  });
  it("labels the other one optional, and neither before there's a choice", () => {
    const optional = (choice: TrackChoice | null) => forTrack(all, choice).filter(isOptional).map((l) => l.key);
    expect(optional("engineering")).toEqual(["l/2", "p/1", "q/1"]);
    expect(optional(null)).toEqual(["l/2"]);
    expect([trackUnpicked(forTrack(all, null)), trackUnpicked(forTrack(all, "product")), trackUnpicked(all)]).toEqual([true, false, false]);
  });
  it("goes from the shared lessons through the chosen track to the capstones", () => {
    expect(near("engineering", "l/1")).toEqual([undefined, "e/1"]);
    expect(near("engineering", "e/2")).toEqual(["e/1", "cap/1"]);
    expect(near("engineering", "cap/1")).toEqual(["e/2", undefined]);
    expect(near("product", "l/1")).toEqual([undefined, "p/1"]);
    expect(near("both", "e/2")).toEqual(["e/1", "p/1"]);
    expect(up("engineering", "l/1+", "e/1+", "e/2+")).toBe("cap/1");
  });
  it("follows the other track to its end, then goes on along the path", () => {
    expect(near("engineering", "p/1")).toEqual(["e/2", "q/1"]);
    expect(near("engineering", "q/1")).toEqual(["p/1", "cap/1"]);
    expect(up("engineering", "l/1+", "p/1")).toBe("p/1");
    expect(up("engineering", "l/1+", "p/1+")).toBe("e/1");
  });
  it("asks for a choice after the shared lessons, before any capstone", () => {
    expect(near(null, "l/1")).toEqual([undefined, "choose"]);
    expect(near(null, "l/2")).toEqual(["l/1", "choose"]);
    expect(near(null, "e/1")).toEqual(["l/1", "e/2"]);
    expect(near(null, "e/2")).toEqual(["e/1", "choose"]);
    expect(near(null, "q/1")).toEqual(["p/1", "choose"]);
    expect(near(null, "cap/1")).toEqual(["l/1", undefined]);
    expect(up(null)).toBe("l/1");
    expect(up(null, "l/1+")).toBeUndefined();
    expect(up(null, "l/1+", "cap/1")).toBe("cap/1");
  });
  it("is done without the other one, and shows its objectives once they're finished", () => {
    const list = forTrack(all, "engineering");
    const done = seen("l/1+", "e/1+", "e/2+", "cap/1+");
    expect(coreDone(list, done)).toBe(true);
    expect([...openObjectives(list, done)]).toEqual(["e.one"]);
    expect([...openObjectives(list, { ...done, ...seen("p/1+") })]).toEqual(["e.one", "p.one"]);
  });
  it("still asks every question in the other track's quizzes", () => {
    const mod = forTrack(all, "engineering").filter((l) => l.module.id === "p");
    expect(quizQuestions([{ objective: "p.one" }], mod, {})).toHaveLength(1);
  });
  it("leaves the other track's modules out of suggestions, and none before there's a choice", () => {
    const modules = [{ id: "l" }, { id: "e", ...eng }, { id: "p", ...prod }];
    const ids = (choice: TrackChoice | null) => inTrack(modules, choice).map((m) => m.id);
    expect(ids("engineering")).toEqual(["l", "e"]);
    expect(ids("product")).toEqual(["l", "p"]);
    expect(ids("both")).toEqual(["l", "e", "p"]);
    expect(ids(null)).toEqual(["l", "e", "p"]);
  });
  it("accepts only a real choice", () => expect(["engineering", "product", "both", "judge", null, undefined].map(isTrackChoice)).toEqual([true, true, true, false, false, false]));
});

describe("the module quiz", () => {
  const mod = course.slice(0, 4);
  const qs = [{ id: "core", objective: "a.one" }, { id: "both", objective: "a.two" }, { id: "first", objective: "a.two", lesson: "2" }];
  const asked = (...keys: string[]) => quizQuestions(qs, mod, seen(...keys)).map((q) => q.id);
  it("asks about core lessons, and about deeper ones once they're finished", () => {
    expect(asked()).toEqual(["core"]);
    expect(asked("a/2")).toEqual(["core"]);
    expect(asked("a/2+")).toEqual(["core", "first"]);
    expect(asked("a/2+", "a/4+")).toEqual(["core", "both", "first"]);
  });
  it("counts objectives the same way", () => {
    expect([...openObjectives(mod, {})]).toEqual(["a.one", "a.three"]);
    expect([...openObjectives(mod, seen("a/4+"))]).toContain("a.two");
  });
});

describe("away", () => {
  const now = new Date(2026, 11, 30, 9);
  it("is a week or more since the last visit", () => {
    expect(isAway([], now)).toBe(false);
    expect(isAway([new Date(2026, 11, 1), new Date(2026, 11, 24, 8)], now)).toBe(false);
    expect(isAway([new Date(2026, 11, 23, 23)], now)).toBe(true);
  });
});

describe("the course's core path", () => {
  const read = (rel: string) => parse(readFileSync(`content/${rel}`, "utf8"));
  const blocks = (read("course.yaml") as { blocks: { id: string; modules: string[] }[] }).blocks;
  const lessons = blocks.flatMap((b) =>
    b.modules.flatMap((id) => {
      const m = read(`modules/${id}/module.yaml`) as { code: string; lessons: { slug: string; deeper?: boolean }[] };
      return m.lessons.map((l, i) => ({ block: b.id, code: `${m.code}.${i + 1}`, deeper: !!l.deeper, written: existsSync(`content/modules/${id}/${l.slug}.mdx`) }));
    }),
  );
  it("holds the core Use lessons", () =>
    expect(lessons.filter((l) => l.block === "use" && isCore(l)).map((l) => l.code)).toEqual(
      ["U0.1", "U0.2", "U0.3", "U1.1", "U1.2", "U1.3", "U1.4", "U2.1", "U2.2", "U2.3", "U2.4", "U2.5", "U2.6", "U2.7", "U3.1", "U3.2", "U4.1", "U4.2", "U4.3", "U4.4", "U4.5"],
    ));
  it("puts a module's optional lessons after its core ones, so Next never skips a number", () => {
    const early = lessons.filter((l, i) => l.deeper && lessons.slice(i + 1).some((x) => !x.deeper && x.code.split(".")[0] === l.code.split(".")[0]));
    expect(early).toEqual([]);
  });
  it("has every lesson outside Use on it", () => expect(lessons.filter((l) => l.block !== "use" && l.deeper)).toEqual([]));
});
