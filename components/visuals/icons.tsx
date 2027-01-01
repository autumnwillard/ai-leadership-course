import type { ReactNode } from "react";

/** Neon line art on a 48×48 grid, stroked in the current tone. Add to it rather than drawing one-offs. */
const ART = {
  agent: <><rect x="11" y="15" width="26" height="20" rx="4" /><path d="M24 15V8M20 8h8M6 22v7M42 22v7M18 41h12" /><path className="f" d="M18 23h3v5h-3zM27 23h3v5h-3z" /></>,
  person: <><circle cx="24" cy="15" r="7" /><path d="M9 41c1-10 7-15 15-15s14 5 15 15" /></>,
  people: <><circle cx="17" cy="17" r="6" /><path d="M5 39c1-9 5-13 12-13s11 4 12 13" /><path d="M29 11.5a6 6 0 0 1 0 11M34 27c5 2 8 6 9 12" /></>,
  speech: <><path d="M7 10h34v22H22l-9 8v-8H7z" /><path d="M14 18h20M14 24h12" /></>,
  note: <><path d="M10 6h20l8 8v28H10z" /><path d="M30 6v8h8M16 21h16M16 27h16M16 33h9" /></>,
  book: <><path d="M24 12c-5-4-11-4-17-3v28c6-1 12-1 17 3 5-4 11-4 17-3V9c-6-1-12-1-17 3zM24 12v28" /><path d="M12 17l7 1M12 23l7 1M29 18l7-1M29 24l7-1" /></>,
  lock: <><rect x="10" y="21" width="28" height="20" rx="2" /><path d="M16 21v-6a8 8 0 0 1 16 0v6M24 29v5" /></>,
  folder: <><path d="M6 12h13l4 5h19v22H6z" /><path d="M6 22h36" /></>,
  eye: <><path d="M4 24c5-8 12-12 20-12s15 4 20 12c-5 8-12 12-20 12S9 32 4 24z" /><circle cx="24" cy="24" r="6" /></>,
  check: <><circle cx="24" cy="24" r="17" /><path d="M15 25l6 6 12-13" /></>,
  cross: <><circle cx="24" cy="24" r="17" /><path d="M18 18l12 12M30 18L18 30" /></>,
  clock: <><circle cx="24" cy="24" r="17" /><path d="M24 13v11l8 5" /></>,
  plug: <><path d="M17 6v10M31 6v10M12 16h24v7c0 7-5 11-12 11s-12-4-12-11zM24 34v9" /></>,
  database: <><ellipse cx="24" cy="12" rx="15" ry="5" /><path d="M9 12v24c0 3 7 5 15 5s15-2 15-5V12M9 24c0 3 7 5 15 5s15-2 15-5" /></>,
  chart: <><path d="M7 7v34h34" /><path d="M14 33V23M22 33V16M30 33v-7M38 33V11" /></>,
  search: <><circle cx="21" cy="21" r="13" /><path d="M31 31l11 11" /></>,
  code: <><path d="M16 14L6 24l10 10M32 14l10 10-10 10M28 9l-8 30" /></>,
  send: <><path d="M5 22L43 6 31 42l-8-15z" /><path d="M23 27L43 6" /></>,
  money: <><circle cx="24" cy="24" r="17" /><path d="M30 17c-2-2-4-3-6-3-4 0-6 2-6 5 0 6 12 4 12 10 0 3-2 5-6 5-3 0-5-1-6-3M24 10v28" /></>,
  warning: <><path d="M24 7l19 34H5z" /><path d="M24 19v11M24 35v1" /></>,
  flag: <><path d="M12 43V6M12 8h25l-6 8 6 8H12" /></>,
  brain: <><path d="M22 9c-4-4-11-1-11 4-5 1-6 8-3 11-3 4 0 10 4 11 1 5 8 6 10 2zM26 9c4-4 11-1 11 4 5 1 6 8 3 11 3 4 0 10-4 11-1 5-8 6-10 2z" /><path d="M22 18c-3 0-5 1-5 4M26 27c3 0 5-1 5-4M22 30c-2 0-4-1-5-3" /></>,
  loop: <><path d="M39 19A16 16 0 0 0 10 17M9 29a16 16 0 0 0 29 2" /><path d="M10 8v9h9M38 40v-9h-9" /></>,
  tools: <path d="M29 7a10 10 0 0 0-9 14L6 35l7 7 14-14a10 10 0 0 0 14-9l-7 4-6-2-2-6 7-6c-1-1-3-2-4-2z" />,
  door: <><path d="M12 42V6h24v36M6 42h36" /><path d="M12 6l15 6v35l-15-5z" /><path className="f" d="M21 26h3v4h-3z" /></>,
  copies: <><rect x="16" y="6" width="26" height="26" rx="2" /><path d="M16 14H8a2 2 0 0 0-2 2v24a2 2 0 0 0 2 2h24a2 2 0 0 0 2-2v-8" /><path d="M22 15h14M22 23h9" /></>,
  window: <><rect x="6" y="8" width="36" height="32" rx="2" /><path d="M6 16h36M17 16v24M23 24h13M23 31h9" /><path className="f" d="M10 11h2v2h-2zM15 11h2v2h-2z" /></>,
  terminal: <><rect x="6" y="8" width="36" height="32" rx="2" /><path d="M13 17l7 6-7 6M23 30h11" /></>,
} satisfies Record<string, ReactNode>;

export type HoloIconName = keyof typeof ART;

/** A glowing line-art icon. Decorative: the words next to it carry the meaning. */
export function HoloIcon({ name, className = "" }: { name: HoloIconName; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={`hz-i ${className}`}>
      {ART[name]}
    </svg>
  );
}

/** The same art inside another <svg>: centred on (x, y), `size` units wide. Set `data-tone` on a parent. */
export function HoloGlyph({ name, x, y, size = 48 }: { name: HoloIconName; x: number; y: number; size?: number }) {
  return (
    <g className="hz-i" aria-hidden="true" transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 48})`}>
      {ART[name]}
    </g>
  );
}
