import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { describe, expect, it } from "vitest";
import { cleanFix, cleanJob, helpLesson, isJobDue, isSavedJob, JOB_LESSON, MAX_FIX, MAX_JOB, showOffer } from "./job";

const day = (d: number, h = 12) => new Date(2026, 10, d, h);
const pickedOn = (d: number, h?: number) => ({ since: +day(d, h) });

describe("when home asks about the job", () => {
  it("doesn't ask without a job", () => {
    expect(isJobDue(null, undefined, day(20))).toBe(false);
  });

  it("waits three days after they pick it, counted in calendar days", () => {
    const job = pickedOn(2, 23);
    expect(isJobDue(job, undefined, day(2, 23))).toBe(false);
    expect(isJobDue(job, undefined, day(4, 23))).toBe(false);
    expect(isJobDue(job, undefined, day(5, 0))).toBe(true);
    expect(isJobDue(job, undefined, day(28))).toBe(true);
  });

  it("waits a week after the last answer", () => {
    const job = pickedOn(1);
    expect(isJobDue(job, day(6, 22), day(6, 23))).toBe(false);
    expect(isJobDue(job, day(6, 22), day(12, 23))).toBe(false);
    expect(isJobDue(job, day(6, 22), day(13, 8))).toBe(true);
  });

  it("gives a new job its few days, even if the last answer is old", () => {
    expect(isJobDue(pickedOn(20), day(6), day(21))).toBe(false);
    expect(isJobDue(pickedOn(20), day(6), day(23))).toBe(true);
    expect(isJobDue(pickedOn(20), day(19), day(23))).toBe(false); // answered about the old one four days ago
  });
});

describe("the offer to pick a job", () => {
  it("stays away from new learners until they finish U0.1", () => {
    expect(showOffer(null, undefined)).toBe(false);
    expect(showOffer(null, "started")).toBe(false);
    expect(showOffer(null, "completed")).toBe(true);
  });

  it("greets learners who started before it existed, unless they're in the middle of U0.1", () => {
    expect(showOffer("open", undefined)).toBe(true);
    expect(showOffer("open", "started")).toBe(false);
  });

  it("never comes back once dismissed", () => {
    expect(showOffer("dismissed", undefined)).toBe(false);
    expect(showOffer("dismissed", "completed")).toBe(false);
  });
});

describe("what gets saved", () => {
  it("tidies a job to one line and refuses empty, long and non-text ones", () => {
    expect(cleanJob("  My team's\n weekly   update ")).toBe("My team's weekly update");
    expect(cleanJob("a".repeat(MAX_JOB))).toHaveLength(MAX_JOB);
    for (const bad of ["", "  \n", "a".repeat(MAX_JOB + 1), null, 7, { text: "x" }]) expect(cleanJob(bad)).toBeNull();
  });

  it("keeps a note's line breaks, and refuses empty and long ones", () => {
    expect(cleanFix(" Two dates.\nOne name. ")).toBe("Two dates.\nOne name.");
    for (const bad of [" ", "a".repeat(MAX_FIX + 1), undefined]) expect(cleanFix(bad)).toBeNull();
  });

  it("only reads back a job it could have saved", () => {
    expect(isSavedJob({ text: "Plan my week", since: 1 })).toBe(true);
    for (const bad of [undefined, null, "Plan my week", { text: "", since: 1 }, { text: "x" }]) expect(isSavedJob(bad)).toBe(false);
  });
});

it("suggests the lesson on requests first, then the one on a folder", () => {
  const [requests, folder] = ["u1-agent-craft/02-goal-a-way-to-check-it", "u2-your-work-with-agents/07-your-agent-setup"];
  expect(helpLesson(() => false)).toBe(requests);
  expect(helpLesson((k) => k === requests)).toBe(folder);
  expect(helpLesson(() => true)).toBe(folder);
  for (const k of [requests, folder]) expect(existsSync(`content/modules/${k}.mdx`), k).toBe(true);
  const [module, slug] = JOB_LESSON.split("/");
  expect(readFileSync(`content/modules/${module}/module.yaml`, "utf8")).toContain(`slug: ${slug}`);
});

it("the migration marks only learners who had already started", async () => {
  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as { entries: { tag: string }[] };
  const offerAfter = async (started: boolean) => {
    const db = createClient({ url: ":memory:" });
    for (const { tag } of journal.entries.slice(0, 6)) {
      if (tag.startsWith("0005") && started) await db.execute("INSERT INTO lesson_progress (lesson_key, status, started_at) VALUES ('u1-agent-craft/05-off-the-rails', 'started', 1)");
      for (const s of readFileSync(`drizzle/${tag}.sql`, "utf8").split("--> statement-breakpoint")) await db.execute(s);
    }
    const { rows } = await db.execute("SELECT value FROM settings WHERE key = 'job-offer'");
    db.close();
    return rows.map((r) => JSON.parse(String(r.value)));
  };
  expect(await offerAfter(true)).toEqual(["open"]);
  expect(await offerAfter(false)).toEqual([]);
});
