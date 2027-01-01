import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const read = (f: string) => readFileSync(f, "utf8");

describe("U4.1 lab: the weekly exports", () => {
  // Good enough for these files: only titles have quotes in them.
  const week = (date: string) =>
    new Map(
      read(`labs/u4-1-make-a-tool/${date}.csv`).trim().split("\n").slice(1).map((line) => {
        const [, id, title, status, , due, note] = line.match(/^([^,]+),("[^"]*"|[^,]*),([^,]*),([^,]*),([^,]*),(.*)$/)!;
        return [id, { title: title.replaceAll('"', ""), status, due, note }] as const;
      }),
    );
  const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 864e5;
  function changes(from: string, to: string) {
    const [a, b] = [week(from), week(to)];
    const both = [...b].flatMap(([id, now]) => (a.has(id) ? [{ id, was: a.get(id)!, now }] : []));
    return {
      lostDate: both.filter((x) => x.was.due && !x.now.due).map((x) => x.now.title),
      late: both.filter((x) => x.was.due && x.now.due > x.was.due).map((x) => [x.now.title, days(x.was.due, x.now.due)]),
      earlier: both.filter((x) => x.now.due && x.now.due < x.was.due).map((x) => x.now.title),
      finished: both.filter((x) => x.now.status === "Done" && x.was.status !== "Done").map((x) => x.now.title),
      renamed: both.filter((x) => x.now.title !== x.was.title).map((x) => x.now.title),
      added: [...b].filter(([id]) => !a.has(id)).map(([, x]) => x.title),
      gone: [...a].filter(([id]) => !b.has(id)).map(([, x]) => x.title),
    };
  }

  it("gives the update that was written by hand", () => {
    const c = changes("2026-11-02", "2026-11-09");
    expect(c).toEqual({
      lostDate: ["Import old appointment books"], late: [["Spanish reminder texts", 14]], earlier: [], finished: ["Faster client search"], renamed: [], added: ["Larger text on phones"], gone: ["Color-code appointment types"],
    });
    const update = read("labs/u4-1-make-a-tool/update-2026-11-09.md");
    for (const t of [...c.lostDate, ...c.finished, ...c.added, ...c.gone, "Spanish reminder texts"]) expect(update).toContain(t);
  });

  it("has everything the lesson tells you to look for on November 16", () => {
    expect(changes("2026-11-09", "2026-11-16")).toEqual({
      lostDate: ["Book a room with an appointment"],
      late: [["Export invoices to accounting", 21], ["Reminders by text, email, or both", 1], ["Change the order of services", 1]],
      earlier: ["Waitlist for canceled appointments"],
      finished: ["Print the day's schedule", "New sign-in page"],
      renamed: ["Bigger text in the mobile app"],
      added: ["Merge duplicate clients"],
      gone: ["Undo a canceled appointment"],
    });
    expect(week("2026-11-16").get("LARK-404")!.note).toContain("Brightpath");
  });
});

describe("U4.2 lab: days available", () => {
  /** Runs the page's own script against a stand-in for the browser, and returns its daysByPerson. */
  function open() {
    const el = () => ({ append() {}, style: {} });
    const document = { getElementById: el, createElement: el };
    const script = read("labs/u4-2-prove-it/days-available.html").match(/<script>([\s\S]*)<\/script>/)![1];
    return (off: [who: string, first: string, last: string][]) =>
      runInNewContext(`${script}\ntimeOff = ${JSON.stringify(off.map(([who, first, last]) => ({ who, first: `2026-11-${first}`, last: `2026-11-${last}` })))};\nJSON.stringify(daysByPerson())`, { document, navigator: {} }) as string;
  }
  const left = (who: string, off: [string, string, string][]) => (JSON.parse(open()(off)) as { name: string; days: number }[]).find((p) => p.name === who)!.days;
  const CASES: { who: string; off: [string, string, string][]; right: number; page: number }[] = [
    { who: "Lena", off: [], right: 9, page: 9 },
    { who: "Raj", off: [["Raj", "16", "17"]], right: 7, page: 8 },
    { who: "Wes", off: [["Wes", "19", "23"]], right: 6, page: 5 },
    { who: "Raj", off: [["Raj", "16", "16"], ["Raj", "23", "25"]], right: 5, page: 7 },
  ];

  it("starts with the planted faults, so three of the four known answers don't match", () => {
    for (const c of CASES) expect(left(c.who, c.off)).toBe(c.page);
    expect(left("Raj", [["Raj", "20", "18"]])).toBeGreaterThanOrEqual(9); // backwards dates get no warning
  });

  it("has known answers that are right, by counting the days", () => {
    const WORK = [16, 17, 18, 19, 20, 23, 24, 25, 27];
    for (const c of CASES) expect(WORK.filter((d) => !c.off.some(([, a, b]) => d >= +a && d <= +b))).toHaveLength(c.right);
    const lesson = read("content/modules/u4-build-with-ai/02-have-it-prove-it-works.mdx");
    expect(lesson).toContain("They should be 9, 7, 6 and 5. At the start, the page says 9, 8, 5 and 7.");
  });

  it("leaves the answers blank for the learner, and stops the agent's editing tools from changing them", () => {
    expect(read("labs/u4-2-prove-it/known-answers.txt").match(/^ {3}(Lena|Raj|Wes):$/gm)).toHaveLength(4);
    expect(JSON.parse(read("labs/u4-2-prove-it/.claude/settings.json")).permissions.deny).toEqual(["Edit(/known-answers.txt)"]);
  });
});
