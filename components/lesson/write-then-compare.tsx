"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CircleAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_ANSWER } from "@/lib/written";
import { editDraft, saveDraft } from "@/lib/written-store";
import { useWrittenAnswer } from "./saved-answers";
import "./write-then-compare.css";

type Props = {
  /** Stable and unique in the course, e.g. "p1-4.write-no". The answer is saved under it. */
  id: string;
  /** What to write, and for whom. */
  prompt: string;
  /** What a good answer does, one short sentence each. The learner ticks the ones theirs does. */
  checklist: string[];
  /** Height of the text box, in lines. */
  rows?: number;
  /** The model answer, in Markdown. Hidden until the learner compares or skips. */
  children: ReactNode;
};

/**
 * Write an answer, then compare it with a model answer and tick off what yours does. Works like a
 * review card: nothing is graded, and the ticks aren't saved. What they write is, as they type
 * (lib/written-store.ts). The learner can also see the answer without writing.
 */
export function WriteThenCompare({ id, prompt, checklist, rows = 5, children }: Props) {
  const { text, state } = useWrittenAnswer(id);
  const [shown, setShown] = useState<"compared" | "skipped" | null>(null);
  const [empty, setEmpty] = useState(false);
  const [ticked, setTicked] = useState<number[]>([]);
  const uid = useId();
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLHeadingElement>(null);
  // Focus moves only in response to the learner, never on first load.
  const focusTarget = useRef<"answer" | "box" | null>(null);

  useEffect(() => {
    if (focusTarget.current === "answer") answerRef.current?.focus();
    if (focusTarget.current === "box") boxRef.current?.focus();
    focusTarget.current = null;
  }, [shown]);

  // A link straight to this exercise: the lesson streams in after the router has looked for the
  // target, so go there on arrival, unless they've already scrolled.
  const arrived = useRef(false);
  useEffect(() => {
    if (arrived.current) return;
    arrived.current = true;
    if (window.location.hash === `#${id}` && window.scrollY === 0) document.getElementById(id)?.scrollIntoView();
  }, [id]);

  // Save when they leave the page within the app, without waiting for the pause.
  useEffect(() => () => void saveDraft(id), [id]);

  function compare() {
    saveDraft(id);
    if (!text.trim()) {
      setEmpty(true);
      boxRef.current?.focus();
      return;
    }
    show("compared");
  }

  function retry() {
    boxRef.current?.focus(); // the button goes away once it's saved
    saveDraft(id);
  }

  function show(how: "compared" | "skipped") {
    focusTarget.current = "answer";
    setEmpty(false);
    setShown(how);
  }

  function hide() {
    focusTarget.current = "box";
    setTicked([]);
    setShown(null);
  }

  return (
    <section id={id} aria-labelledby={`${uid}-prompt`} className="wtc">
      <div className="not-prose">
        <p aria-hidden className="wtc-h">
          Write, then compare
        </p>
        <p id={`${uid}-prompt`} className="wtc-q">
          {prompt}
        </p>
        <label htmlFor={`${uid}-box`} className="wtc-l">
          Your answer
        </label>
        <textarea
          ref={boxRef}
          id={`${uid}-box`}
          rows={rows}
          value={text}
          aria-describedby={`${uid}-prompt ${uid}-saved`}
          onChange={(e) => {
            editDraft(id, e.target.value);
            setEmpty(false);
          }}
          onBlur={() => saveDraft(id)}
        />
        <SaveNote id={`${uid}-saved`} text={text} state={state} retry={retry} />
        <p role="status" className="wtc-empty">
          {empty && (
            <>
              <CircleAlert aria-hidden /> Write something first, or choose Show me without writing.
            </>
          )}
        </p>
        {!shown && (
          <div className="wtc-acts">
            <Button onClick={compare}>Compare</Button>
            <Button variant="ghost" onClick={() => show("skipped")}>
              Show me without writing
            </Button>
          </div>
        )}
      </div>

      {shown && (
        <div className="wtc-ans">
          <h3 ref={answerRef} tabIndex={-1} className="not-prose hud-title">
            One good answer
          </h3>
          {children}
          <div className="not-prose">
            {shown === "compared" ? (
              <>
                <fieldset>
                  <legend>Tick what your answer does</legend>
                  {checklist.map((item, i) => (
                    <label key={item}>
                      <input
                        type="checkbox"
                        checked={ticked.includes(i)}
                        onChange={(e) => setTicked((t) => (e.target.checked ? [...t, i] : t.filter((x) => x !== i)))}
                      />
                      <span>{item}</span>
                    </label>
                  ))}
                </fieldset>
                <p role="status" className="wtc-count">
                  {ticked.length} of {checklist.length} ticked.
                  {ticked.length === checklist.length
                    ? " Yours covers everything, even if the words are different."
                    : " You can still change your answer above."}
                </p>
              </>
            ) : (
              <>
                <h4>A good answer</h4>
                <ul>
                  {checklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            )}
            <Button variant="ghost" size="sm" className="mt-4" onClick={hide}>
              <RotateCcw aria-hidden /> {shown === "compared" ? "Hide it and try again" : "Hide it and write my own"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

const count = (n: number) => n.toLocaleString("en-US");

/** Says where the text is: quietly when it's saved, and as an alert when it isn't. */
function SaveNote({ id, text, state, retry }: { id: string; text: string; state: "saving" | "saved" | "failed"; retry: () => void }) {
  const over = text.length > MAX_ANSWER;
  const failed = state === "failed" && !over;
  return (
    <>
      <p id={id} className="wtc-saved">
        {!over &&
          !failed &&
          (text.trim() ? (state === "saving" ? "Saving…" : "Saved on this computer") : "What you write is saved on this computer.")}
        {!over && text.length > MAX_ANSWER * 0.9 && ` · ${count(text.length)} of ${count(MAX_ANSWER)} characters`}
      </p>
      <div role="alert" className="wtc-unsaved">
        {over && (
          <p>
            <CircleAlert aria-hidden /> This is too long to save, so your latest changes aren’t saved. Shorten it to {count(MAX_ANSWER)}{" "}
            characters or fewer.
          </p>
        )}
        {failed && (
          <p>
            <CircleAlert aria-hidden /> Not saved yet. Your text is still here, so keep this page open and check that the course is still running.
          </p>
        )}
      </div>
      {over && <p className="wtc-saved">It’s {count(text.length)} characters now.</p>}
      {failed && (
        <Button variant="ghost" size="sm" className="mt-2" onClick={retry}>
          Try saving again
        </Button>
      )}
    </>
  );
}
