"use client";

import { useEffect, useRef, useState } from "react";
import { motionOK } from "@/lib/prefs";

/** Runs a number from 0 to `end` over `ms`. With motion off, it jumps straight to the end. */
export function usePlay(end: number, ms: number, initial: number) {
  const [t, setT] = useState(initial);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  function jump(to: number) {
    cancelAnimationFrame(raf.current);
    setT(to);
  }
  function play() {
    cancelAnimationFrame(raf.current);
    if (!motionOK()) return setT(end);
    let start: number | null = null;
    const frame = (now: number) => {
      start ??= now;
      const next = Math.min(end, ((now - start) / ms) * end);
      setT(next);
      if (next < end) raf.current = requestAnimationFrame(frame);
    };
    setT(0);
    raf.current = requestAnimationFrame(frame);
  }
  return { t, play, jump };
}
