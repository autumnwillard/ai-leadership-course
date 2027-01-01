"use client";

import { useId, useOptimistic, useState, useTransition } from "react";
import { saveTrack } from "@/app/actions";
import type { TrackChoice } from "@/lib/path";
import "@/components/lesson/blocks.css";
import "./track-picker.css";

const CHOICES: { value: TrackChoice; label: string; chosen: string }[] = [
  {
    value: "engineering",
    label: "Engineering",
    chosen: "The Engineering track is on your core path, and the Product track is optional.",
  },
  {
    value: "product",
    label: "Product",
    chosen: "The Product track is on your core path, and the Engineering track is optional.",
  },
  { value: "both", label: "Both", chosen: "Both tracks are on your core path." },
];

/**
 * "Which is closer to your work?": puts a role track on the core path (lib/path.ts). Saved as soon as
 * it's picked. `untilChosen` (home) shows it only to someone who hasn't chosen, and keeps it there
 * for the rest of the visit, so focus and the confirmation stay put.
 */
export function TrackPicker({
  track,
  untilChosen = false,
  inSettings = false,
}: {
  track: TrackChoice | null;
  untilChosen?: boolean;
  inSettings?: boolean;
}) {
  const name = useId();
  const [asked] = useState(!untilChosen || track === null);
  const [value, setValue] = useOptimistic(track);
  const [, startTransition] = useTransition();
  if (!asked) return null;

  const pick = (next: TrackChoice) =>
    startTransition(async () => {
      setValue(next);
      await saveTrack(next);
    });

  return (
    <div id={untilChosen ? "track" : undefined} tabIndex={untilChosen ? -1 : undefined} className="track-pick not-prose">
      <div role="radiogroup" aria-labelledby={`${name}-q`} aria-describedby={`${name}-s`} className="track-ask">
        <span id={`${name}-q`} className="track-q">
          Which is closer to your work?
        </span>
        <div className="seg">
          {CHOICES.map((c) => (
            <label key={c.value}>
              <input type="radio" name={name} checked={value === c.value} onChange={() => pick(c.value)} />
              <span>{c.label}</span>
            </label>
          ))}
        </div>
      </div>
      <p id={`${name}-s`} role="status" className="track-s">
        {CHOICES.find((c) => c.value === value)?.chosen ??
          "That track joins your core path, and the other one stays open as optional lessons."}
        {!inSettings && " You can change this later in Settings."}
      </p>
    </div>
  );
}
