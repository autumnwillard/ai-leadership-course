/**
 * Per-device HUD preferences (DESIGN.md §6): Motion, Sound, "I can't run a terminal" and where
 * labs are done. They live in localStorage
 * because they describe this browser, not the learner's progress. The inline script in
 * app/layout.tsx applies Motion before first paint; these helpers keep it in sync after.
 *
 * Client-only: every function touches `window` and is safe to call only in effects/handlers.
 */

export const MOTION_KEY = "sb-motion"; // "off" | absent
export const SOUND_KEY = "sb-sound"; // "on" | absent (Sound is off by default)
export const LABS_KEY = "sb-labs"; // "off" | absent: "I can't run a terminal"
export const LAB_IN_KEY = "sb-lab-in"; // "chat" | absent: which version of a lab to show, when it has two
export const BOOT_KEY = "sb-boot"; // sessionStorage: "1" once the boot ran this session

function read(store: "local" | "session", key: string): string | null {
  try {
    return (store === "local" ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function write(store: "local" | "session", key: string, value: string | null) {
  try {
    const s = store === "local" ? localStorage : sessionStorage;
    if (value === null) s.removeItem(key);
    else s.setItem(key, value);
  } catch {
    // Storage blocked (private mode): the preference lasts for this page only.
  }
}

export const systemReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True when animation is allowed: the system doesn't ask for less and Motion is on. */
export const motionOK = () => !systemReducedMotion() && document.documentElement.dataset.motion !== "off";

export function setMotion(on: boolean) {
  if (on) delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = "off";
  write("local", MOTION_KEY, on ? null : "off");
}

export const labsOff = () => document.documentElement.dataset.labs === "off";

/** "I can't run a terminal": CSS shows the chat version of a lab that has one, and hides the others and their time (app/globals.css, components/lesson/lab-gate.tsx). */
export function setLabsOff(off: boolean) {
  if (off) document.documentElement.dataset.labs = "off";
  else delete document.documentElement.dataset.labs;
  write("local", LABS_KEY, off ? "off" : null);
}

export const labInChat = () => document.documentElement.dataset.labIn === "chat";

/** In a lab with two versions, show the chat one. CSS does the showing (app/globals.css). */
export function setLabInChat(chat: boolean) {
  if (chat) document.documentElement.dataset.labIn = "chat";
  else delete document.documentElement.dataset.labIn;
  write("local", LAB_IN_KEY, chat ? "chat" : null);
}

export const soundPref = () => read("local", SOUND_KEY) === "on";
export const setSoundPref = (on: boolean) => write("local", SOUND_KEY, on ? "on" : null);

export const bootSeen = () => read("session", BOOT_KEY) === "1";
export const markBootSeen = () => write("session", BOOT_KEY, "1");

/**
 * Runs before first paint (inlined in <head> by app/layout.tsx): applies Motion off and the two lab choices, and flags
 * the home boot sequence when it should play (home, first time this session, motion allowed).
 * Keep it dependency-free and in sync with the keys above.
 */
export const PREFS_SCRIPT = `(function(){try{var d=document.documentElement,m=localStorage.getItem("${MOTION_KEY}");if(m==="off")d.dataset.motion="off";if(localStorage.getItem("${LABS_KEY}")==="off")d.dataset.labs="off";if(localStorage.getItem("${LAB_IN_KEY}")==="chat")d.dataset.labIn="chat";if(location.pathname==="/"&&m!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&sessionStorage.getItem("${BOOT_KEY}")!=="1")d.classList.add("boot-pending")}catch(e){}})()`;
