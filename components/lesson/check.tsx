"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { CircleCheck, CircleX, RotateCcw } from "lucide-react";
import { recordAttempt } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { ConfidencePicker, confidenceLabel, type Confidence } from "./confidence";
import { useSavedAnswer } from "./saved-answers";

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
 * Check card (DESIGN §5.5). Graded checks ask for confidence; predictions don't.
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
    <fieldset className="not-prose chamfer my-8 p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-4">
        <span className="text-hud text-fg-secondary">{predict ? "Predict" : "Check"}</span>
        {objective && <span className="text-hud text-fg-muted">Obj · {objective}</span>}
      </div>
      <legend className="sr-only">{question}</legend>
      <p aria-hidden className="mb-4 text-prose font-semibold leading-snug">
        {question}
      </p>

      <div className="space-y-2">
        {options.map((opt, i) => {
          const isAnswer = submitted && graded && i === answer;
          const isWrongPick = submitted && graded && i === picked && i !== answer;
          const isPrediction = submitted && !graded && i === picked;
          const state = isAnswer
            ? "border-2 border-success bg-success-soft"
            : isWrongPick
              ? "border-2 border-danger bg-danger-soft"
              : picked === i
                ? "border-2 border-signal bg-signal-soft"
                : `border border-input bg-surface-2 ${submitted ? "text-fg-secondary" : "hover:border-fg-muted hover:bg-surface-3"}`;
          return (
            <label
              key={i}
              className={`flex min-h-12 items-start gap-3 rounded-md p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${state} ${submitted ? "" : "cursor-pointer"}`}
            >
              <input
                ref={i === 0 ? firstOptionRef : undefined}
                type="radio"
                name={name}
                className="sr-only"
                checked={picked === i}
                disabled={submitted}
                onChange={() => setPicked(i)}
              />
              <span aria-hidden className="font-mono text-fg-secondary">
                [{LETTERS[i]}]
              </span>
              <span className="flex-1">
                {opt}
                {isAnswer && (
                  <span className="ml-2 inline-flex items-center gap-1 font-semibold text-success">
                    <CircleCheck aria-hidden className="size-4" /> {i === picked ? "Your answer · Best answer" : "Best answer"}
                  </span>
                )}
                {(isWrongPick || isPrediction) && (
                  <span
                    className={`ml-2 inline-flex items-center gap-1 font-semibold ${isWrongPick ? "text-danger" : "text-foreground"}`}
                  >
                    {isWrongPick && <CircleX aria-hidden className="size-4" />}
                    {predict ? "Your prediction" : "Your answer"}
                  </span>
                )}
                {submitted && why?.[i] && <span className="mt-1 block text-ui text-fg-secondary">{why[i]}</span>}
              </span>
            </label>
          );
        })}
      </div>

      {!submitted ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          {graded ? <ConfidencePicker name={`${name}-confidence`} value={confidence} onChange={setConfidence} /> : <span />}
          <Button onClick={submit} disabled={!ready}>
            {predict ? "Lock in prediction" : "Check answer"}
          </Button>
        </div>
      ) : (
        <div
          className={`mt-5 border-l-[3px] pl-4 ${graded ? (correct ? "border-success" : "border-danger") : "border-signal"}`}
        >
          {restored && (
            <p className="mb-1 text-hud text-fg-secondary">
              Saved answer{graded && confidenceLabel(confidence) ? ` · ${confidenceLabel(confidence)}` : ""}
            </p>
          )}
          <h4 ref={feedbackRef} tabIndex={-1} className="flex items-center gap-2 outline-none">
            {graded ? (
              correct ? (
                <>
                  <CircleCheck aria-hidden className="size-5 text-success" /> Correct.
                </>
              ) : (
                <>
                  <CircleX aria-hidden className="size-5 text-danger" /> Not quite.
                </>
              )
            ) : (
              "Here's what usually happens"
            )}
          </h4>
          {explain && <p className="mt-1 text-prose leading-relaxed">{explain}</p>}
          {graded && (
            <Button variant="secondary" size="sm" className="mt-4" onClick={retry}>
              <RotateCcw aria-hidden className="size-4" /> Try again
            </Button>
          )}
        </div>
      )}
    </fieldset>
  );
}
