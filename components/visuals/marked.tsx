"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloFigure } from "./holo";
import { HoloIcon } from "./icons";
import type { Marked } from "./marked-model";
import "./marked.css";

/** A document the reader marks up: open a line to see what the evidence says about it, or show every note at once. */
export function MarkedPage({ title, heading, lines, done, caption }: Marked) {
  const id = useId();
  const [open, setOpen] = useState<number[]>([]);
  /** Lines opened at least once. They keep their mark when the note is closed. */
  const [seen, setSeen] = useState<number[]>([]);
  const all = lines.map((_, i) => i);
  const problems = all.filter((i) => !lines[i].ok);
  const found = problems.filter((i) => seen.includes(i)).length;
  const finished = seen.length === lines.length;

  function flip(i: number) {
    setOpen(open.includes(i) ? open.filter((x) => x !== i) : [...open, i]);
    if (!seen.includes(i)) setSeen([...seen, i]);
  }
  function showAll(show: boolean) {
    setOpen(show ? all : []);
    setSeen(show ? all : []);
  }

  return (
    <HoloFigure title={title} caption={caption}>
      <div className="marked-page">
        <p className="marked-h">{heading}</p>
        <ul>
          {lines.map((l, i) => {
            const isOpen = open.includes(i);
            return (
              <li key={l.text} data-tone={seen.includes(i) ? (l.ok ? "teal" : "amber") : undefined} data-seen={seen.includes(i) ? "" : undefined}>
                {l.part && <p className="marked-part">{l.part}</p>}
                <button type="button" aria-expanded={isOpen} aria-controls={`${id}-${i}`} onClick={() => flip(i)}>
                  <span className="marked-pin" aria-hidden="true">{seen.includes(i) && <HoloIcon name={l.ok ? "check" : "warning"} />}</span>
                  <span className="marked-text">{l.text}</span>
                </button>
                <p id={`${id}-${i}`} hidden={!isOpen} className="marked-note">
                  <b>{l.ok ? "This is fine." : "Problem."}</b> {l.note}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="marked-foot">
        <p role="status">
          <b>{found} of {problems.length} problems marked.</b> {found === problems.length && done}
        </p>
        <Button variant="secondary" size="sm" onClick={() => showAll(!finished)}>
          {finished ? "Clear the page" : "Show every note"}
        </Button>
      </div>
    </HoloFigure>
  );
}
