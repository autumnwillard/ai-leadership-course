/**
 * The charge (DESIGN.md §6.2): the select animation every primary action shares. The control's
 * ::before fills left to right over 420ms, then the action runs. With reduced motion or Motion
 * off the fill is instant and the action runs at once. Client-only.
 */
import { motionOK } from "./prefs";
import { sfx } from "./sound";

export const CHARGE_MS = 420;

export function charge(el: HTMLElement, then: () => void) {
  if (el.classList.contains("is-charging")) return;
  sfx.select();
  if (!motionOK()) {
    then();
    return;
  }
  el.classList.add("is-charging");
  window.setTimeout(() => {
    el.classList.remove("is-charging");
    then();
  }, CHARGE_MS);
}

/** True for clicks the browser should handle itself (new tab, download, middle button...). */
export const isModifiedClick = (e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) =>
  e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

/** Goes to an in-page target ("#deck"): scrolls it into view and moves focus there. */
export function goToHash(hash: string) {
  const el = document.getElementById(hash.slice(1));
  if (!el) return;
  history.replaceState(null, "", hash);
  el.scrollIntoView({ behavior: motionOK() ? "smooth" : "auto", block: "start" });
  el.focus({ preventScroll: true });
}
