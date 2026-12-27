"use client";

import { useId, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./visuals.css";

/**
 * A figure the reader steps through. The art (children) stays put and lights up by stage: give an
 * element `data-on="2 3"` to light it in stages 2 and 3 (from 1, up to 8), or add `data-hide` too
 * so it's absent in the others. The text under the art says what's happening.
 */
export function HoloSteps({ title, steps, children }: { title: string; steps: { label: string; text: ReactNode }[]; children: ReactNode }) {
  const id = useId();
  const [at, setAt] = useState(0);
  const last = steps.length - 1;
  return (
    <figure className="not-prose hz hud-ticks" aria-labelledby={id}>
      <p id={id} className="hz-title">
        {title}
      </p>
      <div className="hz-stage" data-stage={at + 1}>
        {children}
      </div>
      <div className="hz-say" aria-live="polite">
        <b>
          <span className="num">
            {at + 1}/{steps.length}
          </span>{" "}
          {steps[at].label}
        </b>
        <div>{steps[at].text}</div>
      </div>
      <div className="hz-ctl">
        <Button variant="ghost" size="sm" onClick={() => setAt(at - 1)} disabled={at === 0}>
          <ArrowLeft aria-hidden className="size-4" /> Back
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setAt(at === last ? 0 : at + 1)}>
          {at === last ? (
            "Start again"
          ) : (
            <>
              Next step <ArrowRight aria-hidden className="size-4" />
            </>
          )}
        </Button>
      </div>
    </figure>
  );
}
