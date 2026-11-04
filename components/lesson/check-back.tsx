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
    <section aria-labelledby={`checkback-${labId}`} className="border-t border-border pt-5">
      <h4 id={`checkback-${labId}`} className="mb-3 flex items-center gap-2">
        <span aria-hidden className="font-mono text-ion">
          ▸
        </span>
        <span className="text-hud text-fg-secondary">Check back</span>
      </h4>

      {savedAt ? (
        <p role="status" className="flex items-center gap-2 font-semibold text-success">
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
            <legend className="mb-2 text-ui font-semibold">How did it go?</legend>
            <div className="flex flex-wrap gap-2">
              {OUTCOMES.map((o) => (
                <label
                  key={o.value}
                  className={`flex min-h-10 cursor-pointer items-center rounded-md border px-3 text-ui has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${
                    outcome === o.value ? "border-2 border-signal bg-signal-soft font-semibold" : "border-input bg-surface-2 hover:bg-surface-3"
                  }`}
                >
                  <input
                    type="radio"
                    name={`outcome-${labId}`}
                    value={o.value}
                    checked={outcome === o.value}
                    onChange={() => setOutcome(o.value)}
                    className="sr-only"
                  />
                  {o.label}
                </label>
              ))}
            </div>
          </fieldset>
          {questions.map((q, i) => (
            <label key={q} className="block">
              <span className="mb-1 block text-ui font-semibold">{q}</span>
              <textarea
                rows={2}
                value={answers[`q${i}`] ?? ""}
                onChange={(e) => setAnswers((a) => ({ ...a, [`q${i}`]: e.target.value }))}
                className="w-full rounded-md border border-input bg-background p-2.5 placeholder:text-fg-muted focus:border-signal"
              />
            </label>
          ))}
          <Button type="submit" disabled={!outcome || pending}>
            {pending ? "Saving…" : "Save reflection"}
          </Button>
        </form>
      )}
    </section>
  );
}
