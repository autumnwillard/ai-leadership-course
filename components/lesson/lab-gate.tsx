"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/**
 * Around every lab that has no chat version. With "I can't run a terminal" on, a one-line note takes its place, with a
 * button that shows the lab anyway. CSS decides which one is visible (blocks.css), so the page is
 * right before it hydrates.
 */
export function LabGate({ minutes, children }: { minutes: number; children: ReactNode }) {
  const [shown, setShown] = useState(false);
  const id = useId();
  return (
    <div className="lab-gate not-prose" data-shown={shown || undefined}>
      <p className="lab-note nolabs-only">
        <span>There&apos;s a {minutes}-minute lab here. {shown ? "You can hide it again." : "It needs an agent on your computer, so it's hidden. You can go on without it."}</span>{" "}
        <Button variant="secondary" size="sm" aria-expanded={shown} aria-controls={id} onClick={() => setShown(!shown)}>
          {shown ? "Hide the lab" : "Show the lab"}
        </Button>
      </p>
      <div id={id} className="lab-gated">
        {children}
      </div>
    </div>
  );
}
