"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { charge, goToHash, isModifiedClick } from "@/lib/charge";
import { sfx } from "@/lib/sound";

export type MenuItem = {
  key: string;
  label: string;
  href: string;
  /** One status line of real data under the label. */
  status: ReactNode;
};

/**
 * The home game menu (DESIGN.md §5.2): a vertical list of real links with a sliding selection
 * bracket. Hover and focus select; ArrowUp/ArrowDown (and Home/End) move focus; Enter or click
 * charges the item, then navigates. Selecting an item swaps the readout panel and lights its
 * part of the brain network (`data-hl` on the element with id `netId`).
 *
 * Readouts are server-rendered and passed in, so the only client work is the selection.
 */
export function GameMenu({
  items,
  readouts,
  netId,
  initial = 0,
}: {
  items: MenuItem[];
  readouts: Record<string, ReactNode>;
  netId: string;
  initial?: number;
}) {
  const router = useRouter();
  const [active, setActive] = useState(initial);
  const navRef = useRef<HTMLElement>(null);
  const selRef = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);

  // The bracket is measured from the active item's box and moved with transform.
  const place = useCallback(() => {
    const nav = navRef.current, sel = selRef.current, el = links.current[active];
    if (!nav || !sel || !el) return;
    const n = nav.getBoundingClientRect(), r = el.getBoundingClientRect();
    sel.style.transform = `translate(${r.left - n.left}px, ${r.top - n.top}px)`;
    sel.style.width = `${r.width}px`;
    sel.style.height = `${r.height}px`;
    // Slide only after the first placement, so the bracket doesn't grow in from nothing.
    if (!sel.dataset.placed) requestAnimationFrame(() => (sel.dataset.placed = ""));
  }, [active]);

  useLayoutEffect(place, [place]);
  useEffect(() => {
    const ro = new ResizeObserver(place);
    if (navRef.current) ro.observe(navRef.current);
    document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, [place]);

  useEffect(() => {
    const net = document.getElementById(netId);
    if (net) net.dataset.hl = items[active].key;
  }, [active, items, netId]);

  const select = (i: number) => {
    if (i === active) return;
    setActive(i);
    sfx.tick();
  };

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const n = items.length;
    const to =
      e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    links.current[to]?.focus();
  };

  const item = items[active];
  return (
    <>
      <nav className="gm-menu" aria-label="Main menu" ref={navRef}>
        <div className="gm-sel" ref={selRef} aria-hidden="true">
          <i />
          <b />
          <i />
        </div>
        <ul>
          {items.map((it, i) => (
            <li key={it.key} className="boot-rise" style={{ "--i": i + 1 } as React.CSSProperties}>
              <a
                ref={(el) => {
                  links.current[i] = el;
                }}
                href={it.href}
                className={`gm-item${i === active ? " on" : ""}`}
                data-key={it.key}
                onPointerEnter={() => select(i)}
                onFocus={() => select(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                onClick={(e) => {
                  if (isModifiedClick(e)) return;
                  e.preventDefault();
                  select(i);
                  charge(e.currentTarget, () => (it.href.startsWith("#") ? goToHash(it.href) : router.push(it.href)));
                }}
              >
                <span className="gm-label">{it.label}</span>
                <span className="gm-status">
                  {it.status}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <section className="gm-read hud-panel boot-rise" style={{ "--i": 7 } as React.CSSProperties} aria-labelledby="gm-read-h" data-readout={item.key}>
        {readouts[item.key]}
      </section>
    </>
  );
}
