/**
 * HUD sound (DESIGN.md §6.5): short WebAudio blips, generated, no audio files. Off by
 * default; only the Sound toggle turns it on. The AudioContext is created lazily, and only
 * after the page has had a user gesture, so a stored "on" never triggers autoplay warnings.
 *
 * Client-only.
 */
import { soundPref } from "./prefs";

let enabled: boolean | null = null;
let ctx: AudioContext | null = null;

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (on) audio()?.resume().catch(() => {});
}

function isOn() {
  if (enabled === null) enabled = soundPref();
  return enabled;
}

function audio(): AudioContext | null {
  if (ctx) return ctx;
  const activated = navigator.userActivation?.hasBeenActive ?? true;
  if (!activated || typeof AudioContext === "undefined") return null;
  ctx = new AudioContext();
  return ctx;
}

function tone(freq: number, dur: number, vol: number, type: OscillatorType = "sine", slideTo?: number) {
  if (!isOn()) return;
  const a = audio();
  if (!a || a.state !== "running") {
    a?.resume().catch(() => {});
    if (!a || a.state !== "running") return;
  }
  const t = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  /** Selection moved (hover or arrow key). */
  tick: () => tone(1800, 0.035, 0.02, "square"),
  /** A command charged and fired. */
  select: () => tone(520, 0.22, 0.05, "sine", 1560),
  /** Navigated somewhere (back is lower). */
  navigate: (back = false) => tone(back ? 900 : 1400, 0.05, 0.025, "triangle"),
  /** The boot line drew. */
  boot: () => tone(180, 0.6, 0.04, "sine", 720),
};
