"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { CircleCheck, CircleX, Eye, RotateCcw } from "lucide-react";
import { recordAttempt } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { ConfidencePicker, confidenceLabel, type Confidence } from "./confidence";
import { useSavedAnswer } from "./saved-answers";
import "./blocks.css";

type Props = {
  id: string;
  question: string;
  options: string[];
  /** Index of the correct option. Omit for an ungraded prediction. */
  answer?: number;
  /** Why the right answer is right. */
  explain?: string;
  /** Per-option feedback, e.g. why a tempting wrong answer is wrong. */
  why?: Record<number, string>;
  objective?: string;
  predict?: boolean;
};

const LETTERS = "ABCDEFGH";

/**
 * Check card (DESIGN §5.6): a fieldset with [A]–[D] option keys, a confidence segment, and
 * feedback as icon plus word plus explanation. Graded checks ask for confidence; predictions don't.
 * A revisited lesson shows the latest saved answer; "Try again" records a new attempt.
 */
export function Check({ id, question, options, answer, explain, why, objective, predict }: Props) {
  const saved = useSavedAnswer(id);
  const savedPick = typeof saved?.answer === "number" && saved.answer < options.length ? saved.answer : null;
  const [picked, setPicked] = useState<number | null>(savedPick);
  const [confidence, setConfidence] = useState<Confidence | null>(savedPick !== null ? (saved?.confidence ?? null) : null);
  const [submitted, setSubmitted] = useState(savedPick !== null);
  const [restored, setRestored] = useState(savedPick !== null);
  const [, startTransition] = useTransition();
  const name = useId();
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const firstOptionRef = useRef<HTMLInputElement>(null);
  // Focus moves only in response to the learner, never on first load of a restored answer.
  const focusTarget = useRef<"feedback" | "options" | null>(null);
  const graded = answer !== undefined && !predict;
  const correct = graded ? picked === answer : null;
  const ready = picked !== null && (!graded || confidence !== null);

  useEffect(() => {
    if (focusTarget.current === "feedback" && submitted) feedbackRef.current?.focus();
    if (focusTarget.current === "options" && !submitted) firstOptionRef.current?.focus();
    focusTarget.current = null;
  }, [submitted]);

  function submit() {
    if (!ready) return;
    focusTarget.current = "feedback";
    setSubmitted(true);
    setRestored(false);
    startTransition(() =>
      recordAttempt({
        itemId: id,
        objectiveId: objective,
        source: predict ? "predict" : "check",
        correct,
        confidence: confidence ?? undefined,
        answer: picked,
      }),
    );
  }

  function retry() {
    focusTarget.current = "options";
    setPicked(null);
    setConfidence(null);
    setSubmitted(false);
    setRestored(false);
  }

  return (
    <fieldset className="not-prose ck">
      <legend>
        <span aria-hidden className="ck-h">
          {predict ? "Predict" : "Check"}
          {objective && <span className="w">Obj · {objective}</span>}
        </span>
        <span className="ck-q">{question}</span>
      </legend>

      <div className="ck-opts">
        {options.map((opt, i) => {
          const isAnswer = submitted && graded && i === answer;
          const isWrongPick = submitted && graded && i === picked && i !== answer;
          const isPrediction = submitted && !graded && i === picked;
          const state = isAnswer ? "is-right" : isWrongPick ? "is-wrong" : submitted && !isPrediction ? "is-dim" : "";
          return (
            <label key={i} className={`ck-op ${state}`}>
              <input
                ref={i === 0 ? firstOptionRef : undefined}
                type="radio"
                name={name}
                className="sr-only"
                checked={picked === i}
                disabled={submitted}
                onChange={() => setPicked(i)}
              />
              <span aria-hidden className="ck-key">
                {LETTERS[i]}
              </span>
              <span>
                {opt}
                {isAnswer && (
                  <span className="ck-tag text-teal">
                    <CircleCheck aria-hidden /> {i === picked ? "Your answer · Best answer" : "Best answer"}
                  </span>
                )}
                {(isWrongPick || isPrediction) && (
                  <span className={`ck-tag ${isWrongPick ? "text-red" : "text-cyan"}`}>
                    {isWrongPick && <CircleX aria-hidden />}
                    {predict ? "Your prediction" : "Your answer"}
                  </span>
                )}
                {submitted && why?.[i] && <span className="ck-why">{why[i]}</span>}
              </span>
            </label>
          );
        })}
      </div>

      {!submitted ? (
        <div className="ck-row">
          {graded ? <ConfidencePicker name={`${name}-confidence`} value={confidence} onChange={setConfidence} /> : <span />}
          <Button onClick={submit} disabled={!ready}>
            {predict ? "Lock in prediction" : "Check answer"}
          </Button>
        </div>
      ) : (
        <div className={`ck-fb ${graded ? (correct ? "ok" : "no") : "pred"}`}>
          {restored && (
            <p className="saved">
              Saved answer{graded && confidenceLabel(confidence) ? ` · ${confidenceLabel(confidence)}` : ""}
            </p>
          )}
          <h4 ref={feedbackRef} tabIndex={-1}>
            {graded ? (
              correct ? (
                <>
                  <CircleCheck aria-hidden /> Correct.
                </>
              ) : (
                <>
                  <CircleX aria-hidden /> Not quite.
                </>
              )
            ) : (
              <>
                <Eye aria-hidden /> Here&apos;s what usually happens
              </>
            )}
          </h4>
          {explain && <p>{explain}</p>}
          {graded && (
            <Button variant="ghost" size="sm" className="mt-4" onClick={retry}>
              <RotateCcw aria-hidden /> Try again
            </Button>
          )}
        </div>
      )}
    </fieldset>
  );
}
