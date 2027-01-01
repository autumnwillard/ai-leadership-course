"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck } from "lucide-react";
import { removeJob, saveJob } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { cleanJob, MAX_JOB, oneLine } from "@/lib/job";

const EXAMPLES = ["My weekly status update", "Next steps from the team meeting", "Replies to customer questions", "My plan for the week"];

/** Runs one save at a time and says when it didn't work. `done` runs once it's saved. */
export function useSave() {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const run = <T,>(save: () => Promise<T>, done: (result: T) => void) => {
    if (pending) return;
    setFailed(false);
    startTransition(async () => {
      try {
        const result = await save();
        startTransition(() => done(result));
      } catch {
        setFailed(true);
      }
    });
  };
  return { pending, failed, run };
}

export const SaveFailed = ({ failed }: { failed: boolean }) => (
  <p role="alert" className="myjob-error">
    {failed && (
      <>
        <CircleAlert aria-hidden /> It wasn’t saved. Check that the course is still running, then try again.
      </>
    )}
  </p>
);

/** The text field for the job, with examples to tap. */
export function JobForm({ job, onSaved, onCancel }: { job: string | null; onSaved: (job: string) => void; onCancel?: () => void }) {
  const id = useId();
  const [text, setText] = useState(job ?? "");
  const [problem, setProblem] = useState<"empty" | "long" | null>(null);
  const [filled, setFilled] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const { pending, failed, run } = useSave();

  function save() {
    const clean = cleanJob(text);
    if (!clean) {
      setProblem(text.trim() ? "long" : "empty");
      box.current?.focus();
      return;
    }
    run(() => saveJob(clean), () => onSaved(clean));
  }

  return (
    <form
      className="myjob-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !onCancel) return;
        e.preventDefault(); // Esc is also Back (crumbs.tsx)
        onCancel();
      }}
    >
      <label htmlFor={`${id}-box`} className="myjob-label">
        One job you do every week
      </label>
      <input
        ref={box}
        id={`${id}-box`}
        type="text"
        autoComplete="off"
        value={text}
        aria-describedby={`${id}-hint ${id}-problem`}
        aria-invalid={problem ? true : undefined}
        onChange={(e) => {
          setText(e.target.value);
          setProblem(null);
          setFilled(false);
        }}
      />
      <p id={`${id}-problem`} role="alert" className="myjob-error">
        {problem && (
          <>
            <CircleAlert aria-hidden />{" "}
            {problem === "empty"
              ? "Type a job first, or choose one of the examples."
              : `That’s ${oneLine(text).length} characters. Shorten it to ${MAX_JOB} or fewer.`}
          </>
        )}
      </p>
      <p id={`${id}-hint`} className="myjob-note">
        A few words are enough. Or start from an example:
      </p>
      <div role="group" aria-label="Examples" className="myjob-examples">
        {EXAMPLES.map((e) => (
          <button
            key={e}
            type="button"
            className="chip"
            onClick={() => {
              setText(e);
              setProblem(null);
              setFilled(true);
            }}
          >
            {e}
          </button>
        ))}
      </div>
      <p role="status" className="myjob-note myjob-filled">
        {filled && "It’s in the box. Change it if you like, then save it."}
      </p>
      <SaveFailed failed={failed} />
      <div className="myjob-acts">
        <Button type="submit" size="sm" variant="secondary" aria-disabled={pending}>
          Save my job
        </Button>
        {onCancel && (
          <Button size="sm" variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

/**
 * The saved job, or the form to pick one. `inCard` (the lessons' "Your job" card) keeps it to the job
 * and a link to Settings, where it's changed.
 */
export function JobPicker({ job, inCard = false }: { job: string | null; inCard?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [removed, setRemoved] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // Focus moves only in response to the learner, to what replaced the button they used.
  const focusTarget = useRef<string | null>(null);
  const [saves, setSaves] = useState(0);
  const { pending, failed, run } = useSave();

  useEffect(() => {
    const target = focusTarget.current && root.current?.querySelector<HTMLElement>(focusTarget.current);
    if (!target) return;
    target.focus();
    focusTarget.current = null;
  }, [job, editing, saves]);

  const close = (focus: string) => {
    focusTarget.current = focus;
    setEditing(false);
  };

  return (
    <div ref={root} className="myjob-body">
      {job && !editing ? (
        <>
          <p className="myjob-job" tabIndex={-1}>
            <span className="sr-only">Your job: </span>
            {job}
          </p>
          {inCard ? (
            <p className="myjob-note">
              <Link href="/settings#weekly-job">Change your job</Link>
            </p>
          ) : (
            <>
              <p className="myjob-note myjob-saved">
                <CircleCheck aria-hidden />
                <span>
                  <b>Saved.</b> Later lessons come back to this job, and the home page asks once a week how it’s going.
                </span>
              </p>
              <SaveFailed failed={failed} />
              <div className="myjob-acts">
                <Button
                  size="sm"
                  variant="ghost"
                  data-change
                  onClick={() => {
                    focusTarget.current = "input";
                    setEditing(true);
                  }}
                >
                  Change<span className="sr-only"> your job</span>
                </Button>
                <Button
                  size="sm"
                  variant="quiet"
                  aria-disabled={pending}
                  onClick={() => {
                    focusTarget.current = "input";
                    run(removeJob, () => setRemoved(true));
                  }}
                >
                  Remove<span className="sr-only"> your job</span>
                </Button>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <p role="status" className="myjob-note">
            {removed && !job && "Removed. You can pick another one whenever you like."}
          </p>
          {inCard && <p className="myjob-note">You haven’t picked one yet. Choose something you do every week, and you can do this lesson’s part with it.</p>}
          <JobForm
            key={job}
            job={job}
            onSaved={() => {
              setRemoved(false);
              setSaves((n) => n + 1);
              close(".myjob-job");
            }}
            onCancel={job ? () => close("[data-change]") : undefined}
          />
        </>
      )}
    </div>
  );
}
