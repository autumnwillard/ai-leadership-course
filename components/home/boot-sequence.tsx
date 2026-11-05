"use client";

import { useEffect } from "react";
import { bootSeen, markBootSeen, motionOK } from "@/lib/prefs";
import { sfx } from "@/lib/sound";

const BOOT_MS = 1500;
let leaving: number | undefined;

/**
 * The home boot sequence (DESIGN.md §6.3): a cyan line draws across the stage, then the menu,
 * readout and deck rise in. Once per session, at most 1.5s, skipped by any key or click, and
 * never under reduced motion or Motion off.
 *
 * On a full page load the inline script in app/layout.tsx adds `html.boot-pending` before first
 * paint, so the overlay is up before anything flashes; CSS alone also ends it, so a page that
 * never hydrates still shows. On a client-side visit to home, this component starts it.
 */
export function BootSequence({ nodes, labs }: { nodes: number; labs: number }) {
  useEffect(() => {
    const html = document.documentElement;
    // A remount right after an unmount (React's dev double-invoke) keeps the boot going.
    window.clearTimeout(leaving);
    if (!html.classList.contains("boot-pending")) {
      if (bootSeen() || !motionOK()) return;
      html.classList.add("boot-pending");
    }
    if (!bootSeen()) {
      markBootSeen();
      sfx.boot();
    }
    const detach = () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", end, true);
    };
    const end = () => {
      detach();
      html.classList.remove("boot-pending");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") return; // let keyboard users reach the Skip button
      if (e.key === "Escape") e.preventDefault(); // Esc skips; it isn't also "back"
      end();
    };
    const timer = window.setTimeout(end, BOOT_MS);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", end, true);
    return () => {
      detach();
      // Leaving home mid-boot: end it, unless this is an immediate remount.
      leaving = window.setTimeout(() => html.classList.remove("boot-pending"), 0);
    };
  }, []);

  return (
    <div className="boot" role="presentation">
      <div className="boot-lines" aria-hidden="true">
        <span className="boot-t">STARBOARD · LINKING COURSE NETWORK</span>
        <span className="boot-bar" />
        <span className="boot-t">
          {nodes} NODES · {labs} LABS
        </span>
      </div>
      <button type="button" className="btn btn-ghost btn-sm boot-skip">
        Skip intro
      </button>
    </div>
  );
}
