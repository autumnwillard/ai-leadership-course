"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { recordAttempt } from "@/app/actions";
import { Button } from "@/components/ui/button";

type Confidence = "guess" | "unsure" | "sure";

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
const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: "guess", label: "Guess" },
  { value: "unsure", label: "Unsure" },
  { value: "sure", label: "Sure" },
];

/** Check card (DESIGN §5.5). Graded checks ask for confidence; predictions don't. */
export function Check({ id, question, options, answer, explain, why, objective, predict }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [, startTransition] = useTransition();
  const name = useId();
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const graded = answer !== undefined && !predict;
  const correct = graded ? picked === answer : null;
  const ready = picked !== null && (!graded || confidence !== null);

  useEffect(() => {
    if (submitted) feedbackRef.current?.focus();
  }, [submitted]);

  function submit() {
    if (!ready) return;
    setSubmitted(true);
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
                    <CircleCheck aria-hidden className="size-4" /> Best answer
                  </span>
                )}
                {isWrongPick && (
                  <span className="ml-2 inline-flex items-center gap-1 font-semibold text-danger">
                    <CircleX aria-hidden className="size-4" /> Your answer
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
          {graded ? (
            <div role="radiogroup" aria-label="How confident are you?" className="flex items-center gap-2">
              <span className="text-hud text-fg-secondary">Confidence</span>
              {CONFIDENCE.map((c) => (
                <label
                  key={c.value}
                  className={`flex min-h-8 cursor-pointer items-center rounded-md border px-3 text-ui has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${
                    confidence === c.value ? "border-signal bg-signal-soft font-semibold" : "border-input bg-surface-2"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${name}-confidence`}
                    className="sr-only"
                    checked={confidence === c.value}
                    onChange={() => setConfidence(c.value)}
                  />
                  {c.label}
                </label>
              ))}
            </div>
          ) : (
            <span />
          )}
          <Button onClick={submit} disabled={!ready}>
            {predict ? "Lock in prediction" : "Check answer"}
          </Button>
        </div>
      ) : (
        <div
          className={`mt-5 border-l-[3px] pl-4 ${graded ? (correct ? "border-success" : "border-danger") : "border-signal"}`}
        >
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
        </div>
      )}
    </fieldset>
  );
}
