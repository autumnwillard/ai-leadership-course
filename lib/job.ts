import { daysBetween } from "./path";

/**
 * The learner's weekly job: one thing they do every week, which the lessons come back to and home
 * asks about once a week. Pure, for server and client.
 */

/** The longest job and the longest "what did you have to fix?" note, in characters. */
export const MAX_JOB = 120;
export const MAX_FIX = 500;

/** `since`: when they picked it, in ms. */
export type SavedJob = { text: string; since: number };

export const isSavedJob = (v: unknown): v is SavedJob => {
  const j = v as Partial<SavedJob> | null | undefined;
  return !!j && typeof j.text === "string" && !!j.text && typeof j.since === "number";
};

/** One line, without extra spaces. */
export const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

const within = (v: unknown, max: number, tidy: (s: string) => string) => {
  const text = typeof v === "string" ? tidy(v) : "";
  return text && text.length <= max ? text : null;
};
/** The job as it's saved, or null if there's nothing in it or it's too long. */
export const cleanJob = (v: unknown) => within(v, MAX_JOB, oneLine);
/** The note as it's saved, or null if there's nothing in it or it's too long. */
export const cleanFix = (v: unknown) => within(v, MAX_FIX, (s) => s.trim());

const FIRST_ASK_DAYS = 3;
const ASK_EVERY_DAYS = 7;

/** True in the week after an answer. */
export const answeredLately = (last: Date | undefined, now: Date) => !!last && daysBetween(last, now) < ASK_EVERY_DAYS;

/**
 * Whether home asks "did you use AI for it this week?": from three days after they picked the job
 * (or changed it), then a week after each answer. Counted in calendar days, so the question is
 * there from the morning. An unanswered question just stays: nothing builds up.
 */
export function isJobDue(job: Pick<SavedJob, "since"> | null, lastAnswer: Date | undefined, now: Date): boolean {
  if (!job) return false;
  return daysBetween(new Date(job.since), now) >= FIRST_ASK_DAYS && !answeredLately(lastAnswer, now);
}

/** U0.1, where new learners pick their job. */
export const JOB_LESSON = "u0-start-here/04-do-one-of-your-own-jobs";

/**
 * Whether home offers to pick a job, to someone without one. `offer` is the `job-offer` setting:
 * "open" for learners who started before the weekly job existed (migration 0005), "dismissed" once
 * they've said no or removed their job. Everyone else picks one in U0.1, so they only see the offer
 * if they finished that lesson without picking.
 */
export function showOffer(offer: unknown, jobLesson: "started" | "completed" | undefined): boolean {
  if (offer === "dismissed") return false;
  return jobLesson === "completed" || (offer === "open" && !jobLesson);
}

/** The lessons that make using AI for a job easier, most useful first. */
const HELP = ["u1-agent-craft/02-goal-a-way-to-check-it", "u2-your-work-with-agents/07-your-agent-setup"];

/** What to suggest after "not this week": the first of them they haven't finished, or the last one again. */
export const helpLesson = (isDone: (key: string) => boolean) => HELP.find((k) => !isDone(k)) ?? HELP[HELP.length - 1];
