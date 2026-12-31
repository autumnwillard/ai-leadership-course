"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CircleAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./write-then-compare.css";

type Props = {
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
 * review card: nothing is graded or saved. The learner can also see the answer without writing.
 */
export function WriteThenCompare({ prompt, checklist, rows = 5, children }: Props) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState<"compared" | "skipped" | null>(null);
  const [empty, setEmpty] = useState(false);
  const [ticked, setTicked] = useState<number[]>([]);
  const id = useId();
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLHeadingElement>(null);
  // Focus moves only in response to the learner, never on first load.
  const focusTarget = useRef<"answer" | "box" | null>(null);

  useEffect(() => {
    if (focusTarget.current === "answer") answerRef.current?.focus();
    if (focusTarget.current === "box") boxRef.current?.focus();
    focusTarget.current = null;
  }, [shown]);

  function compare() {
    if (!text.trim()) {
      setEmpty(true);
      boxRef.current?.focus();
      return;
    }
    show("compared");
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
    <section aria-labelledby={`${id}-prompt`} className="wtc">
      <div className="not-prose">
        <p aria-hidden className="wtc-h">
          Write, then compare
        </p>
        <p id={`${id}-prompt`} className="wtc-q">
          {prompt}
        </p>
        <label htmlFor={`${id}-box`} className="wtc-l">
          Your answer <span>(not saved)</span>
        </label>
        <textarea
          ref={boxRef}
          id={`${id}-box`}
          rows={rows}
          value={text}
          aria-describedby={`${id}-prompt`}
          onChange={(e) => {
            setText(e.target.value);
            setEmpty(false);
          }}
        />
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
