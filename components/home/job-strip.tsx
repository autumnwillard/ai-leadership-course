"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { answerJob, dismissJobOffer, saveJobFix } from "@/app/actions";
import { JobForm, SaveFailed, useSave } from "@/components/course/job-picker";
import { Button } from "@/components/ui/button";
import type { HomeModel } from "@/lib/home";
import { cleanFix, MAX_FIX } from "@/lib/job";
import "@/components/course/weekly-job.css";

/** What the learner just did here. It stays for the rest of the visit, so focus and the reply do too. */
type Said =
  | { kind: "picking" }
  | { kind: "picked"; job: string }
  | { kind: "dismissed" }
  | { kind: "yes" | "no" | "noted"; id: number };

/**
 * Home's line about the weekly job: the question, once a week (`isJobDue` in lib/job.ts), or the
 * offer to pick a job. Nothing at all the rest of the time.
 */
export function JobStrip({ text, due, offer, lastId, help }: HomeModel["job"]) {
  const [said, setSaid] = useState<Said | null>(null);
  const root = useRef<HTMLElement>(null);
  // Focus moves only in response to the learner, to what replaced the button they used.
  const focusTarget = useRef<string | null>(null);
  const { pending, failed, run } = useSave();

  useEffect(() => {
    if (focusTarget.current) root.current?.querySelector<HTMLElement>(focusTarget.current)?.focus();
    focusTarget.current = null;
  }, [said]);

  const say = (next: Said | null, focus = ".myjob-said") => {
    focusTarget.current = focus;
    setSaid(next);
  };

  // The page can stay open until the question is due again. An old reply gives way to it.
  const old = due && !!said && ("id" in said ? said.id === lastId : said.kind === "picked" && said.job === text);
  const now = old ? null : said;
  const answer = (used: boolean) => run(() => answerJob(used), ({ id }) => say({ kind: used ? "yes" : "no", id }));
  const pick = () => say({ kind: "picking" }, "input");

  let content: ReactNode = null;
  if (now?.kind === "picking")
    content = <JobForm job={text} onSaved={(job) => say({ kind: "picked", job })} onCancel={() => say(null, "[data-pick]")} />;
  else if (now?.kind === "picked")
    content = (
      <p className="myjob-said" tabIndex={-1}>
        Saved: <b>{now.job}</b>. Try AI on it when it next comes up. In a few days, this page will ask how it went.
      </p>
    );
  else if (now?.kind === "dismissed")
    content = (
      <p className="myjob-said" tabIndex={-1}>
        OK. If you change your mind, you can pick one in <Link href="/settings#weekly-job">Settings</Link>.
      </p>
    );
  else if (now?.kind === "no")
    content = (
      <p className="myjob-said" tabIndex={-1}>
        That’s fine, not every week has room for it. If it felt like more work than doing the job yourself, <Link href={help.href}>{help.title}</Link>{" "}
        can make it quicker next time.
      </p>
    );
  else if (now?.kind === "yes")
    content = (
      <>
        <p className="myjob-said" tabIndex={-1}>
          Good. Today counts toward your weekly rhythm.
        </p>
        <FixForm id={now.id} onSaved={() => say({ kind: "noted", id: now.id })} />
      </>
    );
  else if (now?.kind === "noted")
    content = (
      <p className="myjob-said" tabIndex={-1}>
        Saved in <Link href="/answers">Your answers</Link>. If you fix the same thing again next time, add it to your request.
      </p>
    );
  else if (due && text)
    content = (
      <>
        <div className="myjob-ask">
          <p className="myjob-q">Did you use AI for “{text}” this week?</p>
          <div className="myjob-acts">
            <Button size="sm" variant="secondary" aria-disabled={pending} onClick={() => answer(true)}>
              Yes
            </Button>
            <Button size="sm" variant="ghost" aria-disabled={pending} onClick={() => answer(false)}>
              Not this week
            </Button>
            <Button size="sm" variant="quiet" data-pick onClick={pick}>
              Change job
            </Button>
          </div>
        </div>
        <SaveFailed failed={failed} />
      </>
    );
  else if (offer)
    content = (
      <>
        <div className="myjob-ask">
          <p className="myjob-note">Pick one job you do every week, and the lessons will help you do it with AI.</p>
          <div className="myjob-acts">
            <Button size="sm" variant="ghost" data-pick onClick={pick}>
              Pick a job
            </Button>
            <Button size="sm" variant="quiet" aria-disabled={pending} onClick={() => run(dismissJobOffer, () => say({ kind: "dismissed" }))}>
              No thanks
            </Button>
          </div>
        </div>
        <SaveFailed failed={failed} />
      </>
    );

  if (!content) return null;
  return (
    <section ref={root} aria-label="Your weekly job" className="myjob myjob-home">
      {content}
    </section>
  );
}

/** "What did you have to fix?", after a yes. Optional: leaving it empty and walking away is fine. */
function FixForm({ id, onSaved }: { id: number; onSaved: () => void }) {
  const uid = useId();
  const [text, setText] = useState("");
  const [empty, setEmpty] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const { pending, failed, run } = useSave();
  const length = text.trim().length;
  const over = length > MAX_FIX;

  return (
    <form
      className="myjob-form"
      onSubmit={(e) => {
        e.preventDefault();
        const fixed = cleanFix(text);
        if (fixed) return run(() => saveJobFix({ id, fixed }), onSaved);
        setEmpty(!length);
        box.current?.focus();
      }}
    >
      <label htmlFor={`${uid}-box`} className="myjob-label">
        What did you have to fix?
      </label>
      <textarea
        ref={box}
        id={`${uid}-box`}
        rows={2}
        value={text}
        aria-describedby={`${uid}-hint ${uid}-problem`}
        aria-invalid={over || undefined}
        onChange={(e) => {
          setText(e.target.value);
          setEmpty(false);
        }}
      />
      <p id={`${uid}-hint`} className="myjob-note">
        You can skip this. A few words are enough, like “two dates were wrong”.
      </p>
      <p id={`${uid}-problem`} role="alert" className="myjob-error">
        {(over || empty) && (
          <>
            <CircleAlert aria-hidden /> {over ? `Shorten it to ${MAX_FIX} characters or fewer.` : "Write something first, or leave it and carry on."}
          </>
        )}
      </p>
      <SaveFailed failed={failed} />
      <div className="myjob-acts">
        <Button type="submit" size="sm" variant="secondary" aria-disabled={pending}>
          Save note
        </Button>
      </div>
    </form>
  );
}
