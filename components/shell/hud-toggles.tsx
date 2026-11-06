"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { setMotion, setSoundPref, soundPref, systemReducedMotion } from "@/lib/prefs";
import { setSoundEnabled, sfx } from "@/lib/sound";

/** Preferences change through these toggles only; one event keeps every reader in sync. */
const EVENT = "sb-prefs";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    mq.removeEventListener("change", cb);
  };
};
const notify = () => window.dispatchEvent(new Event(EVENT));
const noop = () => () => {};

/** "on" | "off" | "system-off" (the OS asks for reduced motion; the toggle can't override it). */
const motionSnapshot = () =>
  systemReducedMotion() ? "system-off" : document.documentElement.dataset.motion === "off" ? "off" : "on";

/**
 * Daylight, Sound and Motion: state plus the actions that flip them. Shared by the top bar and
 * /settings so both stay in sync (theme through next-themes, the rest through one window event).
 */
export function useHudPrefs() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const motion = useSyncExternalStore(subscribe, motionSnapshot, () => "on");
  const sound = useSyncExternalStore(subscribe, soundPref, () => false);
  const day = mounted && resolvedTheme === "light";
  return {
    day,
    sound,
    motion,
    toggleDay() {
      setTheme(day ? "dark" : "light");
      sfx.tick();
    },
    toggleSound() {
      setSoundPref(!sound);
      setSoundEnabled(!sound);
      notify();
      if (!sound) sfx.tick();
    },
    toggleMotion() {
      if (motion === "system-off") return;
      setMotion(motion !== "on");
      notify();
    },
  };
}

export const MOTION_WHY = "Off because your system asks for reduced motion";

/** Line glyphs for the narrow top bar, where the toggles show an icon instead of their word. */
const GLYPHS = {
  day: (
    <>
      <circle cx="8" cy="8" r="2.6" fill="none" strokeWidth="1.4" />
      <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" strokeWidth="1.4" strokeLinecap="square" />
    </>
  ),
  sound: (
    <>
      <path d="M2 6h2.5L8 3v10L4.5 10H2Z" fill="none" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6.3 6.3 0 0 1 0 9" fill="none" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  motion: <path d="M1.5 8h2.5l1.5-4 3 8 1.5-4h4.5" fill="none" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="square" />,
} as const;

function Tog({
  glyph,
  label,
  pressed,
  onClick,
  disabled,
  describedBy,
}: {
  glyph: keyof typeof GLYPHS;
  label: string;
  pressed: boolean;
  onClick: () => void;
  disabled?: boolean;
  describedBy?: string;
}) {
  return (
    <button
      type="button"
      className="tog"
      aria-pressed={pressed}
      aria-disabled={disabled || undefined}
      aria-describedby={describedBy}
      onClick={onClick}
    >
      <span className="sw" aria-hidden="true" />
      <svg className="tog-ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false" stroke="currentColor">
        {GLYPHS[glyph]}
      </svg>
      <span className="tog-label">{label}</span>
    </button>
  );
}

/** The top bar's Daylight, Sound and Motion toggles (aria-pressed buttons). */
export function HudToggles() {
  const p = useHudPrefs();

  // Ambient loops pause while the tab is hidden.
  useEffect(() => {
    const onVis = () => document.documentElement.classList.toggle("is-hidden", document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const sysOff = p.motion === "system-off";
  return (
    <>
      <Tog glyph="day" label="Daylight" pressed={p.day} onClick={p.toggleDay} />
      <Tog glyph="sound" label="Sound" pressed={p.sound} onClick={p.toggleSound} />
      <Tog
        glyph="motion"
        label="Motion"
        pressed={p.motion === "on"}
        disabled={sysOff}
        describedBy={sysOff ? "motion-why" : undefined}
        onClick={p.toggleMotion}
      />
      {sysOff && (
        <span id="motion-why" className="sr-only">
          {MOTION_WHY}
        </span>
      )}
    </>
  );
}
