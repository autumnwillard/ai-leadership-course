import { Suspense, type ReactNode } from "react";
import { getJob } from "@/lib/progress";
import { JobPicker } from "./job-picker";
import "./weekly-job.css";

/** The weekly job the learner carries through the course: pick it, change it or remove it (U0.1 and Settings). */
export const WeeklyJob = () => (
  <div className="myjob not-prose">
    <Suspense fallback={<div aria-hidden className="myjob-wait" />}>
      <SavedJob />
    </Suspense>
  </div>
);

/** Something to do with their weekly job in this lesson. Without a job, the card offers to pick one first. */
export const YourJob = ({ children }: { children: ReactNode }) => (
  <section className="myjob-card" aria-label="Your job">
    <div className="myjob not-prose">
      <h3 className="hud-title">Your job</h3>
      <Suspense fallback={<div aria-hidden className="myjob-wait-line" />}>
        <SavedJob inCard />
      </Suspense>
    </div>
    <div className="myjob-do">{children}</div>
  </section>
);

const SavedJob = async ({ inCard }: { inCard?: boolean }) => <JobPicker job={(await getJob())?.text ?? null} inCard={inCard} />;
