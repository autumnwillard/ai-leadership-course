"use client";

import { MOTION_WHY, useHudPrefs } from "./hud-toggles";

type Row = { id: string; label: string; hint: string; on: boolean; disabled?: boolean; toggle: () => void };

/**
 * /settings: Daylight, Sound and Motion as labelled switches. Same state and actions as the
 * top bar's toggles (useHudPrefs), so flipping either updates both.
 */
export function DisplayPrefs() {
  const p = useHudPrefs();
  const sysOff = p.motion === "system-off";
  const rows: Row[] = [
    { id: "day", label: "Daylight", hint: "A light theme for bright rooms. Night is the default.", on: p.day, toggle: p.toggleDay },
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

  return (
    <ul className="set-list">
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
