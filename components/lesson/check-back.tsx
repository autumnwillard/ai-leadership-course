"use client";

import { useState, useTransition } from "react";
import { CircleCheck } from "lucide-react";
import { saveLabReflection } from "@/app/actions";
import { Button } from "@/components/ui/button";

const OUTCOMES = [
  { value: "worked", label: "It worked" },
  { value: "partly", label: "Partly" },
  { value: "failed", label: "It went sideways" },
] as const;

type Outcome = (typeof OUTCOMES)[number]["value"];

/** The lab's "Check back" section: outcome + short reflections, saved to progress. */
export function CheckBack({ labId, questions }: { labId: string; questions: string[] }) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    if (!outcome) return;
    startTransition(async () => {
      await saveLabReflection({ labId, outcome, answers });
      setSavedAt(new Date());
    });
  }

  return (
    <section aria-labelledby={`checkback-${labId}`} className="border-t border-line pt-5">
      <h4 id={`checkback-${labId}`} className="lab-sec-h mb-3">
        <span aria-hidden>▸</span>
        <span>Check back</span>
      </h4>

      {savedAt ? (
        <p role="status" className="flex items-center gap-2 font-semibold text-teal">
          <CircleCheck aria-hidden className="size-5" />
          Saved · {savedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
        </p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <fieldset>
            <legend className="mb-2 text-ui font-semibold text-fg">How did it go?</legend>
            <div className="seg seg-lab">
              {OUTCOMES.map((o) => (
                <label key={o.value}>
                  <input
                    type="radio"
                    name={`outcome-${labId}`}
                    value={o.value}
                    checked={outcome === o.value}
                    onChange={() => setOutcome(o.value)}
                  />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {questions.map((q, i) => (
            <label key={q} className="block">
              <span className="mb-1 block text-ui font-semibold text-fg">{q}</span>
              <textarea
                rows={2}
                value={answers[`q${i}`] ?? ""}
                onChange={(e) => setAnswers((a) => ({ ...a, [`q${i}`]: e.target.value }))}
                className="lab-field"
              />
            </label>
          ))}
          <Button type="submit" variant="lab" disabled={!outcome || pending}>
            {pending ? "Saving…" : "Save reflection"}
          </Button>
        </form>
      )}
    </section>
  );
}
