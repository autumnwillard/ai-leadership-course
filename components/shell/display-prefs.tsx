"use client";

import { MOTION_WHY, useHudPrefs } from "./hud-toggles";
import "@/app/settings/settings.css";

type Row = { id: string; label: string; hint: string; on: boolean; disabled?: boolean; toggle: () => void };

/**
 * /settings: Sound and Motion as labelled switches. Same state and actions as the
 * top bar's toggles (useHudPrefs), so flipping either updates both.
 */
export function DisplayPrefs() {
  const p = useHudPrefs();
  const sysOff = p.motion === "system-off";
  const rows: Row[] = [
    { id: "sound", label: "Sound", hint: "Short interface ticks and tones. Off by default.", on: p.sound, toggle: p.toggleSound },
    {
      id: "motion",
      label: "Motion",
      hint: sysOff ? `${MOTION_WHY}.` : "Ambient animation, the boot sequence and the charge fill.",
      on: p.motion === "on",
      disabled: sysOff,
      toggle: p.toggleMotion,
    },
  ];

  return <SwitchList rows={rows} />;
}

/** "I can't run a terminal", on /settings and in U0.2. */
export function LabsPref() {
  const p = useHudPrefs();
  return (
    <SwitchList
      rows={[
        {
          id: "labs",
          label: "I can’t run a terminal",
          hint: "Leave this off if you can use an agent in a desktop app, because most labs work there. Turn it on to see the chatbot version of a lab, if it has one. Other labs are hidden behind a short note, and their time is left out of the times you see. You can still open any of them.",
          on: p.noLabs,
          toggle: p.toggleLabs,
        },
      ]}
    />
  );
}

function SwitchList({ rows }: { rows: Row[] }) {
  return (
    <ul className="set-list not-prose">
      {rows.map((r) => (
        <li key={r.id} className="set-row">
          <div className="set-text">
            <span id={`pref-${r.id}`} className="set-label">
              {r.label}
            </span>
            <span id={`pref-${r.id}-hint`} className="set-hint">
              {r.hint}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            className="tog set-switch"
            aria-checked={r.on}
            aria-labelledby={`pref-${r.id}`}
            aria-describedby={`pref-${r.id}-hint`}
            aria-disabled={r.disabled || undefined}
            onClick={r.toggle}
          >
            <span className="sw" aria-hidden="true" />
            <span aria-hidden="true" className="set-state">
              {r.on ? "On" : "Off"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
