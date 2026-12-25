"use client";

import { useId, type ReactNode } from "react";
import "@/components/lesson/blocks.css";
import "./toys.css";

/** The shared frame for things you play with in a lesson: a title, a challenge, the toy, a small print line. */
export function Toy({ title, goal, note, children }: { title: string; goal: ReactNode; note?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="not-prose toy hud-ticks">
      <h3 id={id} className="toy-h">
        {title}
      </h3>
      <p className="toy-goal">{goal}</p>
      {children}
      {note && <p className="toy-note">{note}</p>}
    </section>
  );
}

/** A labelled segmented radio group. */
export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: ReactNode;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-labelledby={id} className="toy-seg">
      <span id={id} className="toy-seg-l">
        {label}
      </span>
      <div className="seg">
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={id} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
