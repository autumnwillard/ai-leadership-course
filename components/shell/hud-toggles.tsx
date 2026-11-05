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

/** The top bar's Daylight, Sound and Motion toggles (aria-pressed buttons). */
export function HudToggles() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const motion = useSyncExternalStore(subscribe, motionSnapshot, () => "on");
  const sound = useSyncExternalStore(subscribe, soundPref, () => false);
  const day = mounted && resolvedTheme === "light";

  // Ambient loops pause while the tab is hidden.
  useEffect(() => {
    const onVis = () => document.documentElement.classList.toggle("is-hidden", document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <>
      <button
        type="button"
        className="tog"
        aria-pressed={day}
        onClick={() => {
          setTheme(day ? "dark" : "light");
          sfx.tick();
        }}
      >
        <span className="sw" aria-hidden="true" />
        Daylight
      </button>
      <button
        type="button"
        className="tog"
        aria-pressed={sound}
        onClick={() => {
          setSoundPref(!sound);
          setSoundEnabled(!sound);
          notify();
          if (!sound) sfx.tick();
        }}
      >
        <span className="sw" aria-hidden="true" />
        Sound
      </button>
      <button
        type="button"
        className="tog"
        aria-pressed={motion === "on"}
        aria-disabled={motion === "system-off" || undefined}
        aria-describedby={motion === "system-off" ? "motion-why" : undefined}
        onClick={() => {
          if (motion === "system-off") return;
          setMotion(motion !== "on");
          notify();
        }}
      >
        <span className="sw" aria-hidden="true" />
        Motion
        {motion === "system-off" && (
          <span id="motion-why" className="sr-only">
            Off because your system asks for reduced motion
          </span>
        )}
      </button>
    </>
  );
}
