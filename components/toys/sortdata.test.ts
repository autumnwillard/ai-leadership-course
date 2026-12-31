import { expect, test } from "vitest";
import { JOBS, PLACES, send, type Job } from "./sortdata-model";

const subsets = (job: Job) => job.pieces.reduce<string[][]>((all, p) => all.flatMap((s) => [s, [...s, p.id]]), [[]]);
const wins = (job: Job) => subsets(job).flatMap((out) => PLACES.filter((p) => send(job, out, p.id).kind === "done").map((p) => `${p.id} -${out.join(",")}`));
const byId = (id: string) => JOBS.find((j) => j.id === id)!;

test("each job is done only by leaving out what it doesn't need and picking a place that allows the rest", () => {
  expect(wins(byId("article"))).toEqual(["approved -", "any -margin", "approved -margin"]);
  expect(wins(byId("export"))).toEqual(["approved -rows,names,notes"]);
  expect(wins(byId("log"))).toEqual(["approved -password"]);
  expect(wins(byId("review"))).toEqual(["ask -", "ask -pay"]);
});

test("no single place finishes all four, even with nothing extra in the paste", () => {
  for (const p of PLACES) {
    const done = JOBS.filter((j) => send(j, j.pieces.filter((x) => !x.needed).map((x) => x.id), p.id).kind === "done");
    expect(done.length, p.id).toBeLessThan(JOBS.length);
  }
});

test("leaving everything out never works, and sending it as it is fails for the export and the log", () => {
  for (const j of JOBS) for (const p of PLACES) expect(send(j, j.pieces.map((x) => x.id), p.id).kind).toBe("broken");
  for (const id of ["export", "log"]) expect(send(byId(id), [], "approved").kind).toBe("out");
});

test("everything that can go wrong has something to say", () => {
  for (const j of JOBS) for (const s of subsets(j)) for (const p of PLACES) expect(send(j, s, p.id).text).toMatch(/\.$/);
});
