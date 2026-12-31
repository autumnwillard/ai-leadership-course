import { expect, test } from "vitest";
import { BEFORE, change, customers, easy, holds, MAINS, PARTNERS, report, rush, team, TELLS, verdict, type Setup } from "./gauge-model";

const all: Setup[] = MAINS.flatMap((m) => PARTNERS.flatMap((p) => TELLS.map((t) => ({ main: m.id, partner: p.id, told: t.id }))));
const id = (s: Setup) => `${s.main}+${s.partner}+${s.told}`;

test("only four setups hold up: what clinics get, with a number that pulls against it, explained to the team", () => {
  expect(all.filter(holds).map(id)).toEqual(["days+back+told", "days+oldest+told", "finished+back+told", "finished+oldest+told"]);
  expect(all.filter((s) => verdict(s).good)).toEqual(all.filter(holds));
});

test("none of the four is perfect: each leaves one thing worse, and says so", () => {
  for (const s of all.filter(holds)) {
    const c = customers(s);
    expect(change("wait", c.wait)).toBe("better");
    const worse = (["back", "oldest"] as const).filter((k) => change(k, c[k]) === "worse");
    expect(worse).toEqual([s.partner === "back" ? "oldest" : "back"]);
    expect(verdict(s).next).toMatch(/still misses .*can't say how much of this was AI/);
  }
});

test("every main number looks better in the report, whatever happens to clinics", () => {
  for (const s of all) {
    const m = MAINS.find((x) => x.id === s.main)!;
    if (m.before === null) continue;
    const up = (report(s).main - m.before) * (m.to - m.from);
    expect(up, id(s)).toBeGreaterThan(0);
  }
});

test("counting output or use never makes the wait shorter", () => {
  for (const s of all.filter((x) => ["prs", "usage", "hours"].includes(x.main))) expect(customers(s).wait).toBeGreaterThanOrEqual(BEFORE.wait);
});

test("people take fewer shortcuts when they know what the number is for", () => {
  for (const s of all.filter((x) => x.told === "quiet")) {
    const told = customers({ ...s, told: "told" });
    if (easy(s) !== "none") expect(told.oldest).toBeLessThan(customers(s).oldest);
    if (rush(s) !== "none") expect(told.back).toBeLessThan(customers(s).back);
  }
});

test("what people do matches what clinics get", () => {
  for (const s of all) {
    const [raj, wes, lena] = team(s);
    if (rush(s) !== "none") expect(raj.bent).toBe(true);
    if (easy(s) !== "none") expect(wes.bent).toBe(true);
    if (s.told === "each") expect(lena.did).toMatch(/helps Wes less/);
    if (holds(s)) expect(team(s).filter((a) => a.bent)).toHaveLength(1);
  }
});

test("the text agrees with the numbers", () => {
  const s: Setup = { main: "days", partner: "oldest", told: "told" };
  expect(customers(s).back).toBe(7);
  expect(verdict(s).next).toContain("Seven of 40 came back, up from four");
  expect(customers({ ...s, partner: "none", told: "quiet" }).oldest - BEFORE.oldest).toBe(13);
});
